/**
 * Whether the moment is free. Omens need the player's whole attention: they wait while
 * there is fighting, reading or talking, and while a real monster is there to be afraid of.
 */
import { distance } from '../../core/grid';
import type { SimContext } from '../context';
import { hasLineOfSight, livingMonsters } from '../queries';
import { FLAGS, flagSet } from '../story/flags';
import { holdOff, recall } from './memory';
import { HOLD_SECONDS, HUNTER_NEAR_TILES, MONSTER_IN_VIEW_TILES } from './tuning';

/**
 * Notes whatever else claims the player's attention, and holds off for a while after it.
 * Panels and conversations stop the whole simulation while they are open, so it is only
 * the moments after them that need keeping clear.
 */
export function watchForInterruptions({ events, state }: SimContext): void {
  const holdAfter = (seconds: number) => (): void => holdOff(state, seconds);
  events.on('incident', holdAfter(HOLD_SECONDS.reading));
  events.on('noteRead', holdAfter(HOLD_SECONDS.reading));
  events.on('codeLockPrompt', holdAfter(HOLD_SECONDS.reading));
  events.on('siteDiscovered', holdAfter(HOLD_SECONDS.placeFound));
  events.on('monsterNoticedPlayer', holdAfter(HOLD_SECONDS.noticedByMonster));
  events.on('combatStarted', holdAfter(HOLD_SECONDS.combat));
  events.on('combatEnded', holdAfter(HOLD_SECONDS.combat));
  events.on('playerCollapsed', holdAfter(HOLD_SECONDS.collapse));
  events.on('log', ({ tone }) => { if (tone === 'eerie') holdOff(state, HOLD_SECONDS.eerieLine); });
}

export function isMomentFree(context: SimContext): boolean {
  const { state } = context;
  if (state.combat || state.ending || flagSet(state, FLAGS.firstFight)) return false;
  return recall(state, 'seconds') >= recall(state, 'holdUntil') && !isMonsterAtHand(context);
}

/** Those lying in wait do not count: the player has no idea that they are there. */
function isMonsterAtHand({ island, state }: SimContext): boolean {
  const { tile } = state.player;
  return livingMonsters(state).some((monster) => {
    const away = distance(monster.tile, tile);
    if (monster.mood === 'stalking') return away <= HUNTER_NEAR_TILES;
    return monster.mood !== 'dormant' && away <= MONSTER_IN_VIEW_TILES && hasLineOfSight(island, tile, monster.tile);
  });
}
