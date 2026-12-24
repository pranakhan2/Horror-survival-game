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

const SWELL_DECLARATION = /* glsl */ `
float swellHeight(vec2 place) {
  return sin(place.x * 0.55 + atmosphereTime * 0.7) * 0.45
       + sin(place.y * 0.8 - atmosphereTime * 0.55 + place.x * 0.3) * 0.35
       + sin((place.x + place.y) * 1.7 + atmosphereTime * 1.1) * 0.2;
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
  float depth = max(0.0, vAtmospherePlace.y - atmosphereGroundSample(place).r);
  float slowNoise = texture2D(atmosphereNoise, place * 0.031 + atmosphereTime * 0.0016).r;
  float quickNoise = texture2D(atmosphereNoise, place * 0.17 - atmosphereTime * vec2(0.006, 0.004)).g;

  diffuseColor.rgb = mix(waterShallow, waterDeep, 1.0 - exp(-depth * 1.15));
  diffuseColor.rgb *= 0.78 + 0.45 * slowNoise;
  diffuseColor.a = mix(0.3, 0.97, 1.0 - exp(-depth * 2.6));

  // Foam: a broken line at the very edge, then fainter bands rolling in from deeper water.
  float edge = 1.0 - smoothstep(0.015, 0.085, depth);
  float rolling = sin(depth * 17.0 + atmosphereTime * 0.9 + slowNoise * 9.0) * 0.5 + 0.5;
  float bands = smoothstep(0.62, 0.95, rolling * 0.55 + quickNoise * 0.6) * (1.0 - smoothstep(0.1, 0.62, depth));
  float chop = texture2D(atmosphereNoise, place * vec2(0.29, 0.47) + atmosphereTime * vec2(0.011, -0.007)).g;
  float flecks = smoothstep(0.7, 0.82, chop) * smoothstep(0.5, 0.75, slowNoise) * 0.3;
  // Facets tilted away from the sky read darker: this is what makes the swell visible on a dull day.
  vec3 facet = normalize(cross(dFdx(vAtmospherePlace), dFdy(vAtmospherePlace)));
  diffuseColor.rgb *= 1.0 + clamp((facet.x + facet.z * 0.6) * sign(facet.y) * 2.6, -0.4, 0.55);
  float foam = clamp(edge * (0.35 + 0.65 * quickNoise) + bands * 0.6 + flecks, 0.0, 0.9);
  diffuseColor.rgb = mix(diffuseColor.rgb, waterFoam, foam);
  diffuseColor.a = max(diffuseColor.a, foam);
}
`;

export class Water {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;

  constructor(atmosphere: Atmosphere) {
    const facets = Math.round(SHEET_SIZE / FACET_SIZE);
    const geometry = new THREE.PlaneGeometry(SHEET_SIZE, SHEET_SIZE, facets, facets);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff, flatShading: true, roughness: 0.3, metalness: 0, transparent: true, depthWrite: false,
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
        .replace('#include <color_fragment>', WATER_COLOUR);
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.y = SEA_LEVEL;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
  }

  /** Keeps the sheet under the camera, moving in whole facets so the swell does not slide. */
  follow(focus: THREE.Vector3): void {
    this.mesh.position.x = Math.round(focus.x / FACET_SIZE) * FACET_SIZE;
    this.mesh.position.z = Math.round(focus.z / FACET_SIZE) * FACET_SIZE;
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
