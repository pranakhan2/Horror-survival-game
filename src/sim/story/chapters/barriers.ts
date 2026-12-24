/** Pieces of the seal that no key or crowbar can reach until the chapter has been followed. */
import { PIECE_BARRED } from '../../../content/text/chapterText';
import type { SimContext } from '../../context';
import { currentStepId, findQuest, questTrack } from '../quests/engine';
import { chapterLayouts } from './layout';
import { nextShrine } from './steps';

/**
 * Why the piece in this container cannot be reached yet, in words for the player, or null
 * when nothing stands in the way. Gameplay should ask before it opens any container.
 */
export function pieceBarredReason(ctx: SimContext, interactableId: number): string | null {
  const layout = chapterLayouts(ctx.island).find(({ piece }) => piece.id === interactableId);
  if (!layout || ctx.state.interactables[interactableId]?.opened) return null;
  if (layout.id === 'marsh' && nextShrine(ctx)) return PIECE_BARRED.marsh!;
  if (layout.id === 'wreck' && layout.place.id === layout.pieceSite.id && !hasBoarded(ctx)) return PIECE_BARRED.wreck!;
  return null;
}

function hasBoarded(ctx: SimContext): boolean {
  const quest = findQuest(ctx, 'chapter:wreck');
  if (!quest) return false;
  if (quest.status !== 'active') return true;
  const steps = questTrack(ctx, quest).map((step) => step.id);
  return steps.indexOf(currentStepId(ctx, quest) ?? '') > steps.indexOf('board');
}
