/**
 * Two flat sheets for omens: a pale face behind a window pane, and a long shadow
 * passing under the surface of the sea. Each is a single quad with its shape drawn in
 * the shader, hidden while nothing is happening.
 */
import * as THREE from 'three';
import { SEA_LEVEL } from '../../world/types';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import { ATMOSPHERE_FRAGMENT } from './atmosphere';

/** Height of the sheet above the still sea, enough to clear the swell. */
const SHADOW_LIFT = 0.14;
const SHADOW_SIZE = { length: 10, width: 5.5 };
const FACE_SIZE = { width: 0.64, height: 0.98 };

const VERTEX = /* glsl */ `
varying vec2 vSheet;   // -1..1 across the sheet
varying vec3 vPlace;
void main() {
  vSheet = uv * 2.0 - 1.0;
  vec4 place = modelMatrix * vec4(position, 1.0);
  vPlace = place.xyz;
  gl_Position = projectionMatrix * viewMatrix * place;
}`;

/** Head and shoulders, leaning a little, with hollows where the eyes should be. */
const FACE_FRAGMENT = /* glsl */ `
${ATMOSPHERE_FRAGMENT}
uniform float opacity;
uniform float backlight;   // 1 = a lamp burns in the room behind
uniform vec3 pallor;
varying vec2 vSheet;
varying vec3 vPlace;
void main() {
  vec2 head = (vSheet - vec2(0.06, 0.12)) / vec2(0.5, 0.5);
  head.x *= 1.0 + 0.28 * max(0.0, -head.y);   // narrow jaw
  float face = 1.0 - smoothstep(0.8, 1.0, length(head));
  float shoulders = 1.0 - smoothstep(0.75, 1.0, length((vSheet - vec2(0.0, -1.12)) / vec2(0.95, 0.72)));
  float leftEye = 1.0 - smoothstep(0.5, 1.0, length((head - vec2(-0.36, 0.1)) / vec2(0.25, 0.2)));
  float rightEye = 1.0 - smoothstep(0.5, 1.0, length((head - vec2(0.36, 0.1)) / vec2(0.25, 0.2)));
  float mouth = 1.0 - smoothstep(0.4, 1.0, length((head - vec2(0.0, -0.55)) / vec2(0.17, 0.26)));
  float hollow = max(max(leftEye, rightEye), mouth);
  // Against a dark room the face is the lightest thing there; against a lamp it is a shape cut out of the light.
  float skyLight = max(atmosphereFogColour.r, max(atmosphereFogColour.g, atmosphereFogColour.b));
  vec3 pale = pallor * (0.16 + skyLight * 1.35) * mix(1.0, 0.05, hollow);
  vec3 against = pallor * vec3(0.06, 0.04, 0.025) * mix(1.0, 0.2, hollow);
  vec3 colour = mix(pallor * 0.015, mix(pale, against, backlight), face);
  float alpha = max(face, shoulders * 0.85) * opacity;
  vec2 fog = atmosphereFogAt(vPlace) * 0.75;
  gl_FragColor = vec4(applyAtmosphere(colour, vPlace, fog), alpha);
}`;

