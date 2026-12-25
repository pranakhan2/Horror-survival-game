/** The shape of a strand: a further story that can be woven through any telling of its chapter. */
import type { ChapterId } from '../../text/chapterText';
import type { VariantStep } from './variantTypes';

/** A strand's own two papers. The first lies elsewhere on the island; the second is come by along the way. Woven in, they are numbered after the telling's own. */
export const FIRST_PAPER = 0;
export const SECOND_PAPER = 1;

export interface Strand {
  id: string;
  chapter: ChapterId;
  title: string;
  /** Finding out about it, elsewhere on the island. */
  approach: readonly VariantStep[];
  /** Done before what guards the place is met. */
  place: readonly VariantStep[];
  /** Done when the piece is in hand. */
  after: readonly VariantStep[];
  papers: readonly [{ title: string; text: string }, { title: string; text: string }];
}
