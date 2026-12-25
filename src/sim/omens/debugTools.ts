/** Firing omens by hand, and seeing where the arc has got to. */
import type { SimContext } from '../context';
import type { OmenKind } from '../events';
import { ActionResult, SUCCESS, refuse } from '../gameplay/actionResult';
import { markDebugUsed } from '../gameplay/debugOptions';
import { stopPlayer } from '../gameplay/playerMovement';
import { isMomentFree } from './composure';
import { kindsSoFar, note, recall, secondsSinceOmen, tilesSinceOmen } from './memory';
import { Phase, phaseOf } from './omenSystem';
import { perform } from './perform';
import { FEWEST_TILES_IN_STEP } from './staging/closeBehind';
import { MOST_OMENS_BEFORE_FIRST_FIGHT, MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT } from './tuning';
import { isInSilence, walkMood } from './walk';

/** Kinds that startle when the director uses them, so that a trigger sounds as it would in play. */
const SHARP_KINDS: readonly OmenKind[] = ['crossing', 'door_slams', 'watcher_at_window'];

/** Makes an omen of one kind happen now, whatever the pacing says. It counts against no budget, but the quiet after it is kept. */
export function debugTriggerOmen(context: SimContext, kind: OmenKind): ActionResult {
  const { state } = context;
  if (state.combat) return refuse('Omens wait until a fight is over.');
  if (kind === 'footsteps_behind') {
    stopPlayer(context);
    if (state.player.path.length > 0) return triggerAtEndOfStep(context);
    pretendToHaveWalked(context);
  }
  const omen = perform(context, kind, SHARP_KINDS.includes(kind) ? 'sharp' : 'faint');
  if (!omen) return refuse('Nothing here suits that omen. Try it somewhere else, or facing another way.');
  markDebugUsed(state);
  return SUCCESS;
}

/** Footsteps are heard on halting, so they wait for a player in mid-step to put his foot down. */
function triggerAtEndOfStep(context: SimContext): ActionResult {
  const { events, state } = context;
  const stopWaiting = events.on('playerArrived', () => {
    if (state.player.path.length > 0) return;
    stopWaiting();
    if (state.combat) return;
    pretendToHaveWalked(context);
    perform(context, 'footsteps_behind', 'faint');
  });
  markDebugUsed(state);
  return SUCCESS;
}

/** There must have been a walk for the footsteps to have been in time with. */
function pretendToHaveWalked(context: SimContext): void {
  note(context.state, 'tilesThisWalk', FEWEST_TILES_IN_STEP);
}

export interface DebugOmenStatus {
  phase: Phase;
  /** Share of the way to the house, 0..1, and whether the last silence has begun. */
  walked: number;
  isInSilence: boolean;
  dread: number;
  /** Omens before the first fight against the most allowed, and the sharp ones among them. */
  opening: { count: number; most: number; sharp: number; mostSharp: number };
  /** Null before the first. */
  secondsSinceLast: number | null;
  tilesSinceLast: number | null;
  /** Whether the director would act now if something were due. */
  isMomentFree: boolean;
  recentKinds: readonly OmenKind[];
}

export function debugOmenStatus(context: SimContext): DebugOmenStatus {
  const { state } = context;
  const secondsSinceLast = secondsSinceOmen(state);
  const tilesSinceLast = tilesSinceOmen(state);
  return {
    phase: phaseOf(context), walked: recall(state, 'furthestShare'), isInSilence: isInSilence(context), dread: walkMood(context).dread,
    opening: {
      count: recall(state, 'openingCount'), most: MOST_OMENS_BEFORE_FIRST_FIGHT,
      sharp: recall(state, 'openingSharpCount'), mostSharp: MOST_SHARP_OMENS_BEFORE_FIRST_FIGHT,
    },
    secondsSinceLast: Number.isFinite(secondsSinceLast) ? secondsSinceLast : null,
    tilesSinceLast: Number.isFinite(tilesSinceLast) ? tilesSinceLast : null,
    isMomentFree: isMomentFree(context),
    recentKinds: kindsSoFar(state),
  };
}
