/**
 * The lighthouse's sweeping beam, seen as light caught in the fog: two opposed
 * wedges that turn slowly around the great lamp once the player has lit it.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import { ATMOSPHERE_FRAGMENT } from './atmosphere';

const BEAM_LENGTH = 46;
const BEAM_END_RADIUS = 3.6;
const BEAM_START_RADIUS = 0.35;
/** The beam dips so that it brushes the land, in radians. */
const BEAM_DIP = 0.12;
/** Seconds for one full turn. */
const TURN_SECONDS = 16;
const BEAM_BRIGHTNESS = 0.34;
/** Share of the beam's brightness left in full daylight. */
const DAYLIGHT_SHARE = 0.25;

export class LighthouseBeam {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly brightness = { value: 0 };

  constructor(atmosphere: Atmosphere) {
    const beam = new THREE.CylinderGeometry(BEAM_END_RADIUS, BEAM_START_RADIUS, BEAM_LENGTH, 20, 1, true);
    beam.translate(0, BEAM_LENGTH / 2, 0);
    beam.rotateX(Math.PI / 2 + BEAM_DIP);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...atmosphere.uniforms, beamBrightness: this.brightness, beamColour: { value: new THREE.Color(PALETTE.lamplight) },
      },
      defines: atmosphere.defines,
      vertexShader: /* glsl */ `
        varying float vAlong;
        varying vec3 vPlace;
        varying vec3 vNormalView;
        varying vec3 vPlaceView;
        void main() {
          vAlong = clamp(length(position) / ${BEAM_LENGTH.toFixed(1)}, 0.0, 1.0);
          vec4 place = modelMatrix * vec4(position, 1.0);
          vPlace = place.xyz;
          vPlaceView = (viewMatrix * place).xyz;
          vNormalView = normalMatrix * normal;
          gl_Position = projectionMatrix * vec4(vPlaceView, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        ${ATMOSPHERE_FRAGMENT}
        uniform float beamBrightness;
        uniform vec3 beamColour;
        varying float vAlong;
        varying vec3 vPlace;
        varying vec3 vNormalView;
        varying vec3 vPlaceView;
        void main() {
          // Brightest where the eye looks through the thick middle of the cone.
          float depth = abs(dot(normalize(vNormalView), normalize(vPlaceView)));
          float swirl = texture2D(atmosphereNoise, vPlace.xz * 0.05 - atmosphereTime * 0.01).r;
          float fade = pow(1.0 - vAlong, 1.4);
          gl_FragColor = vec4(beamColour * depth * depth * fade * (0.5 + 0.8 * swirl) * beamBrightness, 1.0);
        }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(beam, material);
    const opposite = new THREE.Mesh(beam, material);
    opposite.rotation.y = Math.PI;
    this.mesh.add(opposite);
    this.mesh.visible = false;
    for (const wedge of [this.mesh, opposite]) wedge.renderOrder = 9;
  }

  /** Lights the beam at the lamp's position, or puts it out with null. */
  shineFrom(place: THREE.Vector3 | null): void {
    this.mesh.visible = place !== null;
    if (place) this.mesh.position.copy(place);
  }

  update(time: number, lampStrength: number): void {
    this.mesh.rotation.y = (time / TURN_SECONDS) * Math.PI * 2;
    this.brightness.value = BEAM_BRIGHTNESS * (DAYLIGHT_SHARE + (1 - DAYLIGHT_SHARE) * lampStrength);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
