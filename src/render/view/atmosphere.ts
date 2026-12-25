/**
 * The fog, and everything else that touches every material in the scene.
 *
 * Three.js's built-in fog measures distance from the camera, which is useless for
 * an isometric view where everything is about equally far away. Instead each
 * material is patched with our own fog, computed per pixel:
 *   - HAZE swallows the distance, measured from the point the camera looks at;
 *   - GROUND MIST is a drifting, noisy layer that settles in hollows and over the
 *     sea. It is sampled a few times along the view ray, so trees, walls and people
 *     genuinely stand in it rather than being cut by flat sheets;
 *   - near the ritual site both thicken and turn sickly green;
 *   - a lamp carried by the player pushes the fog back and warms what remains.
 *
 * The same patch adds small per-material features chosen by `SurfaceFeatures`:
 * wind sway, roofs that dissolve when you step inside, and trees or walls that
 * thin out when they hide the player.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import type { HeightField } from './heightField';
import { leanLighting } from './leanLighting';
import { fractalNoise } from './maths';

// ---------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------

/** Height, in world units, over which ground mist thins to nothing. */
const MIST_LAYER_HEIGHT = 2.6;
/** Distance around the ritual site, in tiles, where the fog is tainted. */
const RITUAL_FOG_RADIUS = 28;
/** Extra fog at the heart of the ritual site: 1 doubles it. */
const RITUAL_FOG_BOOST = 0.8;
/** How strongly a carried lamp clears the fog around it, 0..1. */
const LAMP_CLEARING = 0.72;
/** Haze above which nothing of a surface can be made out any more. */
const LOST_IN_HAZE = 0.985;
/** Wind that carries the mist, in tiles per second (x east, y south). */
const WIND = { x: 0.32, y: 0.14 };
/** Tiles covered by one repeat of the noise texture. */
const NOISE_REPEAT_TILES = 46;
const NOISE_TEXTURE_SIZE = 256;
/** How far the tip of a one-unit-tall plant leans in the wind, in world units. */
const SWAY_AMPLITUDE = 0.035;
/** Radius around the player, in world units, in which obstructing scenery thins out. */
const SEE_THROUGH_RADIUS = 2.5;
/** Height above the floor at which camera-facing walls are cut away once inside, in world units. */
const CUTAWAY_WALL_HEIGHT = 0.75;
/** Height at which the walls between rooms are cut, wherever they stand; a little lower, so that rooms can be seen into. */
export const PARTITION_CUT_HEIGHT = 0.66;

// ---------------------------------------------------------------------------
// Shared shader code
// ---------------------------------------------------------------------------

