/**
 * Read-only questions about the current game that several systems need to ask.
 */
import { GridPoint, distance, inBounds, sameTile, tileIndex, tilesOnLine } from '../core/grid';
import { PathOptions, findPath } from '../core/pathfinding';
import { InnerDoor, IslandData, TERRAIN_MOVE_COST } from '../world/types';
import type { SimContext } from './context';
import {
  DAWN_MINUTE, DUSK_MINUTE, GameState, MINUTES_PER_DAY, MonsterState, SurvivorState,
} from './types';

export function minuteOfDay(state: GameState): number {
  return state.clockMinutes % MINUTES_PER_DAY;
}

/** Day 1 is the day of arrival. */
export function dayNumber(state: GameState): number {
  return Math.floor(state.clockMinutes / MINUTES_PER_DAY) + 1;
}

export function isNight(state: GameState): boolean {
  const minute = minuteOfDay(state);
  return minute < DAWN_MINUTE || minute >= DUSK_MINUTE;
}

export function livingMonsters(state: GameState): MonsterState[] {
  return state.monsters.filter((monster) => monster.mood !== 'dead');
}

export function findMonster(state: GameState, id: number): MonsterState | undefined {
  return state.monsters.find((monster) => monster.id === id);
}

export function findSurvivor(state: GameState, id: number): SurvivorState | undefined {
  return state.survivors.find((survivor) => survivor.id === id);
}

/** Survivors living at the base, including one out walking with the player. */
export function baseResidents(state: GameState): SurvivorState[] {
  return state.survivors.filter((s) => s.status === 'resident' || s.status === 'follower');
}

/** The building whose interior or doorway the tile belongs to, or -1. */
export function buildingAtTile(island: IslandData, tile: GridPoint): number {
  return island.buildingAt[tileIndex(island.size, tile.x, tile.y)]!;
}

/** Whether a locked building still bars the way at this tile (its door tile). */
function isLockedDoor(context: SimContext, x: number, y: number): boolean {
  const buildingId = context.island.buildingAt[tileIndex(context.island.size, x, y)]!;
  if (buildingId < 0) return false;
  const building = context.island.buildings[buildingId]!;
  return (
    building.keyItem !== null &&
    building.door.x === x && building.door.y === y &&
    !context.state.unlockedBuildings.includes(buildingId)
  );
}

/** Whether a building's door is currently barricaded shut. */
export function isDoorBarred(state: GameState, buildingId: number): boolean {
  return (state.fortifications[buildingId]?.doorStrength ?? 0) > 0;
}

/** Whether a barricade bars the way at this tile (the door tile of a fortified building). */
function isBarredDoor(context: SimContext, x: number, y: number): boolean {
  const buildingId = context.island.buildingAt[tileIndex(context.island.size, x, y)]!;
  if (buildingId < 0 || !isDoorBarred(context.state, buildingId)) return false;
  const door = context.island.buildings[buildingId]!.door;
  return door.x === x && door.y === y;
}

/** The inner doors of each island by tile, so that asking about a tile does not search them all. */
const doorsByTile = new WeakMap<readonly InnerDoor[], Map<number, InnerDoor>>();

function innerDoorAt({ innerDoors, size }: IslandData, { x, y }: GridPoint): InnerDoor | undefined {
  let doors = doorsByTile.get(innerDoors);
  if (doors?.size !== innerDoors.length) {
    doors = new Map(innerDoors.map((door) => [tileIndex(size, door.tile.x, door.tile.y), door]));
    doorsByTile.set(innerDoors, doors);
  }
  return doors!.get(tileIndex(size, x, y));
}

export function isInnerDoorOpen(state: GameState, innerDoorId: number): boolean {
  return state.openInnerDoors.includes(innerDoorId);
}

/** The inner door standing closed on a tile, or null. A closed one stops movement and sight like a wall. */
export function closedInnerDoorAt(context: SimContext, tile: GridPoint): InnerDoor | null {
  if (!inBounds(context.island.size, tile.x, tile.y)) return null;
  const door = innerDoorAt(context.island, tile);
  return door && !isInnerDoorOpen(context.state, door.id) ? door : null;
}

