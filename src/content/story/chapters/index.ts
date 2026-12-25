/** Every telling of every chapter, with every strand that could be woven into it; one of each is dealt per game. */
import { CHAPEL_VARIANTS } from './chapel';
import { LIGHT_VARIANTS } from './light';
import { MARSH_VARIANTS } from './marsh';
import { RADIO_VARIANTS } from './radio';
import { isNameOf, withStrands } from './strands';
import type { ChapterVariant } from './variantTypes';
import { WRECK_VARIANTS } from './wreck';

/** The tellings as they are written, before anything is woven into them. */
export const PLAIN_TELLINGS: readonly ChapterVariant[] = [...LIGHT_VARIANTS, ...CHAPEL_VARIANTS, ...WRECK_VARIANTS, ...MARSH_VARIANTS, ...RADIO_VARIANTS];
export const VARIANTS: readonly ChapterVariant[] = PLAIN_TELLINGS.flatMap(withStrands);

/** A telling by its whole name, or the first of those that go by the short one. */
export function variantById(id: string): ChapterVariant {
  const variant = VARIANTS.find((candidate) => isNameOf(id, candidate));
  if (!variant) throw new Error(`No telling called ${id}`);
  return variant;
}