/** Declares the shared uniforms and the fog functions. Also included by the view's custom shaders. */
export const ATMOSPHERE_FRAGMENT = /* glsl */ `
uniform float atmosphereTime;
uniform vec3 atmosphereFogColour;
uniform float atmosphereHazeDensity;
uniform float atmosphereMistDensity;
uniform float atmosphereFogScale;      // 1 = ordinary weather; already included in both densities
uniform vec3 atmosphereFocus;          // the point the camera looks at
uniform vec2 atmosphereViewAway;       // horizontal direction into the screen
uniform vec4 atmosphereRitual;         // xz position, radius, extra density
uniform vec3 atmosphereRitualColour;
uniform vec4 atmosphereLamp;           // player's lamp: position and radius (0 = no lamp)
uniform vec3 atmosphereLampScatter;    // colour the lamp lends to the fog around it
uniform sampler2D atmosphereGround;    // see atmosphereGroundSample
uniform float atmosphereMapSize;
uniform sampler2D atmosphereNoise;     // r, g = two tiling cloud patterns
uniform vec4 atmosphereCutaway;        // footprint of the building being entered: min xz, max xz
uniform vec2 atmosphereCutawayLevel;   // its floor height, and how far it has opened up (0..1)
uniform vec4 atmosphereLampDip;        // lamps faltering together: centre xz, radius, brightness

/** Brightness left to a lamp standing at a point, 0..1. */
float atmosphereLampBrightness(vec2 place) {
  return mix(1.0, atmosphereLampDip.w, step(distance(place, atmosphereLampDip.xy), atmosphereLampDip.z));
}

// Pixels choose their own level of detail; vertices have to be told theirs.
#ifdef ATMOSPHERE_IN_VERTEX_SHADER
  #define ATMOSPHERE_NOISE(uv, vertexDetail) textureLod(atmosphereNoise, uv, vertexDetail)
#else
  #define ATMOSPHERE_NOISE(uv, vertexDetail) texture2D(atmosphereNoise, uv)
#endif

bool insideCutaway(vec3 place, float margin) {
  return all(greaterThan(place.xz, atmosphereCutaway.xy - margin))
      && all(lessThan(place.xz, atmosphereCutaway.zw + margin));
}

/** Ground height (r), mist settling level (g) and nearness to open sea (b), aligned with the terrain lattice. */
vec3 atmosphereGroundSample(vec2 place) {
  float lattice = atmosphereMapSize * 2.0 + 1.0;
  return texture2D(atmosphereGround, (place * 2.0 + 0.5) / lattice).rgb;
}

float atmosphereRitualTaint(vec2 place) {
  return 1.0 - smoothstep(0.15, 1.0, distance(place, atmosphereRitual.xy) / atmosphereRitual.z);
}

float atmosphereLampClearing(vec3 place) {
  if (atmosphereLamp.w <= 0.0) return 0.0;
  return 1.0 - smoothstep(0.25, 1.15, distance(place, atmosphereLamp.xyz) / atmosphereLamp.w);
}

/** Share of light lost to distance haze between the eye and a point. taint is atmosphereRitualTaint there. */
float atmosphereHaze(vec3 place, float taint) {
  vec2 offset = place.xz - atmosphereFocus.xz;
  // The far side of the view disappears sooner than the near side, which gives the frame depth.
  float reach = length(offset) + 0.3 * dot(offset, atmosphereViewAway);
  vec2 drift = vec2(${WIND.x}, ${WIND.y}) * atmosphereTime;
  float billow = ATMOSPHERE_NOISE((place.xz - drift * 0.6) / ${(NOISE_REPEAT_TILES * 1.4).toFixed(1)}, 1.0).g;
  reach = max(reach, 0.0) * mix(0.72, 1.3, billow);
  float density = atmosphereHazeDensity * (1.0 + atmosphereRitual.w * taint);
  float opticalDepth = reach * density;
  return 1.0 - exp(-opticalDepth * opticalDepth);
}

/** Share of light lost to the drifting ground mist along the ray from a point to the eye. */
float atmosphereMist(vec3 place, float taint) {
  vec3 toEye = normalize(cameraPosition - place);
  vec3 ground = atmosphereGroundSample(place.xz);
  // Ordinary mist pools in hollows; the ritual's fog clings to whatever ground it finds, hilltops included.
  float settleLevel = mix(ground.g, max(ground.g, ground.r), taint);
  float layerTop = settleLevel + ${MIST_LAYER_HEIGHT.toFixed(2)};
  float pathLength = max(0.0, layerTop - place.y) / max(toEye.y, 0.2);
  if (pathLength <= 0.0) return 0.0;
  pathLength = min(pathLength, 9.0);

  vec2 drift = vec2(${WIND.x}, ${WIND.y}) * atmosphereTime;
  float gathered = 0.0;
  for (int i = 0; i < ATMOSPHERE_MIST_SAMPLES; i++) {
    float along = (float(i) + 0.5) / float(ATMOSPHERE_MIST_SAMPLES);
    vec3 position = place + toEye * pathLength * along;
    float height = clamp((position.y - settleLevel) / ${MIST_LAYER_HEIGHT.toFixed(2)}, 0.0, 1.0);
    // Higher layers drift faster, so banks shear and roll over one another.
    vec2 cloudPlace = (position.xz - drift * (0.6 + height)) / ${NOISE_REPEAT_TILES.toFixed(1)};
    float bank = ATMOSPHERE_NOISE(cloudPlace, 1.0).r;
    float wisps = ATMOSPHERE_NOISE(cloudPlace * 3.7 + vec2(0.37, 0.11) - drift * 0.006, 3.0).g;
    float cloud = smoothstep(0.34 + 0.22 * height, 0.86, bank * 0.72 + wisps * 0.42);
    cloud = min(1.0, cloud + taint * 0.3);
    gathered += cloud * (1.0 - height) * (1.0 - height * 0.5);
  }
  gathered *= pathLength / float(ATMOSPHERE_MIST_SAMPLES);
  float density = atmosphereMistDensity * (1.0 + atmosphereRitual.w * taint);
  // Only a trace of the mist finds its way indoors.
  if (insideCutaway(place, 0.0)) density *= 1.0 - 0.85 * atmosphereCutawayLevel.y;
  return 1.0 - exp(-gathered * density * 1.9);
}

/** How much of a surface remains visible through all the fog in front of it (1 = perfectly clear). */
float atmosphereVisibility(vec3 place) {
  float clearing = 1.0 - ${LAMP_CLEARING.toFixed(2)} * atmosphereLampClearing(place);
  float taint = atmosphereRitualTaint(place.xz);
  return (1.0 - atmosphereHaze(place, taint) * clearing) * (1.0 - atmosphereMist(place, taint) * clearing);
}

/** Haze (x) and mist (y) in front of a point, before any lamp clears them. */
vec2 atmosphereFogAt(vec3 place) {
  float taint = atmosphereRitualTaint(place.xz);
  float haze = atmosphereHaze(place, taint);
  // No need to work out the mist in front of what cannot be seen anyway.
  return vec2(haze, haze > ${LOST_IN_HAZE.toFixed(3)} ? 0.0 : atmosphereMist(place, taint));
}

/** Blends a lit surface colour into fog worked out by atmosphereFogAt. */
vec3 applyAtmosphere(vec3 colour, vec3 place, vec2 fog) {
  float clearing = atmosphereLampClearing(place);
  float keep = 1.0 - ${LAMP_CLEARING.toFixed(2)} * clearing;
  float taint = atmosphereRitualTaint(place.xz);
  vec3 fogColour = mix(atmosphereFogColour, atmosphereRitualColour, taint * 0.92);
  float haze = fog.x * keep;
  float mist = fog.y * keep;
  // Mist catches a little more light from above than the haze behind it.
  vec3 mistColour = fogColour * 1.12 + atmosphereLampScatter * clearing;
  return mix(mix(colour, mistColour, mist), fogColour, haze);
}
`;

