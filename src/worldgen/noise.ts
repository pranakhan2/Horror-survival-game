/**
 * Smooth, seeded two-dimensional noise used to sculpt terrain and scatter vegetation.
 */
import type { Rng } from '../core/rng';

const LATTICE_SIZE = 256;
const LATTICE_MASK = LATTICE_SIZE - 1;

/** Gradient noise peaks near 0.7; this stretches it to fill roughly -1..1. */
const NOISE_GAIN = 1.45;

/** One independent field of gradient noise. Values fall in about -1..1 and average zero. */
export class NoiseField {
  private readonly permutation: Uint8Array;
  private readonly gradientX = new Float32Array(LATTICE_SIZE);
  private readonly gradientY = new Float32Array(LATTICE_SIZE);

  constructor(rng: Rng) {
    this.permutation = Uint8Array.from(rng.shuffled(Array.from({ length: LATTICE_SIZE }, (_, index) => index)));
    for (let i = 0; i < LATTICE_SIZE; i++) {
      const angle = rng.range(0, Math.PI * 2);
      this.gradientX[i] = Math.cos(angle);
      this.gradientY[i] = Math.sin(angle);
    }
  }

  /** Samples a single smooth octave. Features are about one unit across. */
  sample(x: number, y: number): number {
    const cellX = Math.floor(x);
    const cellY = Math.floor(y);
    const offsetX = x - cellX;
    const offsetY = y - cellY;
    const blendX = fade(offsetX);
    const blendY = fade(offsetY);

    const north = mix(
      this.cornerInfluence(cellX, cellY, offsetX, offsetY),
      this.cornerInfluence(cellX + 1, cellY, offsetX - 1, offsetY),
      blendX,
    );
    const south = mix(
      this.cornerInfluence(cellX, cellY + 1, offsetX, offsetY - 1),
      this.cornerInfluence(cellX + 1, cellY + 1, offsetX - 1, offsetY - 1),
      blendX,
    );
    return mix(north, south, blendY) * NOISE_GAIN;
  }

  /** Several octaves layered together: large shapes with finer detail on top. */
  layered(x: number, y: number, octaves: number): number {
    let total = 0;
    let amplitude = 1;
    let amplitudeSum = 0;
    let frequency = 1;
    for (let octave = 0; octave < octaves; octave++) {
      total += this.sample(x * frequency + octave * 17.3, y * frequency - octave * 9.1) * amplitude;
      amplitudeSum += amplitude;
      amplitude *= 0.5;
      frequency *= 2;
    }
    return total / amplitudeSum;
  }

  private cornerInfluence(cellX: number, cellY: number, offsetX: number, offsetY: number): number {
    const row = this.permutation[cellY & LATTICE_MASK]!;
    const gradient = this.permutation[(cellX + row) & LATTICE_MASK]!;
    return this.gradientX[gradient]! * offsetX + this.gradientY[gradient]! * offsetY;
  }
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/** Linear blend from `from` (t = 0) to `to` (t = 1). */
export function mix(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Eases from 0 at `start` to 1 at `end`, flat at both ends. */
export function smoothstep(start: number, end: number, value: number): number {
  const t = clamp((value - start) / (end - start), 0, 1);
  return t * t * (3 - 2 * t);
}

/** A bell curve: 1 at zero, falling away over about `width`. */
export function bell(offset: number, width: number): number {
  return Math.exp(-(offset * offset) / (2 * width * width));
}
