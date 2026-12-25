/** What monsters can perceive, and where they are willing to walk outside a fight. */
import { GridPoint, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { findWalkingPath, isNight, walkCost } from '../queries';
import type { MonsterState } from '../types';
import { isDebugOptionOn } from './debugOptions';
import { isHomeShut, isHomeTile, isPlayerHome, isShutOutFromPlayer } from './homeBase';
import { isShutApart } from './innerDoors';
import { playerLightRadius } from './light';
import { isSettlingIn } from './pacing';
import { hasOpenLine, hasWindowLine } from './sightLines';
import { noticeMultiplier } from './talents';
import {
  AMBUSH_RANGE_TILES, DARK_SIGHT_MULTIPLIER, DAY_SIGHT_MULTIPLIER, DORMANT_SIGHT_MULTIPLIER, KINDS_THAT_WAIT_TO_BE_FACED, LIT_SIGHT_MULTIPLIER,
  MONSTER_PATH_EXPANSIONS, SETTLING_IN_AWARENESS, WINDOW_SIGHT_MULTIPLIER,
} from './tuning';

/** Tiles at which this monster would notice the player right now. A lit lamp at night is seen from afar. */
export function noticeRange(context: SimContext, monster: MonsterState): number {
  const definition = MONSTERS[monster.kind];
  if (monster.mood === 'dormant' && definition.ambusher) return AMBUSH_RANGE_TILES * watchfulness(context);
  const dormantMultiplier = monster.mood === 'dormant' ? DORMANT_SIGHT_MULTIPLIER : 1;
  return definition.sightRange * visibilityOfPlayer(context) * dormantMultiplier * watchfulness(context);
}

/** How alert the island is on this difficulty, against how quietly the player goes. */
function watchfulness(context: SimContext): number {
  const settlingIn = isSettlingIn(context.state) ? SETTLING_IN_AWARENESS : 1;
  return difficultyOf(context.state).monsterAwareness * noticeMultiplier(context.state) * settlingIn;
}

function visibilityOfPlayer(context: SimContext): number {
  if (!isNight(context.state)) return DAY_SIGHT_MULTIPLIER;
  return playerLightRadius(context.state) > 0 ? LIT_SIGHT_MULTIPLIER : DARK_SIGHT_MULTIPLIER;
}

/**
 * Whether this monster can see the player at all: along a clear line, or through
 * the windows of a building nobody has boarded. The family home, when shut, hides him from
 * everything outside it, and from nothing that is in there with him.
 */
export function hasClearViewOfPlayer(context: SimContext, monster: MonsterState): boolean {
  if (isDebugOptionOn(context.state, 'unseen')) return false;
  if (isLooseInHouseWithPlayer(context, monster)) return true;
  if (isShutOutFromPlayer(context, monster)) return false;
  const { tile } = context.state.player;
  return hasOpenLine(context, monster.tile, tile) || seesThroughWindow(context, monster);
}

/** Both are inside the family home, with no closed door between them: it hears every board he treads on. */
function isLooseInHouseWithPlayer(context: SimContext, monster: MonsterState): boolean {
  const { tile } = context.state.player;
  return !monster.isHallucination && isPlayerHome(context) && isHomeTile(context, monster.tile) && !isShutApart(context, monster.tile, tile);
}

/** Glass and dark rooms make the player harder to pick out, but not impossible. */
function seesThroughWindow(context: SimContext, monster: MonsterState): boolean {
  const { tile } = context.state.player;
  const definition = MONSTERS[monster.kind];
  const range = definition.sightRange * WINDOW_SIGHT_MULTIPLIER * visibilityOfPlayer(context) * watchfulness(context);
  return distance(monster.tile, tile) <= range && hasWindowLine(context, monster.tile, tile);
}

/** Whether it is standing at its post, and will not stir from it until it is challenged. */
export function isWaitingToBeFaced(monster: MonsterState): boolean {
  return monster.mood === 'dormant' && KINDS_THAT_WAIT_TO_BE_FACED.includes(monster.kind);
}

export function noticesPlayer(context: SimContext, monster: MonsterState): boolean {
  if (isWaitingToBeFaced(monster)) return false;
  const isNear = distance(monster.tile, context.state.player.tile) <= noticeRange(context, monster);
  return (isNear || isLooseInHouseWithPlayer(context, monster)) && hasClearViewOfPlayer(context, monster);
}

/** A path for a monster outside a fight: a short search that will not enter the family home while it is shut, though it may lead out of it. */
export function findMonsterPath(context: SimContext, from: GridPoint, to: GridPoint, stopWithin: number): GridPoint[] | null {
  const isKeptOut = isHomeShut(context) && !isHomeTile(context, from);
  return findWalkingPath(context, from, to, {
    stopWithin,
    maxExpansions: MONSTER_PATH_EXPANSIONS,
    costOf: (x, y) => (isKeptOut && isHomeTile(context, { x, y }) ? Infinity : walkCost(context, x, y)),
  });
}
