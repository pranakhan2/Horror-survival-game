/** Reads how far each chapter has got. Kept apart so that doors, guardians and barriers can all ask. */
import type { SimContext } from '../../context';
import type { QuestState } from '../../types';
import { currentStepId, findQuest, questTrack } from '../quests/engine';
import { type GroundId, chapterLayouts } from './layout';

/** The quest that carries a chapter; the mast's keeps the name it had before it was one. */
export const chapterTemplate = (id: GroundId): string => (id === 'radio' ? 'main:radio' : `chapter:${id}`);

export function chapterQuest(ctx: SimContext, id: GroundId): QuestState | undefined {
  return findQuest(ctx, chapterTemplate(id));
}

/** Whether a chapter is past a step, or has none of that name to get past. */
export function isPastStep(ctx: SimContext, id: GroundId, stepId: string): boolean {
  const quest = chapterQuest(ctx, id);
  if (!quest) return false;
  if (quest.status !== 'active') return true;
  const steps = questTrack(ctx, quest).map((step) => step.id);
  const current = currentStepId(ctx, quest);
  return steps.lastIndexOf(stepId) < steps.indexOf(current ?? '');
}

/** Whether some chapter has given up its piece, but what comes of that is still to be lived through. */
export function isAftermathUnderWay(ctx: SimContext): boolean {
  return chapterLayouts(ctx.island).some(({ id, piece }) => chapterQuest(ctx, id)?.status === 'active' && ctx.state.interactables[piece.id]?.opened === true);
}
