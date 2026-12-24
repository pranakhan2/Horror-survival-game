/**
 * Routes the road network and footpaths, then grades the land so that roads,
 * building plots and shores join up gently.
 */
import { GridPoint, distance } from '../core/grid';
import { findPath } from '../core/pathfinding';
import type { Rng } from '../core/rng';
import { MAP_SIZE, Site, SiteKind, Terrain } from '../world/types';
import { doorstep } from './buildings';
import { IslandDraft, ORTHOGONAL_STEPS, expandRect, forEachTile } from './draft';
import { NoiseField } from './noise';

/** What a route is surfaced with. */
export type RouteSurface = Terrain.Road | Terrain.Path;

/** Cost for a new route to enter each terrain. Existing roads are cheap, so routes merge. */
const ROUTE_COST: Record<Terrain, number> = {
  [Terrain.DeepWater]: Infinity, [Terrain.ShallowWater]: 14, [Terrain.Beach]: 4.5, [Terrain.Grass]: 3,
  [Terrain.Forest]: 3.6, [Terrain.Marsh]: 9, [Terrain.Rock]: 4, [Terrain.Cliff]: 40, [Terrain.Road]: 1,
  [Terrain.Path]: 1.4, [Terrain.Farmland]: 9, [Terrain.Planks]: 1, [Terrain.Floor]: Infinity,
};
const SLOPE_COST = 7;
const CLAIMED_GROUND_COST = 10;
const SHORELINE_COST = 5;
/** Random cost that makes routes wander instead of running straight. */
const WANDER_COST = 3;
/** The search revisits tiles as it finds cheaper ways in, so it needs well over one expansion per tile. */
export const MAXIMUM_ROUTE_EXPANSIONS = MAP_SIZE * MAP_SIZE * 10;
/** Causeway height where a route crosses a marsh pool. */
const CAUSEWAY_ELEVATION = 0.25;
/** A route that has left the network for this many tiles deserves a signpost where it rejoins. */
const JUNCTION_MINIMUM_SPUR = 6;

const MAIN_ROUTE: readonly SiteKind[] = ['ferry_dock', 'village', 'church', 'family_home'];
/** Sites whose traffic justified a proper road; the rest get footpaths. */
const SITES_WITH_ROADS: ReadonlySet<SiteKind> = new Set(['farm', 'radio_tower', 'quarry', 'lighthouse']);

/** Joins every site to the road network and every door to its site. */
export function layRoads(draft: IslandDraft, rng: Rng): void {
  const wander = new NoiseField(rng);
  const connected: Site[] = MAIN_ROUTE.map((kind) => draft.landmark(kind));
  for (let leg = 1; leg < connected.length; leg++) {
    layRoute(draft, wander, anchorOf(draft, connected[leg - 1]!), anchorOf(draft, connected[leg]!), Terrain.Road);
  }
  const village = draft.landmark('village');
  const remaining = draft.sites
    .filter((site) => !connected.includes(site))
    .sort((a, b) => distance(a.centre, village.centre) - distance(b.centre, village.centre));
  for (const site of remaining) {
    const nearest = connected.reduce((best, candidate) =>
      distance(candidate.centre, site.centre) < distance(best.centre, site.centre) ? candidate : best);
    const surface = SITES_WITH_ROADS.has(site.kind) ? Terrain.Road : Terrain.Path;
    layRoute(draft, wander, anchorOf(draft, site), anchorOf(draft, nearest), surface);
    connected.push(site);
  }
  for (const building of draft.buildings) {
    layRoute(draft, wander, doorstep(building), draft.siteAnchors[building.siteId]!, Terrain.Path);
  }
}

function anchorOf(draft: IslandDraft, site: Site): GridPoint {
  return draft.siteAnchors[site.id]!;
}

/** Finds and surfaces a route. Returns false when none exists. */
function layRoute(draft: IslandDraft, wander: NoiseField, from: GridPoint, to: GridPoint, surface: RouteSurface): boolean {
  // Costs are worked out once per tile, and only for tiles the search actually visits.
  const knownCosts = new Map<number, number>();
  const costOf = (x: number, y: number): number => {
    const tile = draft.index(x, y);
    const known = knownCosts.get(tile);
    if (known !== undefined) return known;
    const cost = routeCost(draft, wander, x, y);
    knownCosts.set(tile, cost);
    return cost;
  };
  const route = findPath(from, to, { size: draft.size, costOf, maxExpansions: MAXIMUM_ROUTE_EXPANSIONS });
  if (!route) return false;
  noteJunction(draft, route);
  surfaceRoute(draft, [from, ...route], surface);
  return true;
}

