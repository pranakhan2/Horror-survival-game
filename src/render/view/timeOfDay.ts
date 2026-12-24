/**
 * How the island is lit at each hour: a handful of hand-tuned keyframes, blended
 * smoothly. Days are short, grey and overcast, dusk is long and bruised, nights
 * are almost black apart from a thin moon.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import { lerp, smoothstep } from './maths';

/** The mood of the light at one moment. Colours are in linear space. */
export interface Ambience {
  fogColour: THREE.Color;
  /** Distance haze; larger hides the distance sooner. */
  hazeDensity: number;
  /** Thickness of the ground mist. */
  mistDensity: number;
  keyColour: THREE.Color;
  keyIntensity: number;
  skyColour: THREE.Color;
  groundColour: THREE.Color;
  ambientIntensity: number;
  /** 0 in daylight .. 1 when lamps should burn at full strength. */
  lampStrength: number;
}

interface Keyframe {
  hour: number;
  fog: number;
  /** Multiplies the fog colour; the fog is what lights most of the frame. */
  fogBrightness: number;
  hazeDensity: number;
  mistDensity: number;
  key: number;
  keyIntensity: number;
  sky: number;
  ground: number;
  ambientIntensity: number;
  lampStrength: number;
}

const NIGHT: Omit<Keyframe, 'hour'> = {
  fog: PALETTE.fogNight, fogBrightness: 2.1, hazeDensity: 0.048, mistDensity: 0.32,
  key: PALETTE.moonlight, keyIntensity: 0.8,
  sky: 0x51688a, ground: 0x18211f, ambientIntensity: 0.6, lampStrength: 1,
};
const DAY: Omit<Keyframe, 'hour'> = {
  fog: PALETTE.fogDay, fogBrightness: 1.02, hazeDensity: 0.036, mistDensity: 0.2,
  key: PALETTE.daylight, keyIntensity: 3.1,
  sky: 0xb4c6cc, ground: 0x4f5a50, ambientIntensity: 2.3, lampStrength: 0.12,
};
const DUSK: Omit<Keyframe, 'hour'> = {
  fog: PALETTE.fogDusk, fogBrightness: 0.88, hazeDensity: 0.042, mistDensity: 0.26,
  key: 0xe09a86, keyIntensity: 1.9,
  sky: 0x8a86b4, ground: 0x3d3a48, ambientIntensity: 1.5, lampStrength: 0.7,
};
/** The moment when the sun has gone and the moon has not yet taken over: no key light at all. */
const TWILIGHT: Omit<Keyframe, 'hour'> = {
  fog: 0x3b3d56, fogBrightness: 0.72, hazeDensity: 0.047, mistDensity: 0.3,
  key: PALETTE.moonlight, keyIntensity: 0,
  sky: 0x5f6c90, ground: 0x23282c, ambientIntensity: 0.85, lampStrength: 1,
};

const SUNRISE_HOUR = 5.5;
const SUNSET_HOUR = 20;

const KEYFRAMES: readonly Keyframe[] = [
  { hour: 0, ...NIGHT },
  { hour: 4.5, ...NIGHT },
  { hour: SUNRISE_HOUR, ...TWILIGHT },
  { hour: 7, ...DUSK, fog: 0x77808a, key: 0xcfc0b0, lampStrength: 0.4 },
  { hour: 9, ...DAY },
  { hour: 15.5, ...DAY },
  { hour: 18.3, ...DUSK },
  { hour: SUNSET_HOUR, ...TWILIGHT },
  { hour: 21.5, ...NIGHT },
  { hour: 24, ...NIGHT },
];

/** Steepness of the key light: tangent of its height above the horizon. */
const SUN_STEEPNESS = 1.25;
const MOON_STEEPNESS = 1.5;

const fromColour = new THREE.Color();
const toColour = new THREE.Color();

function blendHex(target: THREE.Color, from: number, to: number, amount: number): THREE.Color {
  return target.copy(fromColour.setHex(from)).lerp(toColour.setHex(to), amount);
}

export function createAmbience(): Ambience {
  return {
    fogColour: new THREE.Color(), hazeDensity: 0, mistDensity: 0,
    keyColour: new THREE.Color(), keyIntensity: 0,
    skyColour: new THREE.Color(), groundColour: new THREE.Color(), ambientIntensity: 0, lampStrength: 0,
  };
}

/** Fills `target` with the ambience for a fractional hour, 0..24. */
export function sampleAmbience(hourOfDay: number, target: Ambience): Ambience {
  const hour = ((hourOfDay % 24) + 24) % 24;
  const nextIndex = Math.max(1, KEYFRAMES.findIndex((keyframe) => keyframe.hour > hour));
  const from = KEYFRAMES[nextIndex - 1]!;
  const to = KEYFRAMES[nextIndex]!;
  const amount = smoothstep(from.hour, to.hour, hour);

  blendHex(target.fogColour, from.fog, to.fog, amount)
    .multiplyScalar(lerp(from.fogBrightness, to.fogBrightness, amount));
  blendHex(target.keyColour, from.key, to.key, amount);
  blendHex(target.skyColour, from.sky, to.sky, amount);
  blendHex(target.groundColour, from.ground, to.ground, amount);
  target.hazeDensity = lerp(from.hazeDensity, to.hazeDensity, amount);
  target.mistDensity = lerp(from.mistDensity, to.mistDensity, amount);
  target.keyIntensity = lerp(from.keyIntensity, to.keyIntensity, amount);
  target.ambientIntensity = lerp(from.ambientIntensity, to.ambientIntensity, amount);
  target.lampStrength = lerp(from.lampStrength, to.lampStrength, amount);
  return target;
}

/** Unit vector towards the sun (or moon). It swings slowly across the southern sky. */
export function keyLightDirection(hourOfDay: number, target: THREE.Vector3): THREE.Vector3 {
  const isDaytime = hourOfDay >= SUNRISE_HOUR && hourOfDay < SUNSET_HOUR;
  if (isDaytime) {
    const progress = (hourOfDay - SUNRISE_HOUR) / (SUNSET_HOUR - SUNRISE_HOUR);
    const azimuth = lerp(0.35, -0.75, progress) * Math.PI * 0.5 + Math.PI * 0.12;
    return target.set(Math.sin(azimuth), SUN_STEEPNESS, Math.cos(azimuth) * 0.55).normalize();
  }
  return target.set(-0.8, MOON_STEEPNESS, -0.35).normalize();
}
