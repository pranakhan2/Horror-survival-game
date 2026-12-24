/**
 * The five signs cut on the ring stones, as the islanders name them. The order in
 * which they are touched is the order in which the pieces of the seal fit together.
 */
export const GLYPH_NAMES = ['the Reed', 'the Eye', 'the Wave', 'the Key', 'the Branch'] as const;

/** Name of a glyph number, safe for any number of stones. */
export function glyphName(glyph: number): string {
  return GLYPH_NAMES[glyph] ?? `the mark of ${glyph + 1} strokes`;
}