const VERTEX_DECLARATIONS = /* glsl */ `
varying vec3 vAtmospherePlace;
#ifdef SURFACE_FOG_PER_VERTEX
  #define ATMOSPHERE_IN_VERTEX_SHADER
  varying vec2 vAtmosphereFog;
  ${ATMOSPHERE_FRAGMENT}
#else
  uniform float atmosphereTime;
#endif
`;

/** Leans vegetation in the wind. Runs before the instance transform, using its translation as a phase. */
const VERTEX_SWAY = /* glsl */ `
#ifdef SURFACE_SWAYS
  #ifdef USE_INSTANCING
    vec2 swayPhase = instanceMatrix[3].xz;
  #else
    vec2 swayPhase = vec2(0.0);
  #endif
  float swayHeight = max(transformed.y, 0.0);
  float gust = 0.6 + 0.4 * sin(atmosphereTime * 0.37 + swayPhase.x * 0.11);
  transformed.x += sin(atmosphereTime * 1.3 + dot(swayPhase, vec2(0.7, 0.43))) * swayHeight * gust * ${SWAY_AMPLITUDE};
  transformed.z += cos(atmosphereTime * 1.05 + dot(swayPhase, vec2(0.31, 0.9))) * swayHeight * gust * ${SWAY_AMPLITUDE};
#endif
`;

const VERTEX_PLACE = /* glsl */ `
vec4 atmospherePlace = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  atmospherePlace = instanceMatrix * atmospherePlace;
#endif
vAtmospherePlace = (modelMatrix * atmospherePlace).xyz;
#ifdef SURFACE_FOG_PER_VERTEX
  vAtmosphereFog = atmosphereFogAt(vAtmospherePlace);
#endif
`;