/** A tapering, slowly bending body, and the faint V its passing draws on the surface. Travels towards +x of the sheet. */
const SHADOW_FRAGMENT = /* glsl */ `
${ATMOSPHERE_FRAGMENT}
uniform float opacity;
uniform vec3 depths;
uniform vec3 ripple;
varying vec2 vSheet;
varying vec3 vPlace;
void main() {
  float along = vSheet.x;
  float bend = sin(along * 3.4 - atmosphereTime * 1.9) * 0.07 * (0.35 + 0.65 * smoothstep(0.7, -0.8, along));
  float girth = 0.23 * pow(max(0.0, 1.0 - along * along), 0.65) * mix(0.35, 1.0, smoothstep(-0.95, 0.35, along));
  float body = 1.0 - smoothstep(girth * 0.35, girth + 0.07, abs(vSheet.y - bend));
  body *= smoothstep(0.0, 0.05, girth);

  float behind = 0.86 - along;                      // distance back from the snout
  float spread = behind * 0.42;
  float arm = abs(vSheet.y - bend * 0.4) - spread;
  float wake = exp(-arm * arm * 700.0) + 0.5 * exp(-(arm + 0.11) * (arm + 0.11) * 900.0);
  wake *= smoothstep(0.0, 0.12, behind) * (1.0 - smoothstep(0.7, 1.75, behind)) * (1.0 - smoothstep(0.8, 1.0, abs(vSheet.y)));
  wake *= 0.65 + 0.35 * sin(behind * 26.0 - atmosphereTime * 5.0);

  float depth = -atmosphereGroundSample(vPlace.xz).r;
  float room = smoothstep(0.1, 0.55, depth);        // nothing this size fits in the shallows
  float shadow = body * 0.8 * room;
  float foam = max(0.0, wake) * 0.5 * smoothstep(0.0, 0.3, depth);
  float skyLight = max(atmosphereFogColour.r, max(atmosphereFogColour.g, atmosphereFogColour.b));
  vec3 colour = mix(depths, ripple * (0.05 + skyLight), foam / max(shadow + foam, 0.001));
  vec2 fog = atmosphereFogAt(vPlace) * 0.6;
  gl_FragColor = vec4(applyAtmosphere(colour, vPlace, fog), max(shadow, foam) * opacity);
}`;

/** A quad with its own opacity; invisible, and free, at zero. */
class OmenSheet {
  readonly mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;

  constructor(
    geometry: THREE.PlaneGeometry, fragmentShader: string, renderOrder: number, atmosphere: Atmosphere,
    uniforms: Record<string, THREE.IUniform>,
  ) {
    const material = new THREE.ShaderMaterial({
      uniforms: { ...atmosphere.uniforms, opacity: { value: 0 }, ...uniforms }, defines: atmosphere.defines,
      vertexShader: VERTEX, fragmentShader, transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.renderOrder = renderOrder;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
  }

  setOpacity(opacity: number): void {
    this.mesh.material.uniforms.opacity!.value = opacity;
    this.mesh.visible = opacity > 0.004;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

/** Someone looking out of a window. */
export class WindowFace extends OmenSheet {
  constructor(atmosphere: Atmosphere) {
    super(new THREE.PlaneGeometry(FACE_SIZE.width, FACE_SIZE.height), FACE_FRAGMENT, 4, atmosphere, {
      backlight: { value: 0 }, pallor: { value: new THREE.Color(PALETTE.monsterPale) },
    });
  }

  /** Stands the face in a pane, looking along `outward`. `backlight` is how brightly the room behind is lit, 0..1. */
  standAt(pane: THREE.Vector3, outward: THREE.Vector3, backlight: number): void {
    this.mesh.position.copy(pane);
    this.mesh.rotation.y = Math.atan2(outward.x, outward.z);
    this.mesh.material.uniforms.backlight!.value = backlight;
  }
}

/** Something long under the water. */
export class WaterShadow extends OmenSheet {
  constructor(atmosphere: Atmosphere) {
    super(new THREE.PlaneGeometry(SHADOW_SIZE.length, SHADOW_SIZE.width).rotateX(-Math.PI / 2), SHADOW_FRAGMENT, 2, atmosphere, {
      depths: { value: new THREE.Color(PALETTE.seaDeep).multiplyScalar(0.12) }, ripple: { value: new THREE.Color(PALETTE.foam) },
    });
  }

  /** `heading` is the direction of travel over the map. */
  swimAt(x: number, y: number, heading: { x: number; y: number }): void {
    this.mesh.position.set(x, SEA_LEVEL + SHADOW_LIFT, y);
    this.mesh.rotation.y = Math.atan2(-heading.y, heading.x);
  }
}
