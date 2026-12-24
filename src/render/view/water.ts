/**
 * The sea: a faceted sheet that follows the camera, swelling slowly, clear over the
 * shallows and near-black over the deep, with foam lapping where it meets the land.
 */
import * as THREE from 'three';
import { SEA_LEVEL } from '../../world/types';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';

/** Edge length of the visible sheet and of its facets, in tiles. */
const SHEET_SIZE = 132;
const FACET_SIZE = 1.2;
const SWELL_HEIGHT = 0.1;
/** The sheet is turned by this angle so its rows of facets never line up with the camera, in radians. */
const SHEET_ANGLE = 0.42;

/** Shared by both shader stages: the vertex stage moves the surface, the fragment stage shades its facets. */
const SWELL_DECLARATION = /* glsl */ `
float swellHeight(vec2 place) {
  return sin(place.x * 0.55 + place.y * 0.17 + atmosphereTime * 0.7) * 0.45
       + sin(place.y * 0.8 - atmosphereTime * 0.55 + place.x * 0.3) * 0.35
       + sin(place.x * 0.9 - place.y * 1.35 + atmosphereTime * 1.1) * 0.2;
}
`;

const SWELL_DISPLACEMENT = /* glsl */ `
#include <begin_vertex>
transformed.y += swellHeight((modelMatrix * vec4(position, 1.0)).xz) * ${SWELL_HEIGHT.toFixed(3)};
`;

const WATER_COLOUR = /* glsl */ `
#include <color_fragment>
{
  vec2 place = vAtmospherePlace.xz;
  vec3 seaBed = atmosphereGroundSample(place);
  float depth = max(0.0, vAtmospherePlace.y - seaBed.r);
  float slowNoise = texture2D(atmosphereNoise, place * 0.031 + atmosphereTime * 0.0016).r;
  float quickNoise = texture2D(atmosphereNoise, place * 0.17 - atmosphereTime * vec2(0.006, 0.004)).g;

  diffuseColor.rgb = mix(waterShallow, waterDeep, 1.0 - exp(-depth * 1.15));
  diffuseColor.rgb *= 0.78 + 0.45 * slowNoise;
  diffuseColor.a = mix(0.3, 0.97, 1.0 - exp(-depth * 2.6));

  // Foam: a broken line at the very edge, then fainter bands rolling in from deeper water.
  float edge = 1.0 - smoothstep(0.015, 0.085, depth);
  float rolling = sin(depth * 17.0 + atmosphereTime * 0.9 + slowNoise * 9.0) * 0.5 + 0.5;
  float bands = smoothstep(0.7, 1.0, rolling * 0.42 + quickNoise * 0.75) * (1.0 - smoothstep(0.1, 0.62, depth));
  float chop = texture2D(atmosphereNoise, place * vec2(0.113, 0.171) + atmosphereTime * vec2(0.004, -0.003)).g;
  float flecks = smoothstep(0.72, 0.9, chop) * smoothstep(0.45, 0.7, quickNoise) * 0.22;

  // Shade each facet of the sheet as one flat tone, by how far the swell tilts it from the sky.
  diffuseColor.rgb *= 1.0 + facetShade(place);
  float foam = clamp(edge * (0.35 + 0.65 * quickNoise) + bands * 0.6 + flecks, 0.0, 0.9) * mix(0.12, 1.0, seaBed.b);
  diffuseColor.rgb = mix(diffuseColor.rgb, waterFoam, foam);
  diffuseColor.a = max(diffuseColor.a, foam);
}
`;

const COSINE = Math.cos(SHEET_ANGLE).toFixed(5);
const SINE = Math.sin(SHEET_ANGLE).toFixed(5);

/** One brightness offset per triangle of the sheet, following the swell with a touch of variety. */
const FACET_SHADE = /* glsl */ `
float facetShade(vec2 place) {
  // The sheet's own axes are turned away from the map's.
  mat2 toSheet = mat2(${COSINE}, ${SINE}, ${(-Math.sin(SHEET_ANGLE)).toFixed(5)}, ${COSINE});
  vec2 grid = toSheet * place / ${FACET_SIZE.toFixed(2)};
  vec2 cell = floor(grid);
  vec2 within = fract(grid);
  // The plane's triangles split each cell from south-west to north-east.
  float upperHalf = step(1.0, within.x + within.y);
  vec2 middle = (cell + mix(0.333, 0.667, upperHalf)) * ${FACET_SIZE.toFixed(2)} * toSheet;
  vec2 slope = vec2(
    swellHeight(middle + vec2(0.3, 0.0)) - swellHeight(middle - vec2(0.3, 0.0)),
    swellHeight(middle + vec2(0.0, 0.3)) - swellHeight(middle - vec2(0.0, 0.3)));
  float variety = fract(sin(dot(cell + upperHalf * 0.5, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
  float ripple = sin(atmosphereTime * 0.8 + variety * 40.0) * 0.05;
  return clamp(dot(slope, vec2(0.62, 0.4)), -0.3, 0.42) + variety * 0.17 + ripple;
}
`;

export class Water {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private readonly sheetPlace = new THREE.Vector3();

  constructor(atmosphere: Atmosphere) {
    const facets = Math.round(SHEET_SIZE / FACET_SIZE);
    const geometry = new THREE.PlaneGeometry(SHEET_SIZE, SHEET_SIZE, facets, facets);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff, flatShading: true, roughness: 0.55, metalness: 0, transparent: true, depthWrite: false,
    });
    atmosphere.patch(material, {}, (shader) => {
      shader.uniforms.waterShallow = { value: new THREE.Color(PALETTE.seaShallow) };
      shader.uniforms.waterDeep = { value: new THREE.Color(PALETTE.seaDeep) };
      shader.uniforms.waterFoam = { value: new THREE.Color(PALETTE.foam) };
      shader.vertexShader = shader.vertexShader
        .replace('uniform float atmosphereTime;', `uniform float atmosphereTime;\n${SWELL_DECLARATION}`)
        .replace('#include <begin_vertex>', SWELL_DISPLACEMENT);
      shader.fragmentShader = shader.fragmentShader
        .replace('varying vec3 vAtmospherePlace;', 'varying vec3 vAtmospherePlace;\nuniform vec3 waterShallow;\nuniform vec3 waterDeep;\nuniform vec3 waterFoam;')
        // Appended after the shared fog code, which declares the clock the swell runs on.
        .replace('void main() {', `${SWELL_DECLARATION}${FACET_SHADE}void main() {`)
        .replace('#include <color_fragment>', WATER_COLOUR);
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.y = SEA_LEVEL;
    this.mesh.rotation.y = SHEET_ANGLE;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  /** Keeps the sheet under the camera, moving in whole facets so the swell does not slide. */
  follow(focus: THREE.Vector3): void {
    const place = this.sheetPlace.set(focus.x, 0, focus.z).applyAxisAngle(THREE.Object3D.DEFAULT_UP, -SHEET_ANGLE);
    place.set(Math.round(place.x / FACET_SIZE) * FACET_SIZE, 0, Math.round(place.z / FACET_SIZE) * FACET_SIZE);
    place.applyAxisAngle(THREE.Object3D.DEFAULT_UP, SHEET_ANGLE);
    this.mesh.position.set(place.x, SEA_LEVEL, place.z);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Gentle vertical bob and roll for anything afloat, at a time in seconds. */
export function floatingMotion(time: number): { lift: number; roll: number; pitch: number } {
  return { lift: Math.sin(time * 0.7) * 0.05, roll: Math.sin(time * 0.53) * 0.012, pitch: Math.sin(time * 0.41 + 1) * 0.006 };
}
