/**
 * The director of omens. It watches where the player is and what he is doing, and at
 * chosen moments lets something be seen or heard. It changes nothing in the game but its
 * own memory (see memory.ts); an omen is only ever an event for the senses.
 */
import { distance } from '../../core/grid';
import type { SimContext, SimSystem } from '../context';
import { FLAGS, flagSet } from '../story/flags';
import { directAfterwards, watchForNewPlaces } from './afterwards';
import { isMomentFree, watchForInterruptions } from './composure';
import { shareOfWay } from './journey';
import { note, recall } from './memory';
import { AT_HOUSE_TILES, SECONDS_BETWEEN_LOOKS } from './tuning';
import { directHouse, directWalk } from './walk';

/** Foreshadowing. Register it after gameplay and the story, so that it sees what they have done this frame. */
export const omenSystem: SimSystem = {
  attach(context) {
    watchForInterruptions(context);
    watchForNewPlaces(context);
    countSteps(context);
  },
  update(context, seconds) {
    const { state } = context;
    if (state.combat || state.ending) return;
    note(state, 'seconds', recall(state, 'seconds') + seconds);
    if (isTimeToLook(context) && isMomentFree(context)) direct(context);
    if (state.player.path.length === 0) note(state, 'tilesThisWalk', 0);
  },
};

function countSteps({ events, island, state }: SimContext): void {
  events.on('playerArrived', () => {
    if (state.combat) return;
    note(state, 'tilesWalked', recall(state, 'tilesWalked') + 1);
    note(state, 'tilesThisWalk', recall(state, 'tilesThisWalk') + 1);
    if (!state.base.established) note(state, 'furthestShare', Math.max(recall(state, 'furthestShare'), shareOfWay(island, state.player.tile)));
  });
}

/** Every so often; and always at the moment the player comes to a halt, which is when he listens. */
function isTimeToLook({ state }: SimContext): boolean {
  const hasJustStopped = state.player.path.length === 0 && recall(state, 'tilesThisWalk') > 0;
  if (!hasJustStopped && recall(state, 'seconds') < recall(state, 'lookAt')) return false;
  note(state, 'lookAt', recall(state, 'seconds') + SECONDS_BETWEEN_LOOKS);
  return true;
}

export type Phase = 'walk' | 'house' | 'afterwards';

/** Which part of the game the omens belong to now. Someone who leaves the house before the first fight has gone on to the rest of it. */
export function phaseOf({ island, state }: SimContext): Phase {
  if (!state.base.established) return 'walk';
  const isAtHouse = distance(state.player.tile, island.buildings[island.familyHomeBuildingId]!.door) <= AT_HOUSE_TILES;
  return isAtHouse && !flagSet(state, FLAGS.firstFightOver) ? 'house' : 'afterwards';
}

const DIRECTIONS: Readonly<Record<Phase, (context: SimContext) => void>> = {
  walk: directWalk, house: directHouse, afterwards: directAfterwards,
};

function direct(context: SimContext): void {
  DIRECTIONS[phaseOf(context)](context);
}
