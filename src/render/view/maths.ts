/** Small numeric helpers shared by the world view: interpolation, easing and lattice noise. */
import { mixSeeds } from '../../core/rng';

export function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Hermite ramp from 0 at `edge0` to 1 at `edge1`, matching GLSL's `smoothstep`. */
export function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = clamp((value - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent blend factor: how far to move towards a goal at `ratePerSecond`. */
export function easeFactor(ratePerSecond: number, deltaSeconds: number): number {
  return 1 - Math.exp(-ratePerSecond * deltaSeconds);
}

/** Wraps an angle into (-PI, PI], for turning the short way round. */
export function wrapAngle(angle: number): number {
  return Math.atan2(Math.sin(angle), Math.cos(angle));
}

/** Repeatable pseudo-random value in [0, 1) for an integer lattice point. */
export function latticeHash(x: number, y: number, seed: number): number {
  return mixSeeds(x | 0, y | 0, seed) / 4294967296;
}

/** Smooth value noise in [0, 1]. When `period` is given, the pattern repeats every `period` lattice cells. */
export function valueNoise(x: number, y: number, seed: number, period = 0): number {
  const wrap = (cell: number): number => (period > 0 ? ((cell % period) + period) % period : cell);
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = smoothstep(0, 1, x - x0);
  const ty = smoothstep(0, 1, y - y0);
  const top = lerp(latticeHash(wrap(x0), wrap(y0), seed), latticeHash(wrap(x0 + 1), wrap(y0), seed), tx);
  const bottom = lerp(latticeHash(wrap(x0), wrap(y0 + 1), seed), latticeHash(wrap(x0 + 1), wrap(y0 + 1), seed), tx);
  return lerp(top, bottom, ty);
}

/** Several octaves of value noise, normalised to [0, 1]. */
export function fractalNoise(x: number, y: number, seed: number, octaves: number, period = 0): number {
  let total = 0;
  let amplitude = 1;
  let amplitudeSum = 0;
  let frequency = 1;
  for (let octave = 0; octave < octaves; octave++) {
    total += amplitude * valueNoise(x * frequency, y * frequency, seed + octave, period * frequency);
    amplitudeSum += amplitude;
    amplitude *= 0.5;
    frequency *= 2;
  }
  return total / amplitudeSum;
}
