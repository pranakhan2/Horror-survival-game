/** Every telling of every chapter, with every strand that could be woven into it; one of each is dealt per game. */
import { CHAPEL_VARIANTS } from './chapel';
import { LIGHT_VARIANTS } from './light';
import { MARSH_VARIANTS } from './marsh';
import { RADIO_VARIANTS } from './radio';
import { isNameOf, withStrands } from './strands';
import type { Effect } from '../sceneTypes';
import type { ChapterVariant } from './variantTypes';
import { WRECK_VARIANTS } from './wreck';

/** What a wrong try takes out of the player at every puzzle alike, besides his time. The difficulty has its say in it, as in any loss of sanity. */
const PRICE_OF_A_WRONG_TRY: readonly Effect[] = [{ does: 'sanity', by: -3 }];

/** The tellings as they are written, before anything is woven into them. */
export const PLAIN_TELLINGS: readonly ChapterVariant[] = [...LIGHT_VARIANTS, ...CHAPEL_VARIANTS, ...WRECK_VARIANTS, ...MARSH_VARIANTS, ...RADIO_VARIANTS];
export const VARIANTS: readonly ChapterVariant[] = PLAIN_TELLINGS.flatMap(withStrands).map(withThePriceOfMistakes);

function withThePriceOfMistakes(variant: ChapterVariant): ChapterVariant {
  return {
    ...variant,
    steps: variant.steps.map((step) => (step.do === 'examine' && step.puzzle ? { ...step, puzzle: { ...step.puzzle, penalty: PRICE_OF_A_WRONG_TRY } } : step)),
  };
}

/** A telling by its whole name, or the first of those that go by the short one. */
export function variantById(id: string): ChapterVariant {
  const variant = VARIANTS.find((candidate) => isNameOf(id, candidate));
  if (!variant) throw new Error(`No telling called ${id}`);
  return variant;
}
