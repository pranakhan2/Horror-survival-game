/**
 * Camera-facing soft sprites, all drawn in a single call. Halos, glints, sparks,
 * puffs and embers are re-added every frame between `begin` and `commit`.
 */
import * as THREE from 'three';
import type { Atmosphere } from './atmosphere';
import { ATMOSPHERE_FRAGMENT } from './atmosphere';

/** `glow` adds light with a soft core, `spark` is a sharp four-pointed star, `smoke` covers what is behind it, `bird` is a small dark shape beating its wings. */
export type SpriteStyle = 'glow' | 'spark' | 'smoke' | 'bird';

const STYLE_CODES: Record<SpriteStyle, number> = { glow: 0, spark: 1, smoke: 2, bird: 3 };
/** Sprites are pulled this far towards the camera so walls do not slice through their middles, in world units. */
const PULL_TOWARDS_CAMERA = 0.6;

export class BillboardBatch {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  private readonly places: THREE.InstancedBufferAttribute;
  private readonly tints: THREE.InstancedBufferAttribute;
  private readonly styles: THREE.InstancedBufferAttribute;
  private count = 0;

  constructor(private readonly capacity: number, atmosphere: Atmosphere) {
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geometry.setIndex([0, 1, 2, 0, 2, 3]);
    this.places = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.tints = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.styles = new THREE.InstancedBufferAttribute(new Float32Array(capacity), 1);
    for (const attribute of [this.places, this.tints, this.styles]) attribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('spritePlace', this.places);
    geometry.setAttribute('spriteTint', this.tints);
    geometry.setAttribute('spriteStyle', this.styles);
    geometry.instanceCount = 0;

    const material = new THREE.ShaderMaterial({
      uniforms: atmosphere.uniforms,
      defines: atmosphere.defines,
      vertexShader: /* glsl */ `
        attribute vec4 spritePlace;  // xyz position, w half-size
        attribute vec4 spriteTint;   // rgb colour, a opacity
        attribute float spriteStyle;
        varying vec2 vCorner;
        varying vec4 vTint;
        varying float vStyle;
        varying vec3 vPlace;
        void main() {
          vCorner = position.xy;
          vTint = spriteTint;
          vStyle = spriteStyle;
          vPlace = spritePlace.xyz;
          vec4 viewPlace = viewMatrix * vec4(spritePlace.xyz, 1.0);
          viewPlace.xyz -= normalize(viewPlace.xyz) * ${PULL_TOWARDS_CAMERA.toFixed(2)};
          viewPlace.xy += position.xy * spritePlace.w;
          gl_Position = projectionMatrix * viewPlace;
        }`,
      fragmentShader: /* glsl */ `
        ${ATMOSPHERE_FRAGMENT}
        varying vec2 vCorner;
        varying vec4 vTint;
        varying float vStyle;
        varying vec3 vPlace;
        void main() {
          float radius = length(vCorner);
          if (radius > 1.0) discard;
          float edge = 1.0 - radius;
          float shape;
          float covers = 0.0; // 0 adds light, 1 hides the background
          if (vStyle < 0.5) {
            shape = edge * edge * 0.55 + pow(edge, 7.0) * 1.2;
          } else if (vStyle < 1.5) {
            vec2 arms = abs(vCorner);
            shape = edge * clamp(0.035 / (arms.x * arms.y * 6.0 + 0.02), 0.0, 1.6);
          } else if (vStyle > 2.5) {
            // Two wings rising and falling from a small body, each bird out of step with the rest.
            float beat = sin(atmosphereTime * 17.0 + dot(floor(vPlace.xz * 0.5), vec2(2.1, 3.7)));
            float span = abs(vCorner.x);
            float wing = abs(vCorner.y - span * beat * 0.75) - 0.17 * (1.0 - span);
            shape = 1.0 - smoothstep(0.0, 0.09, min(wing, length(vCorner * vec2(1.0, 0.8)) - 0.17));
            covers = 1.0;
          } else {
            shape = smoothstep(0.0, 0.8, edge);
            covers = 1.0;
          }
          // Distant glows sink into the haze but, being light, reach further through it than surfaces do.
          float visibility = sqrt(1.0 - atmosphereHaze(vPlace, atmosphereRitualTaint(vPlace.xz)));
          float alpha = shape * vTint.a * visibility;
          // Smoke is lit by its surroundings, so it borrows the brightness of the fog.
          vec3 surroundings = min(atmosphereFogColour * 3.0 + 0.04, vec3(1.3));
          gl_FragColor = vec4(vTint.rgb * mix(vec3(1.0), surroundings, covers) * alpha, alpha * covers);
        }`,
      transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
      blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  /** Forgets last frame's sprites. */
  begin(): void {
    this.count = 0;
  }

  add(position: THREE.Vector3, halfSize: number, colour: THREE.Color, opacity: number, style: SpriteStyle): void {
    if (this.count >= this.capacity || opacity <= 0.003) return;
    const index = this.count++;
    this.places.setXYZW(index, position.x, position.y, position.z, halfSize);
    this.tints.setXYZW(index, colour.r, colour.g, colour.b, opacity);
    this.styles.setX(index, STYLE_CODES[style]);
  }

  /** Uploads this frame's sprites. */
  commit(): void {
    this.mesh.geometry.instanceCount = this.count;
    this.mesh.visible = this.count > 0;
    for (const attribute of [this.places, this.tints, this.styles]) {
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, this.count * attribute.itemSize);
      attribute.needsUpdate = true;
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
