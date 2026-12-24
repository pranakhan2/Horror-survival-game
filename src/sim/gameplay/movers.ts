/**
 * Walking along a path, shared by the player and the monsters.
 */
import { GridPoint, facingAngle, tileIndex } from '../../core/grid';
import { TERRAIN_MOVE_COST } from '../../world/types';
import type { SimContext } from '../context';
import type { Mover } from '../types';

/**
 * Carries a mover along its path for `seconds` at `tilesPerSecond` (road speed; rougher
 * ground is slower). `onArrive` runs on each new tile and may change or clear the path.
 */
export function advanceAlongPath(
  context: SimContext, mover: Mover, seconds: number, tilesPerSecond: number, onArrive?: (previous: GridPoint) => void,
): void {
  let secondsLeft = seconds;
  while (secondsLeft > 0 && mover.path.length > 0) {
    const next = mover.path[0]!;
    mover.facing = facingAngle(mover.tile, next);
    const secondsForStep = stepLength(mover.tile, next) * terrainCostAt(context, next) / tilesPerSecond;
    const secondsToFinish = (1 - mover.progress) * secondsForStep;
    if (secondsLeft < secondsToFinish) {
      mover.progress += secondsLeft / secondsForStep;
      return;
    }
    secondsLeft -= secondsToFinish;
    const previous = mover.tile;
    mover.tile = next;
    mover.path.shift();
    mover.progress = 0;
    onArrive?.(previous);
  }
}

/** Halts on the tile the mover logically occupies. */
export function haltMover(mover: Mover): void {
  mover.path = [];
  mover.progress = 0;
}

function stepLength(from: GridPoint, to: GridPoint): number {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

/** Terrain cost of a tile, kept finite in case a creature is somewhere it should not be. */
function terrainCostAt(context: SimContext, tile: GridPoint): number {
  const { island } = context;
  const cost = TERRAIN_MOVE_COST[island.terrain[tileIndex(island.size, tile.x, tile.y)]!]!;
  return Number.isFinite(cost) ? cost : 1;
}
