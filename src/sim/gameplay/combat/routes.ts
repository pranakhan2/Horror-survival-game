/**
 * Whether the player can get at an enemy at all, and who is standing in his way.
 * Keeps followers from filling the only doorway, and tells the player plainly when
 * there is nothing for him to reach.
 */
import { GridPoint, NEIGHBOUR_STEPS, chebyshevDistance, distance, sameTile, tileIndex } from '../../../core/grid';
import type { SimContext } from '../../context';
import { isWalkable } from '../../queries';
import type { SurvivorState } from '../../types';
import { HEMMED_IN_LINE } from '../narration';
import { isHemmedInNoted, setHemmedInNoted } from '../scratchState';
import { PLAYER_REF, enemiesInFight, survivorAt } from './combatants';
import { stepsTo, tilesWithinReach } from './combatMovement';
import { isBurning } from './conditions';
import { isInWeaponReach } from './odds';
import { attackableTargets } from './playerCombat';
import { monstersProvokedBy, weaponInHand } from './reactions';

/** How far from the player to look for a way through. A longer way round is no use in a fight. */
const ROUTE_SEARCH_RADIUS = 12;
/** How many places a follower considers standing instead. */
const PLACES_CONSIDERED = 24;

type Route = 'found' | 'none' | 'open country';

/**
 * Whether the player has nobody to attack this turn and no way of getting to
 * anyone, even by changing places with friends. Guarding, bracing, using things and
 * running all still work.
 */
export function isPlayerHemmedIn(context: SimContext): boolean {
  if (!context.state.combat || attackableTargets(context).length > 0) return false;
  return routeToEnemy(context, () => false) === 'none';
}

/** Says so, once, when the player's turn begins with nothing he can get to. */
export function mentionIfHemmedIn(context: SimContext): void {
  const isHemmedIn = isPlayerHemmedIn(context);
  if (isHemmedIn && !isHemmedInNoted(context.state)) context.events.emit('log', { text: HEMMED_IN_LINE, tone: 'neutral' });
  setHemmedInNoted(context.state, isHemmedIn);
}

/** Whether a follower standing on `tile` would be all that keeps the player from the enemy. */
export function wouldPlugWay(context: SimContext, follower: SurvivorState, tile: GridPoint): boolean {
  if (canPlayerStrikeFromHere(context)) return false;
  const isOther = (at: GridPoint): boolean => isTakenByOther(context, follower, at);
  return routeToEnemy(context, (at) => isOther(at) || sameTile(at, tile)) !== 'found' && routeToEnemy(context, isOther) === 'found';
}

/**
 * The first step towards the nearest place where the follower would no longer be in
 * the way, or null. Followers never turn their backs on claws to be polite.
 */
export function stepOutOfTheWay(
  context: SimContext, follower: SurvivorState, actionPoints: number, enemy: GridPoint,
): GridPoint | null {
  const places = [...tilesWithinReach(context, follower.tile, actionPoints, true).values()]
    .filter((place) => place.previous !== null)
    .sort((a, b) => a.cost - b.cost || distance(a.tile, enemy) - distance(b.tile, enemy))
    .slice(0, PLACES_CONSIDERED);
  const ref = { type: 'survivor', id: follower.id } as const;
  for (const place of places) {
    if (wouldPlugWay(context, follower, place.tile)) continue;
    const steps = stepsTo(place);
    const isSafe = steps.every((step, index) => monstersProvokedBy(context, ref, steps[index - 1] ?? follower.tile, step).length === 0);
    if (isSafe) return steps[0]!;
  }
  return null;
}

function isTakenByOther(context: SimContext, follower: SurvivorState, tile: GridPoint): boolean {
  const occupant = survivorAt(context.state, tile);
  return occupant !== null && occupant !== follower;
}

function canPlayerStrikeFromHere(context: SimContext): boolean {
  const { tile } = context.state.player;
  const { stats } = weaponInHand(context, PLAYER_REF);
  return enemiesInFight(context.state).some((enemy) => isInWeaponReach(context, tile, enemy.tile, stats));
}

/** Floods outwards from the player over free ground until it touches an enemy, runs out, or leaves the area. */
function routeToEnemy(context: SimContext, isBlockedAt: (tile: GridPoint) => boolean): Route {
  const { size } = context.island;
  const enemies = enemiesInFight(context.state).map((enemy) => enemy.tile);
  const isOpen = (x: number, y: number): boolean => isWalkable(context, x, y);
  const start = context.state.player.tile;
  const seen = new Set([tileIndex(size, start.x, start.y)]);
  const queue: GridPoint[] = [start];
  let leavesArea = false;
  for (let head = 0; head < queue.length; head++) {
    const from = queue[head]!;
    if (enemies.some((enemy) => chebyshevDistance(from, enemy) <= 1)) return 'found';
    for (const step of NEIGHBOUR_STEPS) {
      const tile = { x: from.x + step.x, y: from.y + step.y };
      const index = tileIndex(size, tile.x, tile.y);
      if (!isOpen(tile.x, tile.y) || seen.has(index)) continue;
      if (step.x !== 0 && step.y !== 0 && !(isOpen(tile.x, from.y) && isOpen(from.x, tile.y))) continue;
      if (isBlockedAt(tile) || isBurning(context.state, tile)) continue;
      seen.add(index);
      if (chebyshevDistance(tile, start) > ROUTE_SEARCH_RADIUS) leavesArea = true;
      else queue.push(tile);
    }
  }
  return leavesArea ? 'open country' : 'none';
}
