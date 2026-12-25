/**
 * Lamplight. Real point lights are expensive, so only the few nearest the camera
 * burn for real (`LightPool`); every lamp also gets a soft halo in the fog and a
 * painted pool of light on the ground, which cost almost nothing.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import { ATMOSPHERE_FRAGMENT } from './atmosphere';
import type { BillboardBatch } from './billboards';
import type { HeightField } from './heightField';
import { smoothstep } from './maths';
import { isEmissive, materialsOf } from './surfaceMaterials';

/** Lights fade out between these distances from the camera target, in tiles, so hand-overs are invisible. */
const LIGHT_FADE_START = 13;
const LIGHT_FADE_END = 20;
/** A light begins to dim once it is this far out relative to the nearest lamp that got none, 0..1. */
const HAND_OVER_START = 0.65;
/** Real lights burn this far above their lamp, so the lamp's own fittings are not scorched white, in world units. */
const LIGHT_RAISE = 0.45;
/** Halos are drawn out to this distance from the camera target, in tiles. */
const HALO_REACH = 34;
/** Painted light pool: triangles per edge, and height above the ground to avoid flicker. */
const POOL_GRID = 7;
const POOL_LIFT = 0.05;
const POOL_VERTICES = (POOL_GRID + 1) ** 2;

type LampSize = 'candle' | 'lamp' | 'window' | 'beacon';

interface LampLook {
  haloSize: number;
  haloAlpha: number;
  poolRadius: number;
  poolAlpha: number;
  lightIntensity: number;
  lightReach: number;
}

const LAMP_LOOKS: Record<LampSize, LampLook> = {
  candle: { haloSize: 1.5, haloAlpha: 0.3, poolRadius: 1.6, poolAlpha: 0.2, lightIntensity: 1.6, lightReach: 4.5 },
  lamp: { haloSize: 3.6, haloAlpha: 0.36, poolRadius: 3.2, poolAlpha: 0.24, lightIntensity: 9, lightReach: 9 },
  window: { haloSize: 1.8, haloAlpha: 0.2, poolRadius: 1.8, poolAlpha: 0.17, lightIntensity: 2.2, lightReach: 5 },
  beacon: { haloSize: 9, haloAlpha: 0.7, poolRadius: 4, poolAlpha: 0.3, lightIntensity: 40, lightReach: 18 },
};

/** A fixed place that glows after dark. */
export interface LampSpot {
  position: THREE.Vector3;
  colour: THREE.Color;
  /** Building it is inside, or null when it lights the outdoors. */
  buildingId: number | null;
  size: LampSize;
  /** Burns at full strength even by day (running generators, runes). */
  alwaysLit?: boolean;
  /** Set when this is light falling from a building's window, so boarding it up can put it out. */
  windowOfBuilding?: number;
}

/** Finds where a model glows and in what colour; falls back to a lamplight point near its top. */
export function findGlow(model: THREE.Object3D): { position: THREE.Vector3; colour: THREE.Color } {
  model.updateMatrixWorld(true);
  const glowBounds = new THREE.Box3();
  let colour: THREE.Color | null = null;
  model.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    const glowing = materialsOf(object).find(isEmissive);
    if (!glowing) return;
    glowBounds.expandByObject(object);
    colour ??= normalisedColour(glowing.emissive);
  });
  if (!glowBounds.isEmpty()) {
    return { position: glowBounds.getCenter(new THREE.Vector3()), colour: colour ?? new THREE.Color(PALETTE.lamplight) };
  }
  const bounds = new THREE.Box3().setFromObject(model);
  const position = bounds.isEmpty() ? new THREE.Vector3(0, 1, 0) : bounds.getCenter(new THREE.Vector3()).setY(bounds.max.y * 0.85);
  return { position, colour: new THREE.Color(PALETTE.lamplight) };
}

/** Same hue at full brightness, so dim emissive materials still make usable lights. */
function normalisedColour(colour: THREE.Color): THREE.Color {
  const peak = Math.max(colour.r, colour.g, colour.b, 0.001);
  return colour.clone().multiplyScalar(1 / peak);
}

/** Uneven flame brightness around 1. */
export function flameFlicker(time: number, phase: number): number {
  return 1 + 0.05 * Math.sin(time * 7.3 + phase) + 0.04 * Math.sin(time * 13.1 + phase * 2.3) + 0.05 * Math.sin(time * 2.1 + phase * 0.7);
}

