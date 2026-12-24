/** The Elder Sign and the rune family as line drawings. The strokes match src/render/models/signs.ts, whose signs stand on the island. */

type Stroke = readonly [x1: number, y1: number, x2: number, y2: number];

/** Strokes in a box from (-0.5, 0) to (0.5, 1), y upwards. */
const ELDER_SIGN: readonly Stroke[] = [
  [0.04, 0, -0.03, 1], [0.02, 0.24, 0.36, 0.5], [0, 0.42, -0.38, 0.64], [-0.01, 0.55, 0.32, 0.8], [-0.02, 0.7, -0.3, 0.92], [-0.03, 0.82, 0.17, 1],
];
const RUNES: readonly (readonly Stroke[])[] = [
  [[0, 0, 0, 0.55], [0, 0.55, -0.35, 1], [0, 0.55, 0.35, 1], [0, 0.3, 0.28, 0.5]],
  [[-0.25, 0, -0.1, 1], [0.15, 0, 0.3, 1], [-0.22, 0.25, 0.2, 0.35], [-0.15, 0.62, 0.25, 0.72]],
  [[-0.35, 0, -0.35, 0.85], [0.35, 0, 0.35, 0.85], [-0.5, 0.85, 0.5, 1], [0, 0.9, 0, 0.4], [0, 0.4, 0.16, 0.24]],
  [[-0.45, 0.2, -0.15, 0.75], [-0.15, 0.75, 0.1, 0.25], [0.1, 0.25, 0.42, 0.9], [-0.3, 1, 0.05, 0.92]],
  [[0, 0, 0, 0.4], [0, 0.4, -0.36, 0.7], [-0.36, 0.7, 0, 1], [0, 1, 0.36, 0.7], [0.36, 0.7, 0, 0.4], [-0.06, 0.7, 0.08, 0.7]],
];

/** Path data for the Elder Sign, standing on (x, y). */
export function elderSignPath(x: number, y: number, height: number): string {
  return strokesPath(ELDER_SIGN, x, y, height);
}

/** Path data for a row of runes, repeating the five signs. */
export function runeRowPath(count: number, spacing: number, height: number): string {
  return Array.from({ length: count }, (_, index) => strokesPath(RUNES[index % RUNES.length]!, (index + 0.5) * spacing, height + 1, height)).join('');
}

function strokesPath(strokes: readonly Stroke[], x: number, y: number, height: number): string {
  const place = (across: number, up: number): string => `${(x + across * height).toFixed(1)} ${(y - up * height).toFixed(1)}`;
  return strokes.map(([x1, y1, x2, y2]) => `M${place(x1, y1)}L${place(x2, y2)}`).join('');
}
