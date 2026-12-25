/** The shape of a strand: a further story that can be woven through any telling of its chapter. */
import type { ChapterId } from '../../text/chapterText';
import type { VariantStep } from './variantTypes';

/** Papers of a strand's lie elsewhere on the island. These are their places among the chapter's, after the telling's own seven. */
export const FIRST_PAPER = 7;
export const SECOND_PAPER = 8;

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
