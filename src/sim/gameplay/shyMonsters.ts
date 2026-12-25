/**
 * Monsters before the player has found the family home. They are there, and they
 * let themselves be seen, but they draw back into the fog as he comes nearer.
 */
import { GridPoint, distance, inBounds } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { buildingAtTile, findWalkingPath, isWalkable, occupantOf, walkCost } from '../queries';
import type { MonsterState } from '../types';
import { isShutApart } from './innerDoors';
import { advanceAlongPath, haltMover } from './movers';
import { GLIMPSE_LINES } from './narration';
import { lastGlimpseMinute, rememberGlimpse } from './scratchState';
import { hasOpenLine } from './sightLines';
import {
  GLIMPSE_COOLDOWN_MINUTES, MONSTER_PATH_EXPANSIONS, SHY_BERTH_TILES, SHY_KEEP_AWAY_TILES, SHY_RETREAT_DISTANCE_TILES, SHY_RETREAT_SPEED,
  SHY_RETRY_SECONDS, SHY_VANISH_TILES, STARTING_MOOD,
} from './tuning';

/** Turns, in radians, to try either side of straight away from the player. */
const RETREAT_ANGLES = [0, 0.6, -0.6, 1.2, -1.2] as const;
const HIDING_ATTEMPTS = 16;

/**
 * Runs one monster for a moment during the opening. Returns true when it was busy
 * keeping its distance, and false when it may wander as usual.
 */
export function keepDistance(context: SimContext, monster: MonsterState, seconds: number): boolean {
  if (monster.mood === 'stalking') monster.mood = 'roaming';
  if (monster.mood === 'dormant' && staysPut(monster)) return true;
  if (isPlayerTooNear(context, monster)) {
    drawBack(context, monster, seconds);
    return true;
  }
  if (monster.mood === 'fleeing') {
    advanceAlongPath(context, monster, seconds, SHY_RETREAT_SPEED);
    if (monster.path.length === 0) monster.mood = STARTING_MOOD[monster.kind];
    return true;
  }
  return monster.mood === 'dormant';
}

/** Whether a wandering monster would come too near the player by going there. */
export function isWithinShyDistance(context: SimContext, tile: GridPoint): boolean {
  return distance(tile, context.state.player.tile) < SHY_RETREAT_DISTANCE_TILES;
}

/** What lies in wait goes on waiting, and the Unravelled cannot leave the gate. */
function staysPut(monster: MonsterState): boolean {
  return MONSTERS[monster.kind].ambusher || monster.kind === 'unraveled';
}

/** Close, and either in view or with no wall between: things shut in another building, or another room, may stay there. */
function isPlayerTooNear(context: SimContext, monster: MonsterState): boolean {
  const { tile } = context.state.player;
  if (distance(monster.tile, tile) >= SHY_KEEP_AWAY_TILES) return false;
  const isSameBuilding = buildingAtTile(context.island, monster.tile) === buildingAtTile(context.island, tile);
  return hasOpenLine(context, monster.tile, tile) || (isSameBuilding && !isShutApart(context, monster.tile, tile));
}

function drawBack(context: SimContext, monster: MonsterState, seconds: number): void {
  if (monster.mood !== 'fleeing') {
    glimpse(context, monster);
    monster.mood = 'fleeing';
    monster.path = monster.progress > 0 ? monster.path.slice(0, 1) : [];
    monster.thinkTimer = 0;
  }
  monster.thinkTimer -= seconds;
  if (monster.progress === 0 && monster.thinkTimer <= 0 && !isHeadedAway(context, monster)) {
    monster.path = retreatPath(context, monster) ?? [];
    if (monster.path.length === 0) monster.thinkTimer = SHY_RETRY_SECONDS;
  }
  const isCornered = monster.path.length === 0;
  advanceAlongPath(context, monster, seconds, SHY_RETREAT_SPEED);
  if (isCornered && distance(monster.tile, context.state.player.tile) < SHY_VANISH_TILES) slipAway(context, monster);
}

function isHeadedAway(context: SimContext, monster: MonsterState): boolean {
  const destination = monster.path[monster.path.length - 1];
  return destination !== undefined && distance(destination, context.state.player.tile) >= SHY_KEEP_AWAY_TILES;
}

/** A way out of the player's sight that does not lead past him. */
function retreatPath(context: SimContext, monster: MonsterState): GridPoint[] | null {
  const { tile: playerTile } = context.state.player;
  const straightAway = Math.atan2(monster.tile.y - playerTile.y, monster.tile.x - playerTile.x);
  const berth = Math.min(SHY_BERTH_TILES, distance(monster.tile, playerTile) - 1);
  for (const angle of RETREAT_ANGLES) {
    const goal = tileTowards(playerTile, straightAway + angle, SHY_RETREAT_DISTANCE_TILES);
    if (!isWalkable(context, goal.x, goal.y)) continue;
    const path = findWalkingPath(context, monster.tile, goal, {
      maxExpansions: MONSTER_PATH_EXPANSIONS,
      costOf: (x, y) => (distance({ x, y }, playerTile) < berth ? Infinity : walkCost(context, x, y)),
    });
    if (path && path.length > 0) return path;
  }
  return null;
}

/** With no way out, it is simply not there the next time the player looks. */
function slipAway(context: SimContext, monster: MonsterState): void {
  const tile = hidingPlace(context, monster);
  if (!tile) return;
  glimpse(context, monster);
  haltMover(monster);
  monster.tile = tile;
  monster.mood = STARTING_MOOD[monster.kind];
}

function hidingPlace(context: SimContext, monster: MonsterState): GridPoint | null {
  const { rng, state } = context;
  if (isHidingPlace(context, monster.home)) return { ...monster.home };
  for (let attempt = 0; attempt < HIDING_ATTEMPTS; attempt++) {
    const range = rng.range(SHY_RETREAT_DISTANCE_TILES, SHY_RETREAT_DISTANCE_TILES * 1.5);
    const tile = tileTowards(state.player.tile, rng.range(0, Math.PI * 2), range);
    // Somewhere it could have walked to, so that nothing is left stranded on a rock.
    if (isHidingPlace(context, tile) && buildingAtTile(context.island, tile) < 0 && canWalkHome(context, monster, tile)) return tile;
  }
  return null;
}

function isHidingPlace(context: SimContext, tile: GridPoint): boolean {
  return inBounds(context.island.size, tile.x, tile.y) && isWalkable(context, tile.x, tile.y)
    && !occupantOf(context.state, tile) && !isWithinShyDistance(context, tile);
}

function canWalkHome(context: SimContext, monster: MonsterState, from: GridPoint): boolean {
  return findWalkingPath(context, from, monster.home, { maxExpansions: MONSTER_PATH_EXPANSIONS }) !== null;
}

function tileTowards(from: GridPoint, angle: number, range: number): GridPoint {
  return { x: Math.round(from.x + Math.cos(angle) * range), y: Math.round(from.y + Math.sin(angle) * range) };
}

/** Now and then the player is told what he saw, or thinks he saw. */
function glimpse(context: SimContext, monster: MonsterState): void {
  const { state, events, rng } = context;
  const last = lastGlimpseMinute(state);
  if (last !== null && state.clockMinutes - last < GLIMPSE_COOLDOWN_MINUTES) return;
  if (!hasOpenLine(context, state.player.tile, monster.tile)) return;
  rememberGlimpse(state);
  events.emit('log', { text: rng.pick(GLIMPSE_LINES), tone: 'eerie' });
}
