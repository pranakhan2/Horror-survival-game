/**
 * Lays the road network: the trunk road from the pier through the town to the family
 * home, branch roads and footpaths to everywhere else. Heights are
 * smoothed afterwards, in grading.ts.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { Site, SiteKind, Terrain } from '../world/types';
import { doorstep } from './buildings';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTile } from './draft';
import { NoiseField } from './noise';
import { findStraightRoute } from './roadRouter';
import { MAIN_STREET_REACH } from './town';

/** What a route is surfaced with. Roads are two tiles wide, paths one. */
type RouteSurface = Terrain.Road | Terrain.Path;

/** Cost for a new route to enter each terrain. Existing roads are cheap, so routes merge. */
const ROUTE_COST: Record<Terrain, number> = {
  [Terrain.DeepWater]: Infinity, [Terrain.ShallowWater]: 16, [Terrain.Beach]: 5, [Terrain.Grass]: 3,
  [Terrain.Forest]: 3.4, [Terrain.Marsh]: 8, [Terrain.Rock]: 4, [Terrain.Cliff]: 40, [Terrain.Road]: 1,
  [Terrain.Path]: 2, [Terrain.Farmland]: 25, [Terrain.Planks]: 1, [Terrain.Floor]: Infinity, [Terrain.Pavement]: 25,
};
/** Least cost of breaking new ground, used to aim the search. */
const NEW_GROUND_COST = 3;
const ROAD_TURN_COST = 22;
const PATH_TURN_COST = 2;
const SLOPE_COST = 8;
const CLAIMED_GROUND_COST = 35;
const SHORELINE_COST = 8;
/** Random cost that makes footpaths wander. Roads ignore it and run straight. */
const WANDER_COST = 5;
/** The trunk road gives forbidding places this wide a berth. */
const FORBIDDING_RADIUS: Partial<Record<SiteKind, number>> = { ritual_site: 26, cemetery: 18, marsh_shrine: 16, shipwreck: 24 };
const FORBIDDING_COST = 30;
const SHORT_CUT_COST = 30;
/** Causeway height where a route crosses a marsh pool. */
const CAUSEWAY_ELEVATION = 0.25;
/** Branches longer than this get a signpost where they leave the network. */
const SIGNPOSTED_BRANCH_LENGTH = 6;

/** Sites whose traffic justified a proper road; the rest get footpaths. */
const SITES_WITH_ROADS: ReadonlySet<SiteKind> = new Set(['church', 'farm', 'radio_tower', 'fishing_camp', 'lighthouse']);

/** Joins every site to the road network and every door to its site. Returns false if the trunk road cannot be built. */
export function layRoads(draft: IslandDraft, rng: Rng): boolean {
  const layer = new RoadLayer(draft, new NoiseField(rng));
  if (!layer.layTrunkRoad()) return false;
  const village = draft.landmark('village');
  const branches = draft.sites
    .filter((site) => !['ferry_dock', 'village', 'family_home'].includes(site.kind))
    .sort((a, b) => branchPriority(a, village) - branchPriority(b, village));
  for (const site of branches) {
    const anchor = draft.siteAnchors[site.id]!;
    if (SITES_WITH_ROADS.has(site.kind)) layer.layBranch(clearBlockAt(draft, anchor), Terrain.Road);
    else layer.layBranch(anchor, Terrain.Path);
  }
  for (const building of draft.buildings) layer.layDoorPath(doorstep(building));
  return true;
}

/** Roads are laid before paths, and near ones before far ones, so that later routes can join them. */
function branchPriority(site: Site, village: Site): number {
  const pathPenalty = 1000;
  return distance(site.centre, village.centre) + (SITES_WITH_ROADS.has(site.kind) ? 0 : pathPenalty);
}

class RoadLayer {
  constructor(private readonly draft: IslandDraft, private readonly wander: NoiseField) {}

  /** Pier to Main Street, and Main Street to the family home's gate. */
  layTrunkRoad(): boolean {
    const { draft } = this;
    const { frame } = draft.town!;
    const landingEnd = blockCorner(frame.tile(-MAIN_STREET_REACH - 2, 0), frame.tile(-MAIN_STREET_REACH - 1, 1));
    const churchEnd = blockCorner(frame.tile(MAIN_STREET_REACH + 2, 0), frame.tile(MAIN_STREET_REACH + 3, 1));
    const toTown = this.findTrunkRoute(draft.pierRoadCorner, landingEnd);
    if (!toTown) return false;
    this.surfaceRoute(toTown, Terrain.Road);
    draft.dockRoad = toTown;
    const toHome = this.findTrunkRoute(draft.homeGateCorner, churchEnd);
    if (!toHome) return false;
    this.surfaceRoute(toHome, Terrain.Road);
    draft.junctions.push(landingEnd, churchEnd);
    return true;
  }