// ---------------------------------------------------------------------------
// Real lights
// ---------------------------------------------------------------------------

interface LightRequest {
  position: THREE.Vector3;
  colour: THREE.Color;
  intensity: number;
  reach: number;
  /** Distance from the camera target; carried lamps and flashes pass 0 to always win. */
  distance: number;
}

/**
 * A fixed set of point lights handed to whoever is nearest each frame. The number
 * of lights in the scene never changes, because that would recompile every shader.
 */
export class LightPool {
  readonly group = new THREE.Group();
  private readonly lights: THREE.PointLight[] = [];
  private requests: LightRequest[] = [];

  constructor(count: number) {
    for (let i = 0; i < count; i++) {
      const light = new THREE.PointLight(PALETTE.lamplight, 0, 1, 1.7);
      this.lights.push(light);
      this.group.add(light);
    }
  }

  request(position: THREE.Vector3, colour: THREE.Color, intensity: number, reach: number, distance = 0): void {
    const fade = 1 - smoothstep(LIGHT_FADE_START, LIGHT_FADE_END, distance);
    if (intensity * fade <= 0.01) return;
    this.requests.push({ position, colour, intensity: intensity * fade, reach, distance });
  }

  /**
   * Hands the lights to the nearest requests and forgets them all, ready for the next
   * frame. On a street full of lamps the last few chosen are dimmed according to how
   * close the first one left out is, so lights change hands at zero brightness.
   */
  commit(): void {
    this.requests.sort((a, b) => a.distance - b.distance);
    const cutOff = this.requests[this.lights.length]?.distance ?? Infinity;
    this.lights.forEach((light, index) => {
      const request = this.requests[index];
      light.intensity = 0;
      if (!request) return;
      light.intensity = request.intensity * (request.distance === 0 ? 1 : 1 - smoothstep(HAND_OVER_START, 1, request.distance / cutOff));
      light.position.copy(request.position);
      light.color.copy(request.colour);
      light.distance = request.reach;
    });
    this.requests = [];
  }
}

// ---------------------------------------------------------------------------
// Fixed lamps
// ---------------------------------------------------------------------------

/** Halos, painted light pools and light requests for every fixed lamp on the island. */
export class LampGlow {
  readonly pools: THREE.Mesh;
  private readonly spots: LampSpot[];
  private readonly extraSpots = new Map<string, LampSpot>();
  private readonly darkenedBuildings = new Set<number>();
  private readonly poolStrength = { value: 0 };
  /** Where lamps are faltering just now: centre, radius in tiles, and the brightness left to them. */
  private readonly dip: THREE.Vector4;

  constructor(spots: readonly LampSpot[], ground: HeightField, atmosphere: Atmosphere) {
    this.spots = [...spots];
    this.dip = atmosphere.uniforms.atmosphereLampDip.value;
    this.pools = this.buildPools(ground, atmosphere);
    this.paintPools();
  }

  /** Adds (or with null removes) a lamp that can change during play, such as a generator. */
  setExtraSpot(key: string, spot: LampSpot | null): void {
    if (spot) this.extraSpots.set(key, spot);
    else this.extraSpots.delete(key);
  }

  /** Blocks or restores the light falling from one building's windows. */
  setWindowsDark(buildingId: number, isDark: boolean): void {
    if (isDark === this.darkenedBuildings.has(buildingId)) return;
    if (isDark) this.darkenedBuildings.add(buildingId);
    else this.darkenedBuildings.delete(buildingId);
    this.paintPools();
  }

  /** Turns down every lamp within `radius` tiles of a point; brightness 1 lets them burn again. */
  dim(x: number, y: number, radius: number, brightness: number): void {
    this.dip.set(x, y, radius, brightness);
  }

