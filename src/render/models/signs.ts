/**
 * Drawn signs: the Elder Sign and the five rune-stone glyphs.
 *
 * The Elder Sign is Lovecraft's own sketch: one short stem with five smaller
 * strokes branching from it, like a leafless twig. The glyphs belong to the same
 * hand: angular, stem-like, each with a clearly different silhouette.
 */
import type { Sculptor, Vec2 } from './geometry';
import type { SurfaceKind } from './materials';

type Stroke = readonly [from: Vec2, to: Vec2];

/** Strokes in a box from (-0.5, 0) to (0.5, 1). */
export const ELDER_SIGN: readonly Stroke[] = [
  [[0.04, 0], [-0.03, 1]],
  [[0.02, 0.24], [0.36, 0.5]],
  [[0.0, 0.42], [-0.38, 0.64]],
  [[-0.01, 0.55], [0.32, 0.8]],
  [[-0.02, 0.7], [-0.3, 0.92]],
  [[-0.03, 0.82], [0.17, 1.0]],
];

export const RUNE_GLYPHS: readonly (readonly Stroke[])[] = [
  // 0: a fork, open to the sky
  [[[0, 0], [0, 0.55]], [[0, 0.55], [-0.35, 1]], [[0, 0.55], [0.35, 1]], [[0, 0.3], [0.28, 0.5]]],
  // 1: a leaning ladder
  [[[-0.25, 0], [-0.1, 1]], [[0.15, 0], [0.3, 1]], [[-0.22, 0.25], [0.2, 0.35]], [[-0.15, 0.62], [0.25, 0.72]]],
  // 2: a gate with something hanging in it
  [[[-0.35, 0], [-0.35, 0.85]], [[0.35, 0], [0.35, 0.85]], [[-0.5, 0.85], [0.5, 1]], [[0, 0.9], [0, 0.4]], [[0, 0.4], [0.16, 0.24]]],
  // 3: a wave, broken twice
  [[[-0.45, 0.2], [-0.15, 0.75]], [[-0.15, 0.75], [0.1, 0.25]], [[0.1, 0.25], [0.42, 0.9]], [[-0.3, 1], [0.05, 0.92]]],
  // 4: an unblinking eye on a stem
  [[[0, 0], [0, 0.4]], [[0, 0.4], [-0.36, 0.7]], [[-0.36, 0.7], [0, 1]], [[0, 1], [0.36, 0.7]], [[0.36, 0.7], [0, 0.4]], [[-0.06, 0.7], [0.08, 0.7]]],
];

export interface SignStyle {
  height: number;
  strokeWidth: number;
  /** How far the strokes stand out from the surface they are drawn on. */
  relief: number;
  colour: number;
  surface?: SurfaceKind;
}

/** Draws strokes in the local x-y plane, facing +Z, standing on the local origin. */
export function sculptSign(sculptor: Sculptor, strokes: readonly Stroke[], style: SignStyle): void {
  for (const [from, to] of strokes) {
    const deltaX = (to[0] - from[0]) * style.height;
    const deltaY = (to[1] - from[1]) * style.height;
    const length = Math.hypot(deltaX, deltaY) + style.strokeWidth * 0.6;
    sculptor.box([style.strokeWidth, length, style.relief], style.colour, {
      at: [from[0] * style.height, from[1] * style.height, 0],
      turn: [0, 0, -Math.atan2(deltaX, deltaY)],
      taper: [0.75, 1],
      surface: style.surface,
      mottle: 0.04,
    });
  }
}
