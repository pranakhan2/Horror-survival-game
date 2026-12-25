/**
 * Doors between rooms. A closed one is a wall to everybody; the player opens them
 * as he walks, if he has the means, and they stay open. Monsters leave them alone.
 */
import { GridPoint, NEIGHBOUR_STEPS, sameTile, tileIndex } from '../../core/grid';
import { InnerDoor, TERRAIN_MOVE_COST } from '../../world/types';
import type { SimContext } from '../context';
import { innerDoorBarredReason } from '../innerDoorBarriers';
import { buildingAtTile, closedInnerDoorAt, findWalkingPath, isInnerDoorOpen, isWalkable, walkCost } from '../queries';
import { passGameTime } from './clock';
import { UnlockMethod, applyUnlockMethod, chooseUnlockMethod } from './doors';
import { DOOR_LOCKED_LINE, SEALED_DOOR_LINE } from './narration';
import { makeNoise } from './noise';
import { OPEN_DOOR_COST, OPEN_DOOR_MINUTES, OPEN_DOOR_NOISE, SHUT_DOOR_COST } from './tuning';

/**
 * Opens an inner door, whatever holds it. For the story, once its own conditions are
 * met. Returns false when there is no such door or it is already open.
 */
export function openInnerDoor(context: SimContext, innerDoorId: number): boolean {
  const { state, island, events } = context;
  if (!island.innerDoors[innerDoorId] || isInnerDoorOpen(state, innerDoorId)) return false;
  state.openInnerDoors.push(innerDoorId);
  events.emit('innerDoorOpened', { innerDoorId });
  return true;
}

/** Why the player cannot open this door as things stand, in words for him; null when he can, or it is open. */
export function innerDoorRefusal(context: SimContext, innerDoorId: number): string | null {
  const door = context.island.innerDoors[innerDoorId];
  if (!door || isInnerDoorOpen(context.state, innerDoorId)) return null;
  const barredReason = innerDoorBarredReason(context, innerDoorId);
  if (barredReason !== null) return barredReason;
  if (door.storyLocked) return SEALED_DOOR_LINE;
  return unlockMethodFor(context, door) ? null : DOOR_LOCKED_LINE;
}

/** The player tries a closed door with whatever he has. Returns whether it now stands open. */
export function tryInnerDoor(context: SimContext, door: InnerDoor): boolean {
  const refusal = innerDoorRefusal(context, door.id);
  if (refusal !== null) {
    context.events.emit('log', { text: refusal, tone: 'neutral' });
    return false;
  }
  if (door.keyItem !== null) applyUnlockMethod(context, unlockMethodFor(context, door)!);
  passGameTime(context, OPEN_DOOR_MINUTES);
  openInnerDoor(context, door.id);
  makeNoise(context, door.tile, OPEN_DOOR_NOISE);
  return true;
}

/**
 * What a tile costs the player to walk onto: as `walkCost`, except that a closed inner
 * door he could open is passable at a price, the higher the more trouble it would be.
 */
export function playerWalkCost(context: SimContext, x: number, y: number): number {
  const door = closedInnerDoorAt(context, { x, y });
  if (!door) return walkCost(context, x, y);
  if (innerDoorRefusal(context, door.id) !== null) return Infinity;
  return floorCost(context, door.tile) + OPEN_DOOR_COST[unlockMethodFor(context, door)!];
}

/** The player's way to a tile, through any inner doors he could open. See `findPath` for the result. */
export function findPlayerPath(context: SimContext, from: GridPoint, goal: GridPoint, stopWithin = 0): GridPoint[] | null {
  return findWalkingPath(context, from, goal, {
    stopWithin, maxExpansions: context.island.size ** 2, costOf: (x, y) => playerWalkCost(context, x, y),
  });
}

/** The first inner door the player cannot open on the way to somewhere he cannot otherwise reach; null when no door is to blame. */
export function innerDoorInTheWay(context: SimContext, from: GridPoint, goal: GridPoint, stopWithin: number): InnerDoor | null {
  if (!isAnyDoorShutNear(context, [from, goal])) return null;
  const path = findWalkingPath(context, from, goal, {
    stopWithin,
    maxExpansions: context.island.size ** 2,
    costOf: (x, y) => {
      const cost = playerWalkCost(context, x, y);
      return cost === Infinity && closedInnerDoorAt(context, { x, y }) ? SHUT_DOOR_COST : cost;
    },
  });
  for (const tile of path ?? []) {
    const door = closedInnerDoorAt(context, tile);
    if (door && innerDoorRefusal(context, door.id) !== null) return door;
  }
  return null;
}

/** Whether a closed inner door keeps two tiles of one building apart. Looks no further than its walls. */
export function isShutApart(context: SimContext, from: GridPoint, to: GridPoint): boolean {
  const { island, state } = context;
  const buildingId = buildingAtTile(island, from);
  if (!island.innerDoors.some((door) => door.buildingId === buildingId && !isInnerDoorOpen(state, door.id))) return false;
  const indexOf = ({ x, y }: GridPoint): number => tileIndex(island.size, x, y);
  const seen = new Set([indexOf(from)]);
  const queue = [from];
  for (const current of queue) {
    if (sameTile(current, to)) return false;
    for (const step of NEIGHBOUR_STEPS.slice(0, 4)) {
      const tile = { x: current.x + step.x, y: current.y + step.y };
      if (!isWalkable(context, tile.x, tile.y) || buildingAtTile(island, tile) !== buildingId || seen.has(indexOf(tile))) continue;
      seen.add(indexOf(tile));
      queue.push(tile);
    }
  }
  return true;
}

/** Saves a long search: only a door in the building at either end can be to blame. */
function isAnyDoorShutNear({ island, state }: SimContext, tiles: readonly GridPoint[]): boolean {
  const buildings = tiles.map(({ x, y }) => island.buildingAt[tileIndex(island.size, x, y)]);
  return island.innerDoors.some((door) => !isInnerDoorOpen(state, door.id) && buildings.includes(door.buildingId));
}

function unlockMethodFor(context: SimContext, door: InnerDoor): UnlockMethod | null {
  return door.keyItem === null ? 'key' : chooseUnlockMethod(context, door.keyItem);
}

function floorCost({ island }: SimContext, { x, y }: GridPoint): number {
  return TERRAIN_MOVE_COST[island.terrain[tileIndex(island.size, x, y)]!]!;
}
