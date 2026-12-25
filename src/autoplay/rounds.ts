/**
 * Going about several things in one round. The journal lists every step of a chapter that could be done now,
 * each with the place it is done at; he takes whichever is nearest to where he stands, finishes it, and looks again.
 */
import { currentObjective } from '../sim/story';
import { openSteps, questTrack } from '../sim/story/quests/engine';
import type { QuestObjective, QuestState } from '../sim/types';
import type { AutoPlayer } from './hands';

/** Something the journal asks, and where. */
export interface OpenStep {
  /** The step's name in the books; null for favours, whose steps have none. */
  id: string | null;
  step: QuestObjective;
  /** Null where the journal does not say: a thing to be got from anywhere. */
  siteId: number | null;
}

/** What he will try, in order: whatever he has begun, and then the nearest first. */
export function stepsInOrder(player: AutoPlayer, quest: QuestState): OpenStep[] {
  const begun = player.stepsBegun.get(quest.id);
  const cost = (open: OpenStep): number => (isWaitingForSomething(player, open) ? Infinity : open.id === begun ? -1 : walkTo(player, open));
  return openStepsOf(player, quest).map((open) => ({ open, cost: cost(open) }))
    .sort((a, b) => (a.cost === b.cost ? 0 : a.cost - b.cost)).map(({ open }) => open);
}

/** The name of the step he is on, or would begin next. */
export function stepInHandOf(player: AutoPlayer, quest: QuestState): string | null {
  return stepsInOrder(player, quest)[0]?.id ?? null;
}

function openStepsOf({ ctx }: AutoPlayer, quest: QuestState): OpenStep[] {
  const track = questTrack(ctx, quest);
  const open = openSteps(ctx, quest).map(({ id, step }) => ({ id, step, siteId: track.find((entry) => entry.id === id)?.siteId ?? null }));
  const current = currentObjective(quest);
  return open.length > 0 || !current ? open : [{ id: null, step: current, siteId: quest.markerSiteId }];
}

/** A curio that wants another hour, or something he has not got, is left until there is nothing else to do. */
function isWaitingForSomething(player: AutoPlayer, { step }: OpenStep): boolean {
  return step.kind === 'use_device' && step.targetId !== undefined && player.curiosPutOff.has(step.targetId);
}

/** Things that may be anywhere are looked for last: the rest of the round may well turn them up. */
function walkTo(player: AutoPlayer, { siteId }: OpenStep): number {
  const site = siteId === null ? undefined : player.island.sites[siteId];
  return site ? player.distanceTo(site.centre) : Number.MAX_SAFE_INTEGER;
}