const FRAGMENT_DECLARATIONS = /* glsl */ `
varying vec3 vAtmospherePlace;
#ifdef SURFACE_FOG_PER_VERTEX
  varying vec2 vAtmosphereFog;
  #define ATMOSPHERE_FOG_HERE vAtmosphereFog
#else
  #define ATMOSPHERE_FOG_HERE atmosphereFogAt(vAtmospherePlace)
#endif
`;

/** The line that lays the fog over a finished pixel. Exported so that materials with their own shading can build on it. */
export const FRAGMENT_FOG = 'gl_FragColor.rgb = applyAtmosphere(gl_FragColor.rgb, vAtmospherePlace, ATMOSPHERE_FOG_HERE);';

/** Screen-door dissolves: cutaway buildings and scenery standing between the camera and the player. */
const FRAGMENT_DISSOLVE = /* glsl */ `
float interleavedNoise(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
}

#if defined(SURFACE_THINS) || defined(SURFACE_IS_ROOF) || defined(SURFACE_IS_WALL) || defined(SURFACE_IS_PARTITION)
uniform vec3 atmosphereSubject;        // the player's chest
uniform float atmosphereSeeThrough;    // 0 = scenery stays solid

/** How transparent this point should be, 0..1. */
float dissolveAmount(vec3 place) {
  float amount = 0.0;
  #if defined(SURFACE_THINS) || defined(SURFACE_IS_WALL) || defined(SURFACE_IS_ROOF)
    vec3 toEye = normalize(cameraPosition - atmosphereSubject);
    float along = dot(place - atmosphereSubject, toEye);
    float away = length(place - atmosphereSubject - toEye * along);
    float hides = (1.0 - smoothstep(${(SEE_THROUGH_RADIUS * 0.35).toFixed(2)}, ${SEE_THROUGH_RADIUS.toFixed(2)}, away)) * smoothstep(0.5, 1.4, along);
    amount = hides * 0.86 * atmosphereSeeThrough;
  #endif
  #ifdef SURFACE_IS_ROOF
    if (insideCutaway(place, 1.2)) amount = max(amount, atmosphereCutawayLevel.y * 1.01);
  #endif
  #ifdef SURFACE_IS_PARTITION
    float partitionTop = atmosphereCutawayLevel.x + mix(2.0, ${PARTITION_CUT_HEIGHT.toFixed(2)}, atmosphereCutawayLevel.y);
    if (atmosphereCutawayLevel.y > 0.0 && insideCutaway(place, 0.0) && place.y > partitionTop) amount = 1.01;
  #endif
  #ifdef SURFACE_IS_WALL
    if (atmosphereCutawayLevel.y > 0.0 && insideCutaway(place, 0.35)) {
      // Only walls on the camera's side come down; the far walls stay up as a backdrop.
      vec2 centre = (atmosphereCutaway.xy + atmosphereCutaway.zw) * 0.5;
      vec2 halfSize = (atmosphereCutaway.zw - atmosphereCutaway.xy) * 0.5;
      vec2 towardsEye = -atmosphereViewAway;
      vec2 fromEdge = halfSize - (place.xz - centre) * sign(towardsEye);
      // A corner belongs to the wall that stays standing, so a far wall keeps its full length
      // and is never notched where it meets a wall that has come down.
      vec2 fromFarEdge = halfSize * 2.0 - fromEdge;
      vec2 wallComesDown = step(vec2(0.3), abs(towardsEye));
      vec2 inNearRing = step(fromEdge, vec2(1.02));
      vec2 clearOfFarRing = step(vec2(1.02), fromFarEdge);
      float eastWestWall = inNearRing.x * wallComesDown.x * clearOfFarRing.y * max(wallComesDown.y, 1.0 - inNearRing.y);
      float northSouthWall = inNearRing.y * wallComesDown.y * clearOfFarRing.x * max(wallComesDown.x, 1.0 - inNearRing.x);
      float cutHeight = atmosphereCutawayLevel.x + mix(4.0, ${CUTAWAY_WALL_HEIGHT.toFixed(2)}, atmosphereCutawayLevel.y);
      if (max(eastWestWall, northSouthWall) > 0.5 && place.y > cutHeight) amount = 1.01;
      amount = min(amount, step(cutHeight, place.y) * 1.01);
    }
  #endif
  return amount;
}
#endif
`;

