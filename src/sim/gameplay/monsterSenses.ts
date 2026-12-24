/** What monsters can perceive, and where they are willing to walk outside a fight. */
import { GridPoint, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { findWalkingPath, hasLineOfSight, isNight, walkCost } from '../queries';
import type { MonsterState } from '../types';
import { isHomeSecure, isHomeTile, isPlayerHome } from './homeBase';
import { playerLightRadius } from './light';
import {
  AMBUSH_RANGE_TILES, DARK_SIGHT_MULTIPLIER, DAY_SIGHT_MULTIPLIER, DORMANT_SIGHT_MULTIPLIER, LIT_SIGHT_MULTIPLIER,
  MONSTER_PATH_EXPANSIONS,
} from './tuning';

/** Tiles at which this monster would notice the player right now. A lit lamp at night is seen from afar. */
export function noticeRange(context: SimContext, monster: MonsterState): number {
  const definition = MONSTERS[monster.kind];
  const { monsterAwareness } = difficultyOf(context.state);
  if (monster.mood === 'dormant' && definition.ambusher) return AMBUSH_RANGE_TILES * monsterAwareness;
  const dormantMultiplier = monster.mood === 'dormant' ? DORMANT_SIGHT_MULTIPLIER : 1;
  return definition.sightRange * visibilityOfPlayer(context) * dormantMultiplier * monsterAwareness;
}

function visibilityOfPlayer(context: SimContext): number {
  if (!isNight(context.state)) return DAY_SIGHT_MULTIPLIER;
  return playerLightRadius(context.state) > 0 ? LIT_SIGHT_MULTIPLIER : DARK_SIGHT_MULTIPLIER;
}

/** Whether nothing hides the player from this monster. The secured family home hides them entirely. */
export function hasClearViewOfPlayer(context: SimContext, monster: MonsterState): boolean {
  if (isHomeSecure(context) && isPlayerHome(context)) return false;
  return hasLineOfSight(context.island, monster.tile, context.state.player.tile);
}

export function noticesPlayer(context: SimContext, monster: MonsterState): boolean {
  return distance(monster.tile, context.state.player.tile) <= noticeRange(context, monster)
    && hasClearViewOfPlayer(context, monster);
}

/** A path for a monster outside a fight: a short search that will not cross the secured home's threshold. */
export function findMonsterPath(context: SimContext, from: GridPoint, to: GridPoint, stopWithin: number): GridPoint[] | null {
  const homeIsSecure = isHomeSecure(context);
  return findWalkingPath(context, from, to, {
    stopWithin,
    maxExpansions: MONSTER_PATH_EXPANSIONS,
    costOf: (x, y) => (homeIsSecure && isHomeTile(context, { x, y }) ? Infinity : walkCost(context, x, y)),
  });
}