function routeCost(draft: IslandDraft, wander: NoiseField, x: number, y: number): number {
  const tile = draft.index(x, y);
  const terrain: Terrain = draft.terrain[tile]!;
  if (draft.buildingAt[tile] !== -1) return Infinity;
  if (terrain === Terrain.Planks && draft.blocked[tile] === 0) return ROUTE_COST[terrain];
  if (draft.insideCoast[tile] === 0) return Infinity;
  const isNaturalObstacle = terrain === Terrain.Cliff || terrain === Terrain.ShallowWater;
  if (draft.blocked[tile] === 1 && !isNaturalObstacle) return Infinity;
  if (terrain === Terrain.Road || terrain === Terrain.Path) return ROUTE_COST[terrain];

  const wandering = (wander.sample(x / 11, y / 11) + 1) * 0.5 * WANDER_COST;
  const claimed = draft.reserved[tile] === 1 ? CLAIMED_GROUND_COST : 0;
  const shoreline = draft.coastDistance[tile]! < 3 ? SHORELINE_COST : 0;
  return ROUTE_COST[terrain] + Math.max(0, wandering) + claimed + shoreline + steepness(draft, x, y) * SLOPE_COST;
}

function steepness(draft: IslandDraft, x: number, y: number): number {
  const height = draft.elevation[draft.index(x, y)]!;
  let steepest = 0;
  for (const step of ORTHOGONAL_STEPS) {
    if (!draft.isLand(x + step.x, y + step.y)) continue;
    steepest = Math.max(steepest, Math.abs(height - draft.elevation[draft.index(x + step.x, y + step.y)]!));
  }
  return steepest;
}

/** Remembers where a new spur meets the existing network, for a signpost. */
function noteJunction(draft: IslandDraft, route: readonly GridPoint[]): void {
  const meeting = route.findIndex(({ x, y }) => {
    const terrain = draft.terrainAt(x, y);
    return terrain === Terrain.Road || terrain === Terrain.Path;
  });
  if (meeting >= JUNCTION_MINIMUM_SPUR) draft.junctions.push(route[meeting]!);
}

/** Lays the surface along a route, filling corners so it can be walked without diagonal squeezes. */
export function surfaceRoute(draft: IslandDraft, route: readonly GridPoint[], surface: RouteSurface): void {
  route.forEach((tile, position) => {
    surfaceTile(draft, tile.x, tile.y, surface);
    const previous = route[position - 1];
    if (previous && previous.x !== tile.x && previous.y !== tile.y) surfaceTile(draft, previous.x, tile.y, surface);
    if (surface === Terrain.Road) widenRoad(draft, tile);
  });
}

function surfaceTile(draft: IslandDraft, x: number, y: number, surface: RouteSurface): void {
  const tile = draft.index(x, y);
  const terrain: Terrain = draft.terrain[tile]!;
  draft.keepClear(x, y);
  if (terrain === Terrain.Road || terrain === Terrain.Planks || draft.buildingAt[tile] !== -1) return;
  draft.unblock(x, y);
  const crossesWater = terrain === Terrain.ShallowWater;
  draft.terrain[tile] = crossesWater ? Terrain.Planks : surface;
  if (crossesWater) draft.elevation[tile] = CAUSEWAY_ELEVATION;
}

/** Makes a road two tiles wide where the ground beside it is free and easy. */
function widenRoad(draft: IslandDraft, tile: GridPoint): void {
  for (const [offsetX, offsetY] of [[1, 0], [0, 1], [1, 1]] as const) {
    const x = tile.x + offsetX;
    const y = tile.y + offsetY;
    if (draft.canPlaceObject(x, y) && draft.isUnclaimed(x, y)) surfaceTile(draft, x, y, Terrain.Road);
  }
}

// ---------------------------------------------------------------------------
// Grading
// ---------------------------------------------------------------------------

