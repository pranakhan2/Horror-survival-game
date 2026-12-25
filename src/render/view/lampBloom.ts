/**
 * The soft bleed of light around lamps and fires. The brightest parts of the picture
 * are gathered at a quarter of its size, spread through ever smaller copies, and
 * added back up again; the final pass then lays the result over the scene. Nothing
 * here runs at full resolution, which is where the time goes on a tablet.
 */
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

/** Linear luminance above which a surface bleeds light. */
const THRESHOLD = 0.85;
/** The first copy is this many times smaller than the picture; each further one is half the size again. */
const FIRST_REDUCTION = 4;
const LEVEL_COUNT = 5;
/** How much each wider, fainter copy counts compared with the one above it. Above 1 favours a broad, foggy glow. */
const WIDER_GAIN = 1.1;

const VERTEX = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/** Keeps only light above the threshold, testing each sample alone so that small lamps are not averaged away. */
const GATHER_FRAGMENT = /* glsl */ `
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUv;
vec3 bright(vec2 offset) {
  vec3 colour = min(texture2D(image, vUv + offset * texel).rgb, vec3(16.0));
  return colour * smoothstep(${THRESHOLD.toFixed(2)}, ${(THRESHOLD + 0.05).toFixed(2)}, dot(colour, vec3(0.299, 0.587, 0.114)));
}
void main() {
  vec3 sum = bright(vec2(-1.0, -1.0)) + bright(vec2(1.0, -1.0)) + bright(vec2(-1.0, 1.0)) + bright(vec2(1.0, 1.0));
  gl_FragColor = vec4(sum * 0.25, 1.0);
}`;

const SHRINK_FRAGMENT = /* glsl */ `
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(image, vUv).rgb * 4.0;
  sum += texture2D(image, vUv + vec2(-1.0, -1.0) * texel).rgb + texture2D(image, vUv + vec2(1.0, -1.0) * texel).rgb;
  sum += texture2D(image, vUv + vec2(-1.0, 1.0) * texel).rgb + texture2D(image, vUv + vec2(1.0, 1.0) * texel).rgb;
  gl_FragColor = vec4(sum / 8.0, 1.0);
}`;

const SPREAD_FRAGMENT = /* glsl */ `
uniform sampler2D image;
uniform vec2 texel;
varying vec2 vUv;
void main() {
  vec3 sum = texture2D(image, vUv + vec2(-2.0, 0.0) * texel).rgb + texture2D(image, vUv + vec2(2.0, 0.0) * texel).rgb;
  sum += texture2D(image, vUv + vec2(0.0, -2.0) * texel).rgb + texture2D(image, vUv + vec2(0.0, 2.0) * texel).rgb;
  sum += 2.0 * (texture2D(image, vUv + vec2(-1.0, -1.0) * texel).rgb + texture2D(image, vUv + vec2(1.0, -1.0) * texel).rgb);
  sum += 2.0 * (texture2D(image, vUv + vec2(-1.0, 1.0) * texel).rgb + texture2D(image, vUv + vec2(1.0, 1.0) * texel).rgb);
  gl_FragColor = vec4(sum / 12.0 * ${WIDER_GAIN.toFixed(2)}, 1.0);
}`;

export class LampBloom {
  private readonly levels = Array.from({ length: LEVEL_COUNT }, () => new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, depthBuffer: false,
  }));
  private readonly gather = createStage(GATHER_FRAGMENT);
  private readonly shrink = createStage(SHRINK_FRAGMENT);
  private readonly spread = createStage(SPREAD_FRAGMENT, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  private readonly quad = new FullScreenQuad();

  /** The finished glow, to be added to the picture. */
  get texture(): THREE.Texture {
    return this.levels[0]!.texture;
  }

  /** `width` and `height` are those of the picture, in pixels. */
  setSize(width: number, height: number): void {
    this.levels.forEach((level, index) => {
      const reduction = FIRST_REDUCTION * 2 ** index;
      level.setSize(Math.max(1, Math.round(width / reduction)), Math.max(1, Math.round(height / reduction)));
    });
  }

  render(renderer: THREE.WebGLRenderer, picture: THREE.WebGLRenderTarget): void {
    const { autoClear } = renderer;
    renderer.autoClear = false;
    this.draw(renderer, this.gather, picture, this.levels[0]!);
    for (let i = 1; i < LEVEL_COUNT; i++) this.draw(renderer, this.shrink, this.levels[i - 1]!, this.levels[i]!);
    for (let i = LEVEL_COUNT - 1; i > 0; i--) this.draw(renderer, this.spread, this.levels[i]!, this.levels[i - 1]!);
    renderer.autoClear = autoClear;
  }

  dispose(): void {
    for (const level of this.levels) level.dispose();
    for (const stage of [this.gather, this.shrink, this.spread]) stage.dispose();
    this.quad.dispose();
  }

  private draw(renderer: THREE.WebGLRenderer, stage: THREE.ShaderMaterial, from: THREE.WebGLRenderTarget, to: THREE.WebGLRenderTarget): void {
    stage.uniforms.image!.value = from.texture;
    (stage.uniforms.texel!.value as THREE.Vector2).set(1 / from.width, 1 / from.height);
    this.quad.material = stage;
    renderer.setRenderTarget(to);
    this.quad.render(renderer);
  }
}

function createStage(fragmentShader: string, options: THREE.ShaderMaterialParameters = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: { image: { value: null }, texel: { value: new THREE.Vector2() } },
    vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false, ...options,
  });
}