  /** Runs a road or path from a point to wherever it first meets the network. */
  layBranch(from: GridPoint, surface: RouteSurface): void {
    if (this.meetsNetwork(from.x, from.y, surface)) return;
    const route = this.findRoute(from, surface, this.estimateToNetwork(surface), (x, y) => this.meetsNetwork(x, y, surface));
    if (!route) return;
    if (route.length > SIGNPOSTED_BRANCH_LENGTH) this.draft.junctions.push(route[route.length - 1]!);
    this.surfaceRoute(route, surface);
  }

  /** Joins a doorstep to the path or street it almost always already stands beside. */
  layDoorPath(from: GridPoint): void {
    const route = this.findRoute(from, Terrain.Path, () => 0, (x, y) => this.meetsNetwork(x, y, Terrain.Path));
    if (route) this.surfaceRoute(route, Terrain.Path);
  }

  private findTrunkRoute(start: GridPoint, end: GridPoint): GridPoint[] | null {
    const estimate = (x: number, y: number): number => (Math.abs(x - end.x) + Math.abs(y - end.y)) * NEW_GROUND_COST;
    return this.findRoute(start, Terrain.Road, estimate, (x, y) => x === end.x && y === end.y, true);
  }

  private findRoute(
    start: GridPoint, surface: RouteSurface, estimateRemaining: (x: number, y: number) => number,
    isFinished: (x: number, y: number) => boolean, isTrunk = false,
  ): GridPoint[] | null {
    const { draft } = this;
    const unknown = -1;
    const knownCosts = new Float32Array(draft.tileCount).fill(unknown);
    const tileCost = (x: number, y: number): number => {
      if (!draft.contains(x, y)) return Infinity;
      const tile = draft.index(x, y);
      if (knownCosts[tile] === unknown) {
        knownCosts[tile] = this.groundCost(x, y, surface) + (isTrunk ? this.forbiddingCost(x, y) + this.shortCutCost(x, y) : 0);
      }
      return knownCosts[tile]!;
    };
    const roadCost = (x: number, y: number): number =>
      (tileCost(x, y) + tileCost(x + 1, y) + tileCost(x, y + 1) + tileCost(x + 1, y + 1)) / 4;
    return findStraightRoute({
      size: draft.size,
      start,
      costOf: surface === Terrain.Road ? roadCost : tileCost,
      turnCost: surface === Terrain.Road ? ROAD_TURN_COST : PATH_TURN_COST,
      estimateRemaining,
      isFinished,
    });
  }

