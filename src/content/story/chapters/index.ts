/** Every telling of every chapter; one of each is dealt per game. */
import { CHAPEL_VARIANTS } from './chapel';
import { LIGHT_VARIANTS } from './light';
import { MARSH_VARIANTS } from './marsh';
import { RADIO_VARIANTS } from './radio';
import type { ChapterVariant } from './variantTypes';
import { WRECK_VARIANTS } from './wreck';

export const VARIANTS: readonly ChapterVariant[] = [...LIGHT_VARIANTS, ...CHAPEL_VARIANTS, ...WRECK_VARIANTS, ...MARSH_VARIANTS, ...RADIO_VARIANTS];

export function variantById(id: string): ChapterVariant {
  const variant = VARIANTS.find((candidate) => candidate.id === id);
  if (!variant) throw new Error(`No telling called ${id}`);
  return variant;
}
