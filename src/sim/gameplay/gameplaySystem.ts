/**
 * Gameplay's per-frame update: time, light, walking, sanity and monsters, in that
 * order. All of it pauses during a fight, which is driven by player intents and
 * `stepCombat` instead.
 */
import type { SimContext, SimSystem } from '../context';
import { advanceClock, announceDawnsAndDusks } from './clock';
import { resolveCollapse } from './collapse';
import { discoverNearbySites } from './discovery';
import { clearHouse, watchForIntruders } from './intruders';
import { burnLight } from './light';
import { updateMonsters } from './monsterBehaviour';
import { populateGameplay } from './newGame';
import { attachProgression } from './progression';
import { updatePlayerMovement } from './playerMovement';
import { watchForEstablishment } from './pacing';
import { updateRunning } from './running';
import { updateSanity } from './sanity';
import { MAX_STEP_SECONDS } from './tuning';

/** Movement, items, light, sanity, monsters and combat. Register it with the game's list of systems. */
export const gameplaySystem: SimSystem = {
  populate: populateGameplay,
  attach: attachProgression,
  update(context, seconds) {
    if (!context.state.ending) context.state.playSeconds += seconds;
    let secondsLeft = seconds;
    while (secondsLeft > 0 && !context.state.combat && !resolveCollapse(context)) {
      const step = Math.min(secondsLeft, MAX_STEP_SECONDS);
      exploreFor(context, step);
      secondsLeft -= step;
    }
    context.state.rngState = context.rng.state;
  },
};

function exploreFor(context: SimContext, seconds: number): void {
  const minutes = advanceClock(context, seconds);
  announceDawnsAndDusks(context);
  if (watchForEstablishment(context.state)) clearHouse(context);
  watchForIntruders(context);
  burnLight(context, minutes);
  discoverNearbySites(context);
  updateRunning(context, seconds);
  updatePlayerMovement(context, seconds);
  updateSanity(context, minutes);
  updateMonsters(context, seconds);
  resolveCollapse(context);
}