  /** Lowest possible cost from each tile to the network, from the step count to its nearest part. */
  private estimateToNetwork(surface: RouteSurface): (x: number, y: number) => number {
    const { draft } = this;
    const { size } = draft;
    const steps = new Uint16Array(draft.tileCount);
    const farAway = size * 2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const tile = draft.index(x, y);
        if (this.meetsNetwork(x, y, surface)) continue;
        steps[tile] = Math.min(farAway, x > 0 ? steps[tile - 1]! + 1 : farAway, y > 0 ? steps[tile - size]! + 1 : farAway);
      }
    }
    for (let y = size - 1; y >= 0; y--) {
      for (let x = size - 1; x >= 0; x--) {
        const tile = draft.index(x, y);
        if (x < size - 1) steps[tile] = Math.min(steps[tile]!, steps[tile + 1]! + 1);
        if (y < size - 1) steps[tile] = Math.min(steps[tile]!, steps[tile + size]! + 1);
      }
    }
    return (x, y) => steps[draft.index(x, y)]! * NEW_GROUND_COST;
  }

  /** True when a route standing here has joined an existing road (or, for paths, any made surface). */
  private meetsNetwork(x: number, y: number, surface: RouteSurface): boolean {
    const { draft } = this;
    if (surface === Terrain.Path) {
      const terrain = draft.terrainAt(x, y);
      return terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Pavement;
    }
    if (x + 1 >= draft.size || y + 1 >= draft.size) return false;
    const { terrain, size } = draft;
    const tile = draft.index(x, y);
    const countIfRoad = (position: number): number => (terrain[position] === Terrain.Road ? 1 : 0);
    // Half the road's block must meet, so the junction is as wide as the road.
    return countIfRoad(tile) + countIfRoad(tile + 1) + countIfRoad(tile + size) + countIfRoad(tile + size + 1) >= 2;
  }

  private groundCost(x: number, y: number, surface: RouteSurface): number {
    const { draft } = this;
    const tile = draft.index(x, y);
    const terrain: Terrain = draft.terrain[tile]!;
    if (draft.buildingAt[tile] !== -1 || draft.insideCoast[tile] === 0) return Infinity;
    const isNaturalObstacle = terrain === Terrain.Cliff || terrain === Terrain.ShallowWater;
    if (draft.blocked[tile] === 1 && !isNaturalObstacle) return Infinity;
    if (terrain === Terrain.Road || terrain === Terrain.Path) return ROUTE_COST[terrain];
    const wandering = surface === Terrain.Path ? Math.max(0, this.wander.sample(x / 9, y / 9) + 0.4) * WANDER_COST : 0;
    const claimed = draft.reserved[tile] === 1 ? CLAIMED_GROUND_COST : 0;
    const shoreline = draft.coastDistance[tile]! < 3 ? SHORELINE_COST : 0;
    return ROUTE_COST[terrain] + wandering + claimed + shoreline + steepness(draft, x, y) * SLOPE_COST;
  }

  /** Keeps the trunk road from slipping into town by a side street: it must arrive and leave by Main Street. */
  private shortCutCost(x: number, y: number): number {
    return this.draft.terrainAt(x, y) === Terrain.Road ? SHORT_CUT_COST : 0;
  }

  private forbiddingCost(x: number, y: number): number {
    const isForbidding = this.draft.sites.some((site) => {
      const radius = FORBIDDING_RADIUS[site.kind];
      return radius !== undefined && distance(site.centre, { x, y }) < radius;
    });
    return isForbidding ? FORBIDDING_COST : 0;
  }

  private surfaceRoute(route: readonly GridPoint[], surface: RouteSurface): void {
    route.forEach((tile, position) => {
      if (surface === Terrain.Path) {
        surfaceTile(this.draft, tile.x, tile.y, surface);
        return;
      }
      forEachTile({ ...tile, w: 2, h: 2 }, (x, y) => surfaceTile(this.draft, x, y, surface));
      const before = route[position - 1];
      const after = route[position + 1];
      if (before && after) this.easeBend(before, tile, after);
    });
  }

  /** Fills the inside corner of a turn, so roads bend instead of breaking at right angles. */
  private easeBend(before: GridPoint, corner: GridPoint, after: GridPoint): void {
    const isStraight = before.x + after.x === corner.x * 2 && before.y + after.y === corner.y * 2;
    if (isStraight) return;
    const inwardX = before.x + after.x - corner.x * 2;
    const inwardY = before.y + after.y - corner.y * 2;
    const x = inwardX > 0 ? corner.x + 2 : corner.x - 1;
    const y = inwardY > 0 ? corner.y + 2 : corner.y - 1;
    if (this.draft.canPlaceObject(x, y) && this.draft.isUnclaimed(x, y)) surfaceTile(this.draft, x, y, Terrain.Road);
  }
}

/** The corner of a 2x2 block that includes a tile and, if possible, nothing solid. */
function clearBlockAt(draft: IslandDraft, { x, y }: GridPoint): GridPoint {
  const corners: GridPoint[] = [{ x, y }, { x: x - 1, y }, { x, y: y - 1 }, { x: x - 1, y: y - 1 }];
  const isClear = (corner: GridPoint): boolean => [0, 1].every((dy) => [0, 1].every((dx) =>
    draft.isOpenGround(corner.x + dx, corner.y + dy)));
  return corners.find(isClear) ?? { x, y };
}

/** The north-west tile of the 2x2 block spanned by two opposite tiles. */
export function blockCorner(a: GridPoint, b: GridPoint): GridPoint {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y) };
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

function surfaceTile(draft: IslandDraft, x: number, y: number, surface: RouteSurface): void {
  const tile = draft.index(x, y);
  const terrain: Terrain = draft.terrain[tile]!;
  if (draft.buildingAt[tile] !== -1) return;
  draft.keepClear(x, y);
  if (terrain === Terrain.Road || terrain === Terrain.Planks) return;
  if (surface === Terrain.Path && terrain === Terrain.Pavement) return;
  draft.unblock(x, y);
  const crossesWater = terrain === Terrain.ShallowWater;
  // Footpaths cross pools on boards; roads on an earth causeway.
  draft.terrain[tile] = crossesWater && surface === Terrain.Path ? Terrain.Planks : surface;
  if (crossesWater) draft.elevation[tile] = CAUSEWAY_ELEVATION;
}

