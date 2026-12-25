/** Pieces of the seal that no key or crowbar can reach until the chapter has been followed. */
import { PIECE_NOT_YET } from '../../../content/text/chapterText';
import type { SimContext } from '../../context';
import { chapterLayouts } from './layout';
import { isPastStep } from './progress';
import { nextShrine } from './steps';
import { tellingOf } from './telling';

/**
 * Why the piece in this container cannot be reached yet, in words for the player, or null
 * when nothing stands in the way. Gameplay should ask before it opens any container.
 */
export function pieceBarredReason(ctx: SimContext, interactableId: number): string | null {
  const layout = chapterLayouts(ctx.island).find(({ piece }) => piece.id === interactableId);
  if (!layout || ctx.state.interactables[interactableId]?.opened) return null;
  const { barred } = tellingOf(ctx, layout.id);
  const isReached = !barred || (barred.until === 'shrines' ? !nextShrine(ctx) : isPastStep(ctx, layout.id, barred.until));
  if (!isReached) return barred.text;
  return isPastStep(ctx, layout.id, 'guardian') ? null : PIECE_NOT_YET;
}