/** Build plots are 2x2 tiles; a structure standing on one fills all four. */
const BUILD_PLOT_SIZE = 2;

/** Whether a structure the player has built stands on this tile. */
function isBuiltOn(context: SimContext, x: number, y: number): boolean {
  return context.state.base.structures.some((structure) => {
    const plot = context.island.buildPlots.find((candidate) => candidate.id === structure.plotId);
    return (
      plot !== undefined &&
      x >= plot.tile.x && x < plot.tile.x + BUILD_PLOT_SIZE &&
      y >= plot.tile.y && y < plot.tile.y + BUILD_PLOT_SIZE
    );
  });
}

/** True when a creature may stand here: in bounds, not blocked, not built on, and not a locked, barricaded or closed doorway. */
export function isWalkable(context: SimContext, x: number, y: number): boolean {
  const { island } = context;
  if (!inBounds(island.size, x, y)) return false;
  if (island.blocked[tileIndex(island.size, x, y)]) return false;
  if (isBuiltOn(context, x, y)) return false;
  if (isBarredDoor(context, x, y)) return false;
  if (closedInnerDoorAt(context, { x, y })) return false;
  return !isLockedDoor(context, x, y);
}

/** The living creature standing on a tile, if any. */
export function occupantOf(state: GameState, tile: GridPoint): 'player' | MonsterState | SurvivorState | null {
  if (sameTile(state.player.tile, tile)) return 'player';
  const monster = state.monsters.find((m) => m.mood !== 'dead' && !m.isHallucination && sameTile(m.tile, tile));
  if (monster) return monster;
  const survivor = state.survivors.find(
    (s) => s.status !== 'dead' && s.status !== 'missing' && sameTile(s.tile, tile),
  );
  return survivor ?? null;
}

/** Cost of walking onto a tile for pathfinding: terrain cost, or Infinity when impassable. */
export function walkCost(context: SimContext, x: number, y: number): number {
  if (!isWalkable(context, x, y)) return Infinity;
  return TERRAIN_MOVE_COST[context.island.terrain[tileIndex(context.island.size, x, y)]!]!;
}

/**
 * Path across the island for a walking creature. See `findPath` for the result format.
 * Pass `avoidOccupied` in combat so creatures route around each other.
 */
export function findWalkingPath(
  context: SimContext,
  from: GridPoint,
  to: GridPoint,
  extra: Partial<PathOptions> & { avoidOccupied?: boolean } = {},
): GridPoint[] | null {
  const { avoidOccupied, ...pathOptions } = extra;
  return findPath(from, to, {
    size: context.island.size,
    maxExpansions: 12000,
    costOf: (x, y) => {
      if (avoidOccupied && !(x === to.x && y === to.y) && occupantOf(context.state, { x, y })) return Infinity;
      return walkCost(context, x, y);
    },
    ...pathOptions,
  });
}

/** Whether nothing opaque stands strictly between two tiles. Knows nothing of doors; gameplay's `hasOpenLine` does. */
export function hasLineOfSight(island: IslandData, from: GridPoint, to: GridPoint): boolean {
  const line = tilesOnLine(from, to);
  for (let i = 1; i < line.length - 1; i++) {
    if (island.opaque[tileIndex(island.size, line[i]!.x, line[i]!.y)]) return false;
  }
  return true;
}

/** Nearest tile to `target` that a creature could stand on, searching outwards; null if none within `maxRadius`. */
export function nearestFreeTile(context: SimContext, target: GridPoint, maxRadius = 6): GridPoint | null {
  let best: GridPoint | null = null;
  let bestDistance = Infinity;
  for (let dy = -maxRadius; dy <= maxRadius; dy++) {
    for (let dx = -maxRadius; dx <= maxRadius; dx++) {
      const tile = { x: target.x + dx, y: target.y + dy };
      if (!isWalkable(context, tile.x, tile.y) || occupantOf(context.state, tile)) continue;
      const d = distance(tile, target);
      if (d < bestDistance) { best = tile; bestDistance = d; }
    }
  }
  return best;
}