/** Lowest ground a building may stand on. */
const MINIMUM_BUILDING_ELEVATION = 0.35;
const MINIMUM_LAND_ELEVATION = 0.08;
const ROAD_SMOOTHING_PASSES = 8;
const SLOPE_RELAXING_PASSES = 60;
/** Walkable neighbours end up differing by about this much at most. */
const COMFORTABLE_STEP = 0.42;

/** Levels building ground, smooths roads, and eases any step too tall to stroll over. */
export function gradeLand(draft: IslandDraft): void {
  levelBuildingGround(draft);
  raiseSunkenLand(draft);
  smoothRoads(draft);
  relaxSteps(draft);
}

function levelBuildingGround(draft: IslandDraft): void {
  for (const building of draft.buildings) {
    const pad = expandRect(building.footprint, 1);
    let total = 0;
    forEachTile(pad, (x, y) => { total += draft.elevation[draft.index(x, y)]!; });
    const level = Math.max(MINIMUM_BUILDING_ELEVATION, total / (pad.w * pad.h));
    forEachTile(pad, (x, y) => { draft.elevation[draft.index(x, y)] = level; });
    forEachTile(building.footprint, (x, y) => { draft.heightLocked[draft.index(x, y)] = 1; });
  }
}

function raiseSunkenLand(draft: IslandDraft): void {
  for (let tile = 0; tile < draft.tileCount; tile++) {
    if (draft.insideCoast[tile] === 0 || draft.terrain[tile] === Terrain.ShallowWater) continue;
    draft.elevation[tile] = Math.max(MINIMUM_LAND_ELEVATION, draft.elevation[tile]!);
  }
}

function isRoute(terrain: number): boolean {
  return terrain === Terrain.Road || terrain === Terrain.Path;
}

function smoothRoads(draft: IslandDraft): void {
  for (let pass = 0; pass < ROAD_SMOOTHING_PASSES; pass++) {
    for (let y = 1; y < draft.size - 1; y++) {
      for (let x = 1; x < draft.size - 1; x++) {
        const tile = draft.index(x, y);
        if (!isRoute(draft.terrain[tile]!) || draft.heightLocked[tile] === 1) continue;
        draft.elevation[tile] = averageLandHeight(draft, x, y);
      }
    }
  }
}

function averageLandHeight(draft: IslandDraft, centreX: number, centreY: number): number {
  let total = 0;
  let count = 0;
  for (let y = centreY - 1; y <= centreY + 1; y++) {
    for (let x = centreX - 1; x <= centreX + 1; x++) {
      const tile = draft.index(x, y);
      if (draft.insideCoast[tile] === 0 || draft.terrain[tile] === Terrain.ShallowWater) continue;
      total += draft.elevation[tile]!;
      count++;
    }
  }
  return total / count;
}

/** Pulls neighbouring walkable tiles together until steps between them are comfortable. */
function relaxSteps(draft: IslandDraft): void {
  const canMove = (tile: number): boolean => draft.heightLocked[tile] === 0;
  const isWalkableLand = (tile: number): boolean => draft.terrain[tile] !== Terrain.Cliff
    && draft.terrain[tile] !== Terrain.DeepWater && draft.terrain[tile] !== Terrain.ShallowWater;
  for (let pass = 0; pass < SLOPE_RELAXING_PASSES; pass++) {
    let hasMoved = false;
    for (let y = 0; y < draft.size - 1; y++) {
      for (let x = 0; x < draft.size - 1; x++) {
        const tile = draft.index(x, y);
        if (!isWalkableLand(tile)) continue;
        for (const neighbour of [tile + 1, tile + draft.size]) {
          if (!isWalkableLand(neighbour)) continue;
          const step = draft.elevation[neighbour]! - draft.elevation[tile]!;
          const excess = Math.abs(step) - COMFORTABLE_STEP;
          if (excess <= 0 || (!canMove(tile) && !canMove(neighbour))) continue;
          const correction = Math.sign(step) * excess;
          const tileShare = !canMove(neighbour) ? 1 : !canMove(tile) ? 0 : 0.5;
          draft.elevation[tile]! += correction * tileShare;
          draft.elevation[neighbour]! -= correction * (1 - tileShare);
          hasMoved = true;
        }
      }
    }
    if (!hasMoved) return;
  }
}
