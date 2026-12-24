/**
 * Broad sheets of fog that slide across the view above head height. The ground mist
 * in atmosphere.ts does the heavy lifting; these add slow, large-scale movement and
 * parallax, with treetops standing up through them.
 */
import * as THREE from 'three';
import { Rng } from '../../core/rng';
import type { Atmosphere } from './atmosphere';
import { ATMOSPHERE_FRAGMENT } from './atmosphere';
import type { HeightField } from './heightField';

const BANK_COUNT = 14;
/** Banks wander within a square this wide centred on the view, in tiles, wrapping at its edges. */
const WANDER_SIZE = 64;
const BANK_LENGTH = { minimum: 15, maximum: 27 };
const BANK_WIDTH = { minimum: 8, maximum: 14 };
/** Height above the settled mist level, in world units. */
const BANK_HEIGHT = { minimum: 1.4, maximum: 4.2 };
const BANK_SPEED = { minimum: 0.18, maximum: 0.5 };
const BANK_OPACITY = 0.5;

interface FogBank {
  x: number;
  y: number;
  height: number;
  length: number;
  width: number;
  angle: number;
  speed: number;
}

export class FogBanks {
  readonly mesh: THREE.InstancedMesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  private readonly banks: FogBank[] = [];

  constructor(private readonly ground: HeightField, atmosphere: Atmosphere) {
    const rng = new Rng('fog banks');
    for (let i = 0; i < BANK_COUNT; i++) {
      this.banks.push({
        x: rng.range(0, WANDER_SIZE),
        y: rng.range(0, WANDER_SIZE),
        height: rng.range(BANK_HEIGHT.minimum, BANK_HEIGHT.maximum),
        length: rng.range(BANK_LENGTH.minimum, BANK_LENGTH.maximum),
        width: rng.range(BANK_WIDTH.minimum, BANK_WIDTH.maximum),
        angle: rng.range(-0.5, 0.5) - 0.4,
        speed: rng.range(BANK_SPEED.minimum, BANK_SPEED.maximum),
      });
    }
    const geometry = new THREE.PlaneGeometry(1, 1);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      uniforms: atmosphere.uniforms,
      defines: atmosphere.defines,
      vertexShader: /* glsl */ `
        varying vec2 vOffset;
        varying vec3 vPlace;
        void main() {
          vOffset = uv * 2.0 - 1.0;
          vec4 place = instanceMatrix * vec4(position, 1.0);
          vPlace = place.xyz;
          gl_Position = projectionMatrix * viewMatrix * place;
        }`,
      fragmentShader: /* glsl */ `
        ${ATMOSPHERE_FRAGMENT}
        varying vec2 vOffset;
        varying vec3 vPlace;
        void main() {
          float body = max(0.0, 1.0 - dot(vOffset, vOffset));
          vec2 drift = vec2(0.013, 0.006) * atmosphereTime;
          float cloud = texture2D(atmosphereNoise, vPlace.xz * 0.031 - drift + vPlace.y * 0.13).r;
          float curl = texture2D(atmosphereNoise, vPlace.xz * 0.092 - drift * 2.1).g;
          float alpha = smoothstep(0.38, 0.95, cloud * 0.75 + curl * 0.4) * body * min(${BANK_OPACITY.toFixed(2)} * atmosphereFogScale, 0.8);
          // Keep the middle of the view, where the player is, mostly clear.
          alpha *= smoothstep(2.0, 11.0, distance(vPlace.xz, atmosphereFocus.xz));
          alpha *= 1.0 - atmosphereLampClearing(vPlace);
          vec3 colour = mix(atmosphereFogColour * 1.2, atmosphereRitualColour * 1.2, atmosphereRitualTaint(vPlace.xz) * 0.8);
          gl_FragColor = vec4(colour, alpha);
        }`,
      transparent: true, depthWrite: false,
    });
    this.mesh = new THREE.InstancedMesh(geometry, material, BANK_COUNT);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 8;
  }

  update(time: number, focus: THREE.Vector3): void {
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    this.banks.forEach((bank, index) => {
      const x = wrapAround(bank.x + time * bank.speed, focus.x);
      const y = wrapAround(bank.y + time * bank.speed * 0.45, focus.z);
      const height = this.ground.mistLevelAt(x, y) + bank.height;
      rotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, bank.angle);
      matrix.compose(new THREE.Vector3(x, height, y), rotation, new THREE.Vector3(bank.length, 1, bank.width));
      this.mesh.setMatrixAt(index, matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.dispose();
  }
}

/** The copy of a repeating position that lies nearest to the centre of the view. */
function wrapAround(value: number, centre: number): number {
  const offset = value - centre + WANDER_SIZE / 2;
  return centre - WANDER_SIZE / 2 + (((offset % WANDER_SIZE) + WANDER_SIZE) % WANDER_SIZE);
}
