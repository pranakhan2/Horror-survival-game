/**
 * Cheaper versions of two steps Three.js runs for every lit pixel, spliced into its shaders:
 *   - lamps that do not reach a pixel are skipped, and so is the sun on faces turned from it
 *     (by day, that is every lamp in the pool);
 *   - shadows are smoothed with four samples instead of sixteen. At the size a shadow
 *     texel has on screen the two are hard to tell apart.
 * Use with `THREE.BasicShadowMap`, whose single hard sample is what gets replaced.
 */
import * as THREE from 'three';

const LIGHT_STEP = 'RE_Direct( directLight,';
const SUN_LOOKUP = 'getDirectionalLightInfo( directionalLight, directLight );';
const HARD_SHADOW_SAMPLE = 'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );';

/** Bilinear blend of the four nearest shadow comparisons. */
const SMOOTH_SHADOW_SAMPLE = /* glsl */ `
vec2 shadowTexel = vec2(1.0) / shadowMapSize;
vec2 shadowCorner = shadowCoord.xy * shadowMapSize - 0.5;
vec2 shadowBlend = fract(shadowCorner);
vec2 shadowPlace = (floor(shadowCorner) + 0.5) * shadowTexel;
shadow = mix(
  mix(texture2DCompare(shadowMap, shadowPlace, shadowCoord.z),
      texture2DCompare(shadowMap, shadowPlace + vec2(shadowTexel.x, 0.0), shadowCoord.z), shadowBlend.x),
  mix(texture2DCompare(shadowMap, shadowPlace + vec2(0.0, shadowTexel.y), shadowCoord.z),
      texture2DCompare(shadowMap, shadowPlace + shadowTexel, shadowCoord.z), shadowBlend.x),
  shadowBlend.y);`;

const LEAN_LIGHTS = splice(
  splice(THREE.ShaderChunk.lights_fragment_begin, LIGHT_STEP, `if ( directLight.visible ) ${LIGHT_STEP}`),
  SUN_LOOKUP, `${SUN_LOOKUP}\n\t\tdirectLight.visible = dot( geometryNormal, directLight.direction ) > 0.0;`,
);
const LEAN_SHADOWS = splice(THREE.ShaderChunk.shadowmap_pars_fragment, HARD_SHADOW_SAMPLE, SMOOTH_SHADOW_SAMPLE);

/** Swaps the lean steps into a lit material's fragment shader; leaves unlit ones as they are. */
export function leanLighting(fragmentShader: string): string {
  return fragmentShader
    .replace('#include <lights_fragment_begin>', LEAN_LIGHTS)
    .replace('#include <shadowmap_pars_fragment>', LEAN_SHADOWS);
}

/** Replaces every occurrence, and complains when a new version of Three.js no longer has any. */
function splice(chunk: string, original: string, replacement: string): string {
  if (!chunk.includes(original)) {
    console.warn(`leanLighting: "${original}" is not in this version of Three.js; drawing will be slower.`);
    return chunk;
  }
  return chunk.replaceAll(original, replacement);
}
