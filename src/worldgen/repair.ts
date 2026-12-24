/**
 * Keeps the island walkable: finds everywhere the player can get to on foot, and cuts
 * a way through to anything important that scenery or cliffs have shut off.
 */
import { GridPoint, tileIndex } from '../core/grid';
import { findPath } from '../core/pathfinding';
import { Prop, PropKind, Terrain } from '../world/types';
import { doorstep } from './buildings';
import { MAXIMUM_ROUTE_EXPANSIONS } from './roads';
import { IslandDraft, ORTHOGONAL_STEPS } from './draft';

/** Scenery that may be removed to open a path. Anything else that blocks stays. */
const REMOVABLE_PROPS: ReadonlySet<PropKind> = new Set([
  'pine', 'oak', 'birch', 'dead_tree', 'boulder', 'fence', 'stone_wall', 'gravestone', 'cross_grave', 'hay_bale',
  'woodpile', 'lamppost', 'bench', 'signpost', 'fallen_log', 'cart',
]);
const CLEARING_COST = 8;
const CUTTING_COST = 40;

/**
 * Marks every tile that can be reached on foot from `start`. Doors count as open, whether
 * or not they are locked. Diagonal steps may not cut corners, so orthogonal flooding is exact.
 */
export function findReachableTiles(blocked: Uint8Array, size: number, start: GridPoint): Uint8Array {
  const reachable = new Uint8Array(size * size);
  const startTile = tileIndex(size, start.x, start.y);
  const queue = [startTile];
  reachable[startTile] = 1;
  while (queue.length > 0) {
    const tile = queue.pop()!;
    const x = tile % size;
    const neighbours = [tile - size, tile + size, x > 0 ? tile - 1 : -1, x < size - 1 ? tile + 1 : -1];
    for (const next of neighbours) {
      if (next < 0 || next >= blocked.length || reachable[next] === 1 || blocked[next] === 1) continue;
      reachable[next] = 1;
      queue.push(next);
    }
  }
  return reachable;
}

/** True when a reachable tile lies directly beside the given one. */
export function hasReachableNeighbour(reachable: Uint8Array, size: number, tile: GridPoint): boolean {
  return ORTHOGONAL_STEPS.some((step) => reachable[tileIndex(size, tile.x + step.x, tile.y + step.y)] === 1);
}

/** Opens a way to every site, doorstep, build plot and outdoor interactable that is cut off. */
export function repairAccess(draft: IslandDraft, start: GridPoint): void {
  const walkTargets: GridPoint[] = [
    ...draft.siteAnchors,
    ...draft.buildings.map(doorstep),
    ...draft.buildPlots.map((plot) => plot.tile),
  ];
  let reachable = findReachableTiles(draft.blocked, draft.size, start);
  for (const target of walkTargets) {
    if (reachable[draft.index(target.x, target.y)] === 1) continue;
    if (openWay(draft, start, target)) reachable = findReachableTiles(draft.blocked, draft.size, start);
  }
  for (const spot of draft.interactables) {
    if (spot.buildingId !== null || hasReachableNeighbour(reachable, draft.size, spot.tile)) continue;
    if (openWay(draft, start, spot.tile)) reachable = findReachableTiles(draft.blocked, draft.size, start);
  }
}

/** Clears scenery and cuts cliffs along the easiest line to `target`. The target tile itself is left alone. */
function openWay(draft: IslandDraft, from: GridPoint, target: GridPoint): boolean {
  const removable = new Set<number>();
  for (const prop of draft.props) {
    if (REMOVABLE_PROPS.has(prop.kind)) removable.add(tileOfProp(draft, prop));
  }
  const targetTile = draft.index(target.x, target.y);
  const route = findPath(from, target, {
    size: draft.size,
    allowDiagonals: false,
    maxExpansions: MAXIMUM_ROUTE_EXPANSIONS,
    costOf: (x, y) => {
      const tile = draft.index(x, y);
      if (draft.blocked[tile] === 0 || tile === targetTile) return 1;
      if (draft.buildingAt[tile] !== -1 || draft.insideCoast[tile] === 0) return Infinity;
      if (isNaturalObstacle(draft, tile)) return CUTTING_COST;
      return removable.has(tile) ? CLEARING_COST : Infinity;
    },
  });
  if (!route) return false;

  const cleared = new Set<number>();
  for (const { x, y } of route) {
    const tile = draft.index(x, y);
    if (draft.blocked[tile] === 0 || (tile === targetTile && !removable.has(tile))) continue;
    if (isNaturalObstacle(draft, tile)) draft.terrain[tile] = Terrain.Path;
    draft.unblock(x, y);
    draft.keepClear(x, y);
    cleared.add(tile);
  }
  draft.props = draft.props.filter((prop) => !REMOVABLE_PROPS.has(prop.kind) || !cleared.has(tileOfProp(draft, prop)));
  return true;
}

function isNaturalObstacle(draft: IslandDraft, tile: number): boolean {
  return draft.terrain[tile] === Terrain.Cliff || draft.terrain[tile] === Terrain.ShallowWater;
}

function tileOfProp(draft: IslandDraft, prop: Prop): number {
  return draft.index(Math.floor(prop.x), Math.floor(prop.y));
}
