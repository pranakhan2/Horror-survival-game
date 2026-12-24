/**
 * Sun, moon and sky. One directional light casts shadows; its shadow camera follows
 * the view and moves in whole texels so shadow edges never shimmer.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import { easeFactor } from './maths';
import type { Ambience } from './timeOfDay';
import { createAmbience, keyLightDirection, sampleAmbience } from './timeOfDay';

/** Distance of the light from the camera target, in world units. */
const LIGHT_DISTANCE = 60;
/** Half the width of the shadowed area, in tiles, and how it grows with zoom. */
const MINIMUM_SHADOW_REACH = 18;
const MAXIMUM_SHADOW_REACH = 32;
/** How fast the light settles after a jump in time, per second. */
const AMBIENCE_RATE = 2.5;
/** How fast the fog thickens or thins when the island's weather changes, per second. */
const FOG_SCALE_RATE = 0.6;
/** How far the ritual fog's colour leans from its palette tone towards the eldritch glow, 0..1. */
const RITUAL_UNNATURALNESS = 0.14;
/** Glow the ritual fog keeps even at night, relative to its palette colour. */
const RITUAL_SELF_GLOW = 0.28;

export class Lighting {
  readonly group = new THREE.Group();
  /** The light as it is right now, smoothed. */
  readonly ambience: Ambience = createAmbience();

  private readonly key = new THREE.DirectionalLight(0xffffff, 1);
  private readonly sky = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  private readonly goal: Ambience = createAmbience();
  private readonly direction = new THREE.Vector3(0, 1, 0);
  private readonly ritualColour = new THREE.Color(PALETTE.fogRitual).lerp(new THREE.Color(PALETTE.eldritch), RITUAL_UNNATURALNESS);
  private hasSettled = false;
  private fogScale = 1;

  constructor(private readonly shadowMapSize: number) {
    this.group.add(this.key, this.key.target, this.sky);
    this.key.castShadow = shadowMapSize > 0;
    if (shadowMapSize > 0) {
      this.key.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      this.key.shadow.bias = -0.0006;
      this.key.shadow.normalBias = 0.035;
      this.key.shadow.radius = 2.2;
      this.key.shadow.camera.near = 1;
      this.key.shadow.camera.far = LIGHT_DISTANCE * 2;
    }
  }

  /** `fogDensityScale` thickens (above 1) or thins (below 1) all fog; changes roll in over a few seconds. */
  update(
    hourOfDay: number, focus: THREE.Vector3, tilesAcross: number, fogDensityScale: number, atmosphere: Atmosphere, deltaSeconds: number,
  ): void {
    this.fogScale = this.hasSettled ? THREE.MathUtils.lerp(this.fogScale, fogDensityScale, easeFactor(FOG_SCALE_RATE, deltaSeconds)) : fogDensityScale;
    sampleAmbience(hourOfDay, this.goal);
    this.settleTowardsGoal(this.hasSettled ? easeFactor(AMBIENCE_RATE, deltaSeconds) : 1);
    this.hasSettled = true;

    const { ambience } = this;
    this.key.color.copy(ambience.keyColour);
    this.key.intensity = ambience.keyIntensity;
    this.sky.color.copy(ambience.skyColour);
    this.sky.groundColor.copy(ambience.groundColour);
    this.sky.intensity = ambience.ambientIntensity;
    this.aimKeyLight(hourOfDay, focus, tilesAcross);

    const { uniforms } = atmosphere;
    uniforms.atmosphereFogColour.value.copy(ambience.fogColour);
    uniforms.atmosphereHazeDensity.value = ambience.hazeDensity * Math.sqrt(24 / Math.max(tilesAcross, 12)) * this.fogScale;
    uniforms.atmosphereMistDensity.value = ambience.mistDensity * this.fogScale;
    uniforms.atmosphereFogScale.value = this.fogScale;
    const fogLuminance = Math.max(ambience.fogColour.r, ambience.fogColour.g, ambience.fogColour.b);
    const ritualBrightness = Math.max(RITUAL_SELF_GLOW, fogLuminance * 1.9);
    uniforms.atmosphereRitualColour.value.copy(this.ritualColour).multiplyScalar(ritualBrightness);
  }

  dispose(): void {
    this.key.dispose();
    this.sky.dispose();
  }

  private settleTowardsGoal(amount: number): void {
    const { ambience, goal } = this;
    for (const name of ['fogColour', 'keyColour', 'skyColour', 'groundColour'] as const) ambience[name].lerp(goal[name], amount);
    for (const name of ['hazeDensity', 'mistDensity', 'keyIntensity', 'ambientIntensity', 'lampStrength'] as const) {
      ambience[name] = THREE.MathUtils.lerp(ambience[name], goal[name], amount);
    }
  }

  private aimKeyLight(hourOfDay: number, focus: THREE.Vector3, tilesAcross: number): void {
    keyLightDirection(hourOfDay, this.direction);
    if (this.shadowMapSize === 0) {
      this.key.target.position.copy(focus);
      this.key.position.copy(focus).addScaledVector(this.direction, LIGHT_DISTANCE);
      return;
    }
    const reach = THREE.MathUtils.clamp(Math.ceil(tilesAcross * 0.82), MINIMUM_SHADOW_REACH, MAXIMUM_SHADOW_REACH);
    const shadowCamera = this.key.shadow.camera;
    if (shadowCamera.right !== reach) {
      shadowCamera.left = shadowCamera.bottom = -reach;
      shadowCamera.right = shadowCamera.top = reach;
      shadowCamera.updateProjectionMatrix();
    }
    // Snap the target to the shadow map's own texel grid, seen from the light.
    const texelSize = (reach * 2) / this.shadowMapSize;
    const sideways = new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP, this.direction).normalize();
    const upwards = new THREE.Vector3().crossVectors(this.direction, sideways);
    const snappedTarget = focus.clone();
    for (const axis of [sideways, upwards]) {
      const offset = focus.dot(axis);
      snappedTarget.addScaledVector(axis, Math.round(offset / texelSize) * texelSize - offset);
    }
    this.key.target.position.copy(snappedTarget);
    this.key.position.copy(snappedTarget).addScaledVector(this.direction, LIGHT_DISTANCE);
  }
}