  update(
    time: number, lampStrength: number, focus: THREE.Vector3, insideBuildingId: number | null,
    halos: BillboardBatch, lights: LightPool,
  ): void {
    this.poolStrength.value = lampStrength;
    const showSpot = (spot: LampSpot, index: number): void => {
      if (spot.buildingId !== null && spot.buildingId !== insideBuildingId) return;
      if (this.isDarkened(spot)) return;
      const distance = Math.hypot(spot.position.x - focus.x, spot.position.z - focus.z);
      if (distance > HALO_REACH) return;
      const look = LAMP_LOOKS[spot.size];
      const strength = (spot.alwaysLit ? 1 : lampStrength) * flameFlicker(time, index * 1.7) * this.brightnessLeftAt(spot.position);
      halos.add(spot.position, look.haloSize, spot.colour, look.haloAlpha * strength, 'glow');
      const lightPlace = spot.position.clone().setY(spot.position.y + LIGHT_RAISE);
      lights.request(lightPlace, spot.colour, look.lightIntensity * strength, look.lightReach, distance + 1);
    };
    this.spots.forEach(showSpot);
    [...this.extraSpots.values()].forEach(showSpot);
  }

  dispose(): void {
    this.pools.geometry.dispose();
    (this.pools.material as THREE.Material).dispose();
  }

  private brightnessLeftAt(position: THREE.Vector3): number {
    return Math.hypot(position.x - this.dip.x, position.z - this.dip.y) < this.dip.z ? this.dip.w : 1;
  }

  private isDarkened(spot: LampSpot): boolean {
    return spot.windowOfBuilding !== undefined && this.darkenedBuildings.has(spot.windowOfBuilding);
  }

  /** Writes each pool's colour into its vertices: black where the window has been boarded. */
  private paintPools(): void {
    const colours = this.pools.geometry.getAttribute('poolColour') as THREE.BufferAttribute;
    let vertex = 0;
    for (const spot of this.spots) {
      if (spot.buildingId !== null) continue;
      const strength = this.isDarkened(spot) ? 0 : LAMP_LOOKS[spot.size].poolAlpha;
      for (let i = 0; i < POOL_VERTICES; i++) {
        colours.setXYZ(vertex++, spot.colour.r * strength, spot.colour.g * strength, spot.colour.b * strength);
      }
    }
    colours.needsUpdate = true;
  }

  /** One mesh holding a small draped patch per outdoor lamp, brightest in the middle. */
  private buildPools(ground: HeightField, atmosphere: Atmosphere): THREE.Mesh {
    const positions: number[] = [];
    const offsets: number[] = [];
    const indices: number[] = [];
    for (const spot of this.spots) {
      if (spot.buildingId !== null) continue;
      const look = LAMP_LOOKS[spot.size];
      const firstVertex = positions.length / 3;
      for (let row = 0; row <= POOL_GRID; row++) {
        for (let column = 0; column <= POOL_GRID; column++) {
          const u = (column / POOL_GRID) * 2 - 1;
          const v = (row / POOL_GRID) * 2 - 1;
          const x = spot.position.x + u * look.poolRadius;
          const z = spot.position.z + v * look.poolRadius;
          positions.push(x, Math.max(ground.surfaceAt(x, z), 0) + POOL_LIFT, z);
          offsets.push(u, v);
          if (row === POOL_GRID || column === POOL_GRID) continue;
          const corner = firstVertex + row * (POOL_GRID + 1) + column;
          indices.push(corner, corner + POOL_GRID + 1, corner + 1, corner + 1, corner + POOL_GRID + 1, corner + POOL_GRID + 2);
        }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('poolOffset', new THREE.Float32BufferAttribute(offsets, 2));
    geometry.setAttribute('poolColour', new THREE.BufferAttribute(new Float32Array(positions.length), 3));
    geometry.setIndex(indices);
    const material = new THREE.ShaderMaterial({
      uniforms: { ...atmosphere.uniforms, poolStrength: this.poolStrength },
      defines: atmosphere.defines,
      vertexShader: /* glsl */ `
        attribute vec2 poolOffset;
        attribute vec3 poolColour;
        varying vec2 vOffset;
        varying vec3 vColour;
        varying vec3 vPlace;
        void main() {
          vOffset = poolOffset;
          vColour = poolColour;
          vPlace = position;
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        ${ATMOSPHERE_FRAGMENT}
        uniform float poolStrength;
        varying vec2 vOffset;
        varying vec3 vColour;
        varying vec3 vPlace;
        void main() {
          float falloff = max(0.0, 1.0 - dot(vOffset, vOffset));
          gl_FragColor = vec4(vColour * falloff * falloff * poolStrength * atmosphereLampBrightness(vPlace.xz) * atmosphereVisibility(vPlace), 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 3;
    mesh.visible = indices.length > 0;
    return mesh;
  }
}