const FRAGMENT_DISSOLVE_TEST = /* glsl */ `
#if defined(SURFACE_THINS) || defined(SURFACE_IS_ROOF) || defined(SURFACE_IS_WALL) || defined(SURFACE_IS_PARTITION)
  if (dissolveAmount(vAtmospherePlace) > interleavedNoise(gl_FragCoord.xy)) discard;
#endif
`;

/** Painterly mottling of the ground, and darker, wetter shingle at the waterline. */
const FRAGMENT_GROUND_DETAIL = /* glsl */ `
#ifdef SURFACE_IS_GROUND
  float grain = texture2D(atmosphereNoise, vAtmospherePlace.xz * 0.21).g;
  float patches = texture2D(atmosphereNoise, vAtmospherePlace.xz * 0.043 + 0.31).r;
  diffuseColor.rgb *= 0.72 + 0.34 * grain + 0.26 * patches;
  float wetness = 1.0 - smoothstep(0.02, 0.34, vAtmospherePlace.y + grain * 0.12);
  diffuseColor.rgb *= mix(1.0, 0.56, wetness);
#endif
`;

const FRAGMENT_LAMP = /* glsl */ `
#ifdef SURFACE_IS_LAMP
  totalEmissiveRadiance *= atmosphereLampBrightness(vAtmospherePlace.xz);
#endif
`;

/** A faint cold edge light so figures stay readable against dark, foggy ground. */
const FRAGMENT_RIM = /* glsl */ `
#ifdef SURFACE_HAS_RIM
  float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 2.5);
  gl_FragColor.rgb += (atmosphereFogColour * 0.3 + 0.014) * rim;
#endif
`;

/** Optional behaviours a surface can opt into. */
export interface SurfaceFeatures {
  /** Leans in the wind (vegetation). */
  sways?: boolean;
  /** Thins out where it hides the player from the camera. */
  thins?: boolean;
  /** Dissolves completely while the player is inside the building underneath. */
  isRoof?: boolean;
  /** Camera-facing walls are cut low while the player is inside. */
  isWall?: boolean;
  /** A wall between rooms: cut low all round while the player is inside. */
  isPartition?: boolean;
  /** Shines with lamplight, so it falters when the lamps around it do. */
  isLamp?: boolean;
  /** Gets ground mottling and wet shorelines. */
  isGround?: boolean;
  /** Gets a faint edge light (creatures). */
  hasRim?: boolean;
  /**
   * Works the fog out at each corner and blends between them. Much cheaper, and it looks the
   * same as long as triangles are small next to the wisps of mist (the ground's half-tile lattice).
   */
  hasFineMesh?: boolean;
}

const FEATURE_DEFINES: Record<keyof SurfaceFeatures, string> = {
  sways: 'SURFACE_SWAYS',
  thins: 'SURFACE_THINS',
  isRoof: 'SURFACE_IS_ROOF',
  isWall: 'SURFACE_IS_WALL',
  isPartition: 'SURFACE_IS_PARTITION',
  isLamp: 'SURFACE_IS_LAMP',
  isGround: 'SURFACE_IS_GROUND',
  hasRim: 'SURFACE_HAS_RIM',
  hasFineMesh: 'SURFACE_FOG_PER_VERTEX',
};

/** Extra shader edits a material needs on top of the shared ones. */
export type ShaderCustomiser = (shader: THREE.WebGLProgramParametersWithUniforms) => void;

/** Owns the fog's state and patches materials so they obey it. */
export class Atmosphere {
  /** Shared by reference with every patched material: change a value here and the whole scene follows. */
  readonly uniforms;
  private readonly noiseTexture: THREE.DataTexture;
  private readonly patched = new WeakSet<THREE.Material>();

