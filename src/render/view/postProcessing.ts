/**
 * What happens to the picture after the scene is drawn: a restrained bloom around
 * lamps, then one final pass for tone, colour grade, vignette, grain, and the way
 * the world comes loose when the player's sanity fails.
 *
 * Only two things touch every pixel: the scene itself and the final pass. Everything in
 * between runs on small copies, because pixels are what a tablet runs out of first.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import type { SceneConditions } from '../api';
import { LampBloom } from './lampBloom';
import { easeFactor, smoothstep } from './maths';
import type { QualitySettings } from './quality';

/** How strongly the bloom is laid over the picture. */
const BLOOM_STRENGTH = 0.155;

/** Sanity at which distortion begins and at which it is at its worst. */
const UNEASE_BEGINS = 0.62;
const UNEASE_PEAKS = 0.06;
/** How quickly the picture follows changes in sanity and combat, per second. */
const MOOD_RATE = 1.6;

const FINAL_VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FINAL_FRAGMENT = /* glsl */ `
uniform sampler2D sceneImage;
uniform sampler2D bloomImage;
uniform float bloomStrength;   // 0 = no bloom
uniform float time;
uniform float aspect;
uniform float exposure;
uniform float unease;   // 0 = calm, 1 = sanity gone
uniform float combat;   // 0..1
varying vec2 vUv;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

/** Gentle filmic shoulder: leaves dark and middle tones alone, rolls off highlights. */
vec3 toneMap(vec3 colour) {
  vec3 x = colour * exposure;
  return x * (1.0 + x / 6.25) / (1.0 + x * 0.55);
}

vec3 toDisplay(vec3 linear) {
  return mix(linear * 12.92, 1.055 * pow(max(linear, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, linear));
}

void main() {
  vec2 fromCentre = vUv - 0.5;
  float edge = smoothstep(0.12, 0.72, length(fromCentre * vec2(min(aspect, 1.35), 1.0)));

  // --- Sanity: the image breathes, its edges swim, and its colours come apart. ---
  float deep = smoothstep(0.55, 1.0, unease);
  float breath = sin(time * 0.9) * 0.5 + 0.5;
  vec2 place = 0.5 + fromCentre * (1.0 - deep * 0.022 * breath);
  vec2 swim = vec2(
    sin(place.y * 9.0 + time * 0.8) + 0.5 * sin(place.y * 23.0 - time * 1.7),
    cos(place.x * 8.0 - time * 0.7) + 0.5 * sin(place.x * 19.0 + time * 1.3));
  place += swim * (0.0015 + 0.0085 * edge) * unease;
  vec2 split = fromCentre * (0.0012 + unease * (0.004 + 0.016 * edge) * (0.75 + 0.25 * sin(time * 1.9)));

  vec3 colour;
  colour.r = texture2D(sceneImage, place + split).r;
  colour.g = texture2D(sceneImage, place).g;
  colour.b = texture2D(sceneImage, place - split).b;

  if (bloomStrength > 0.0) colour += texture2D(bloomImage, place).rgb * bloomStrength;

  colour = toDisplay(toneMap(colour));

  // --- Grade: cold lifted shadows, muted colour, warmth allowed to survive. ---
  float luminance = dot(colour, vec3(0.2126, 0.7152, 0.0722));
  float warmth = clamp((colour.r - colour.b) * 2.2, 0.0, 1.0);
  float pulse = unease * (0.35 + 0.3 * sin(time * 0.6));
  float saturation = mix(0.86, 1.1, warmth) * (1.0 - 0.75 * pulse) * (1.0 - 0.12 * combat);
  colour = mix(vec3(luminance), colour, saturation);
  vec3 lift = vec3(0.014, 0.026, 0.031);
  colour = lift + colour * (1.0 - lift);
  colour = mix(colour, colour * vec3(0.93, 1.0, 1.045), (1.0 - warmth) * (0.6 + 0.4 * combat));
  colour = mix(colour, smoothstep(0.0, 1.0, colour), 0.28);
  colour *= mix(vec3(1.0), vec3(0.94, 0.985, 1.05), combat);

  // --- Vignette and grain. ---
  float vignette = edge * edge * (0.3 + 0.14 * combat + unease * (0.32 + 0.12 * breath));
  colour *= 1.0 - min(vignette, 0.92);
  float grain = hash(gl_FragCoord.xy + fract(time * 7.13) * 317.0) - 0.5;
  colour += grain * (0.032 + 0.05 * unease) * (1.0 - 0.6 * luminance);

  gl_FragColor = vec4(colour, 1.0);
}`;

export class PostProcessing {
  private readonly sceneTarget: THREE.WebGLRenderTarget;
  private readonly bloom: LampBloom | null;
  private readonly finalMaterial: THREE.ShaderMaterial;
  private readonly finalQuad: FullScreenQuad;

  constructor(
    private readonly renderer: THREE.WebGLRenderer, private readonly scene: THREE.Scene, private readonly camera: THREE.Camera,
    private readonly quality: QualitySettings,
  ) {
    this.sceneTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: quality.multisamples });
    this.bloom = quality.bloom ? new LampBloom() : null;
    this.finalMaterial = new THREE.ShaderMaterial({
      uniforms: {
        sceneImage: { value: this.sceneTarget.texture },
        bloomImage: { value: this.bloom?.texture ?? null },
        bloomStrength: { value: this.bloom ? BLOOM_STRENGTH : 0 },
        time: { value: 0 }, aspect: { value: 1 }, exposure: { value: 1.42 },
        unease: { value: 0 }, combat: { value: 0 },
      },
      vertexShader: FINAL_VERTEX, fragmentShader: FINAL_FRAGMENT, depthTest: false, depthWrite: false,
    });
    this.finalQuad = new FullScreenQuad(this.finalMaterial);
  }

  /** Matches the drawing buffer, in physical pixels. `renderScale` below 1 also calls for lighter anti-aliasing. */
  resize(width: number, height: number, renderScale: number): void {
    // Takes effect because the size changes with the scale, which makes the target start afresh.
    this.sceneTarget.samples = renderScale < 1 ? this.quality.multisamplesWhenScaled : this.quality.multisamples;
    this.sceneTarget.setSize(width, height);
    this.bloom?.setSize(width, height);
    this.finalMaterial.uniforms.aspect!.value = width / Math.max(height, 1);
  }

  render(conditions: SceneConditions, time: number, deltaSeconds: number): void {
    const { renderer } = this;
    const { uniforms } = this.finalMaterial;
    const mood = easeFactor(MOOD_RATE, deltaSeconds);
    uniforms.time!.value = time;
    uniforms.unease!.value += (smoothstep(UNEASE_BEGINS, UNEASE_PEAKS, conditions.sanity) - uniforms.unease!.value) * mood;
    uniforms.combat!.value += ((conditions.inCombat ? 1 : 0) - uniforms.combat!.value) * mood;

    renderer.setRenderTarget(this.sceneTarget);
    renderer.render(this.scene, this.camera);
    this.bloom?.render(renderer, this.sceneTarget);
    renderer.setRenderTarget(null);
    this.finalQuad.render(renderer);
  }

  dispose(): void {
    this.sceneTarget.dispose();
    this.bloom?.dispose();
    this.finalMaterial.dispose();
    this.finalQuad.dispose();
  }
}
