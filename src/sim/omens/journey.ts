/**
 * How far along the way from the ferry to the uncle's house the player is, whichever
 * way he goes about it: measured by the walking distance still to go.
 */
import { GridPoint, NEIGHBOUR_STEPS, inBounds, tileIndex } from '../../core/grid';
import { IslandData, Terrain } from '../../world/types';

/** Distance of a tile from which the house cannot be walked to. */
const UNREACHABLE = 0xffff;
/** The way is measured as the road goes: each step off it counts for this many on it. */
const COST_OFF_ROAD = 3;
const ROADS: readonly Terrain[] = [Terrain.Road, Terrain.Path, Terrain.Pavement, Terrain.Planks];

const remembered = new WeakMap<IslandData, Uint16Array>();

/** For every tile, the way from it to the door of the house over ground that can be walked on. Fixed by the island. */
function waysToHouse(island: IslandData): Uint16Array {
  const known = remembered.get(island);
  if (known) return known;
  const ways = spreadFrom(island, island.buildings[island.familyHomeBuildingId]!.door);
  remembered.set(island, ways);
  return ways;
}

/** Works outwards one unit of cost at a time, so that every tile is settled at its least. */
function spreadFrom({ size, blocked, terrain }: IslandData, origin: GridPoint): Uint16Array {
  const ways = new Uint16Array(size * size).fill(UNREACHABLE);
  const start = tileIndex(size, origin.x, origin.y);
  ways[start] = 0;
  const reachedAt: number[][] = [[start]];
  for (let cost = 0; cost < reachedAt.length; cost++) {
    for (const index of reachedAt[cost] ?? []) {
      if (ways[index] !== cost) continue;
      const x = index % size;
      const y = Math.floor(index / size);
      for (const step of NEIGHBOUR_STEPS) {
        if (!inBounds(size, x + step.x, y + step.y)) continue;
        const beside = tileIndex(size, x + step.x, y + step.y);
        const total = cost + (ROADS.includes(terrain[beside]!) ? 1 : COST_OFF_ROAD);
        if (blocked[beside] || total >= ways[beside]!) continue;
        ways[beside] = total;
        (reachedAt[total] ??= []).push(beside);
      }
    }
  }
  return ways;
}

/** Tiles of road left to the door of the house, or null from somewhere cut off from it. */
export function tilesLeft(island: IslandData, tile: GridPoint): number | null {
  const way = waysToHouse(island)[tileIndex(island.size, tile.x, tile.y)]!;
  return way === UNREACHABLE ? null : way;
}

/** The share of the way covered, 0 at the ferry to 1 at the door. */
export function shareOfWay(island: IslandData, tile: GridPoint): number {
  const whole = tilesLeft(island, island.playerStart);
  const left = tilesLeft(island, tile);
  if (whole === null || whole === 0 || left === null) return 0;
  return Math.max(0, 1 - left / whole);
}