  constructor(
    ground: HeightField,
    ritualSite: { x: number; y: number },
    private readonly mistSamples: number,
  ) {
    this.noiseTexture = createCloudTexture();
    this.uniforms = {
      atmosphereTime: { value: 0 },
      atmosphereFogColour: { value: new THREE.Color(PALETTE.fogDay) },
      atmosphereHazeDensity: { value: 0.04 },
      atmosphereMistDensity: { value: 0.3 },
      atmosphereFogScale: { value: 1 },
      atmosphereFocus: { value: new THREE.Vector3() },
      atmosphereViewAway: { value: new THREE.Vector2(0, -1) },
      atmosphereRitual: {
        value: new THREE.Vector4(ritualSite.x + 0.5, ritualSite.y + 0.5, RITUAL_FOG_RADIUS, RITUAL_FOG_BOOST),
      },
      atmosphereRitualColour: { value: new THREE.Color(PALETTE.fogRitual) },
      atmosphereLamp: { value: new THREE.Vector4(0, 0, 0, 0) },
      atmosphereLampScatter: { value: new THREE.Color(0) },
      atmosphereGround: { value: ground.texture },
      atmosphereMapSize: { value: ground.size },
      atmosphereNoise: { value: this.noiseTexture },
      atmosphereSubject: { value: new THREE.Vector3() },
      atmosphereSeeThrough: { value: 0 },
      atmosphereCutaway: { value: new THREE.Vector4() },
      atmosphereCutawayLevel: { value: new THREE.Vector2() },
      atmosphereLampDip: { value: new THREE.Vector4(0, 0, 0, 1) },
    };
  }

  /** The defines every shader that includes `ATMOSPHERE_FRAGMENT` must set. */
  get defines(): Record<string, number> {
    return { ATMOSPHERE_MIST_SAMPLES: this.mistSamples };
  }

  /**
   * Makes a material obey the fog and the chosen surface features.
   * Safe to call repeatedly on a shared material; only the first call counts.
   */
  patch<M extends THREE.MeshStandardMaterial | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial>(material: M, features: SurfaceFeatures = {}, customise?: ShaderCustomiser): M {
    if (this.patched.has(material)) return material;
    this.patched.add(material);
    material.defines = { ...material.defines, ...this.defines };
    for (const [feature, define] of Object.entries(FEATURE_DEFINES)) {
      if (features[feature as keyof SurfaceFeatures]) material.defines[define] = '';
    }
    material.onBeforeCompile = (shader) => {
      this.installAtmosphere(shader);
      customise?.(shader);
    };
    material.customProgramCacheKey = () => `atmosphere:${customise ? material.uuid : 'shared'}`;
    material.needsUpdate = true;
    return material;
  }

  private installAtmosphere(shader: THREE.WebGLProgramParametersWithUniforms): void {
    Object.assign(shader.uniforms, this.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${VERTEX_DECLARATIONS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERTEX_SWAY}`)
      .replace('#include <fog_vertex>', VERTEX_PLACE);
    shader.fragmentShader = leanLighting(shader.fragmentShader)
      .replace('#include <common>', `#include <common>\n${FRAGMENT_DECLARATIONS}\n${ATMOSPHERE_FRAGMENT}\n${FRAGMENT_DISSOLVE}`)
      .replace('#include <clipping_planes_fragment>', FRAGMENT_DISSOLVE_TEST)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${FRAGMENT_LAMP}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAGMENT_GROUND_DETAIL}`)
      .replace(
        '#include <fog_fragment>',
        `${FRAGMENT_RIM}\n${FRAGMENT_FOG}`,
      );
  }

  dispose(): void {
    this.noiseTexture.dispose();
  }
}

/** Two independent tiling cloud patterns with their contrast stretched to fill 0..1. */
function createCloudTexture(): THREE.DataTexture {
  const size = NOISE_TEXTURE_SIZE;
  const basePeriod = 5;
  const patterns = [0x51ed, 0x9a3f].map((seed) => {
    const values = new Float32Array(size * size);
    let lowest = Infinity;
    let highest = -Infinity;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const value = fractalNoise((x / size) * basePeriod, (y / size) * basePeriod, seed, 5, basePeriod);
        values[y * size + x] = value;
        lowest = Math.min(lowest, value);
        highest = Math.max(highest, value);
      }
    }
    return values.map((value) => (value - lowest) / (highest - lowest));
  });
  const data = new Uint8Array(size * size * 2);
  for (let i = 0; i < size * size; i++) {
    data[i * 2] = Math.round(patterns[0]![i]! * 255);
    data[i * 2 + 1] = Math.round(patterns[1]![i]! * 255);
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGFormat, THREE.UnsignedByteType);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
