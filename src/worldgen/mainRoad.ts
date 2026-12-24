/**
 * Traces the road the player follows on the first evening: from the pier, down Main
 * Street, to the family home. Creatures keep away from it, and the validator checks it.
 */
import { GridPoint, tileIndex } from '../core/grid';
import { findPath } from '../core/pathfinding';
import { Terrain } from '../world/types';

/** Footpaths link the gate to the door, but the search strongly prefers the road itself. */
const FOOTPATH_COST = 6;

/** The parts of an island this module looks at; both a draft and a finished island provide them. */
interface RoadMap {
  size: number;
  terrain: Uint8Array;
  blocked: Uint8Array;
}

/** Every tile of the way from `start` via `village` to `home`, or null when the road is broken. */
export function traceMainRoad(map: RoadMap, start: GridPoint, village: GridPoint, home: GridPoint): GridPoint[] | null {
  const costOf = (x: number, y: number): number => {
    const tile = tileIndex(map.size, x, y);
    if (map.blocked[tile] === 1) return Infinity;
    const terrain = map.terrain[tile];
    if (terrain === Terrain.Road || terrain === Terrain.Planks) return 1;
    return terrain === Terrain.Path ? FOOTPATH_COST : Infinity;
  };
  const toVillage = findPath(start, village, { size: map.size, costOf });
  const toHome = findPath(village, home, { size: map.size, costOf });
  return toVillage && toHome && [start, ...toVillage, ...toHome];
}

/** Marks every tile within `clearance` tiles of a route. */
export function markCorridor(size: number, route: readonly GridPoint[], clearance: number): Uint8Array {
  const corridor = new Uint8Array(size * size);
  const reach = Math.floor(clearance);
  for (const { x, y } of route) {
    for (let row = Math.max(0, y - reach); row <= Math.min(size - 1, y + reach); row++) {
      for (let column = Math.max(0, x - reach); column <= Math.min(size - 1, x + reach); column++) {
        if ((column - x) ** 2 + (row - y) ** 2 <= clearance * clearance) corridor[tileIndex(size, column, row)] = 1;
      }
    }
  }
  return corridor;
}
