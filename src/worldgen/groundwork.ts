/**
 * Shared groundwork for laying out sites: levelling and clearing land, and finding room
 * for the buildings a place cannot do without.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rect } from '../core/grid';
import type { Rng } from '../core/rng';
import { Building, MAP_SIZE, Site, Terrain } from '../world/types';
import { BuildingRequest, BuildingSearch, buildNear, plannedRequest } from './buildings';
import { IslandDraft, forEachTile, forEachTileInCircle, rectAround } from './draft';
import type { FloorPlan } from './floorPlans';
import { smoothstep } from './noise';

/** A fenced or walled outline to be drawn once roads exist, so that roads become gates. */
export interface Enclosure {
  siteId: number;
  outline: Rect;
  barrier: 'fence' | 'stone_wall';
}

/** Everything the layout of one site needs. */
export interface LayoutContext {
  draft: IslandDraft;
  site: Site;
  rng: Rng;
  enclosures: Enclosure[];
}

/** Eases a site's ground towards one height so buildings and paths sit well. */
export function levelGround(draft: IslandDraft, site: Site): void {
  const fullStrength = 0.85;
  const isShoreProof = (tile: number): boolean => draft.coastDistance[tile]! >= 3;
  let heightSum = 0;
  let tileCount = 0;
  forEachTileInCircle(site.centre, site.radius, (x, y) => {
    if (!draft.isLand(x, y) || !isShoreProof(draft.index(x, y))) return;
    heightSum += draft.elevation[draft.index(x, y)]!;
    tileCount++;
  });
  if (tileCount === 0) return;
  const target = Math.max(0.35, heightSum / tileCount);
  forEachTileInCircle(site.centre, site.radius * 1.5, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const tile = draft.index(x, y);
    if (!isShoreProof(tile)) return;
    const nearness = 1 - smoothstep(site.radius * 0.65, site.radius * 1.5, distance(site.centre, { x, y }));
    const awayFromSea = smoothstep(2, 6, draft.coastDistance[tile]!);
    draft.elevation[tile]! += (target - draft.elevation[tile]!) * nearness * awayFromSea * fullStrength;
  });
}

/** Turns wild terrain within a ragged circle into buildable meadow (or another ground type). */
export function clearGround(
  draft: IslandDraft, rng: Rng, centre: GridPoint, radius: number,
  ground: Terrain = Terrain.Grass, keep: readonly Terrain[] = [Terrain.Beach],
): void {
  const raggedness = 1.5;
  forEachTileInCircle(centre, radius + raggedness, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const isRaggedEdge = distance(centre, { x, y }) > radius - raggedness;
    if (isRaggedEdge && rng.chance(0.5)) return;
    const tile = draft.index(x, y);
    const terrain: Terrain = draft.terrain[tile]!;
    if (keep.includes(terrain) || terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Planks) return;
    if (draft.buildingAt[tile] !== -1) return;
    draft.terrain[tile] = ground;
    const isBareCliffOrPool = terrain === Terrain.Cliff || terrain === Terrain.ShallowWater;
    if (isBareCliffOrPool) draft.unblock(x, y);
  });
}

/** Raises a low, broad rise under a site that ought to stand on high ground. */
export function raiseKnoll(draft: IslandDraft, centre: GridPoint, flatRadius: number): void {
  const knollHeight = 3;
  const slope = 0.3;
  const reach = flatRadius + knollHeight / slope;
  forEachTileInCircle(centre, reach, (x, y) => {
    if (!draft.isLand(x, y)) return;
    const tile = draft.index(x, y);
    const downhill = Math.max(0, distance(centre, { x, y }) - flatRadius) * slope;
    const height = Math.min(knollHeight - downhill, draft.coastDistance[tile]! * slope);
    if (height <= draft.elevation[tile]! || draft.heightLocked[tile] === 1) return;
    draft.elevation[tile] = height;
    const wasWet = draft.terrain[tile] === Terrain.Marsh || draft.terrain[tile] === Terrain.ShallowWater;
    if (!wasWet || height < 0.6) return;
    draft.terrain[tile] = Terrain.Grass;
    draft.unblock(x, y);
  });
}

export function setAnchor(draft: IslandDraft, site: Site, tile: GridPoint): void {
  draft.siteAnchors[site.id] = tile;
  draft.keepClear(tile.x, tile.y);
}

/** Builds with a fallback to a smaller size, so essential buildings nearly always fit. */
export function buildEssential(
  context: LayoutContext, request: BuildingRequest, faceTowards: GridPoint, preferredDistance: number,
): Building | null {
  const { draft, site, rng } = context;
  const search = { centre: site.centre, searchRadius: site.radius, faceTowards, preferredDistance };
  return buildNear(draft, rng, request, search)
    ?? buildNear(draft, rng, { ...request, width: 5, depth: 5 }, { ...search, searchRadius: site.radius + 4 });
}

/** What a planned building needs besides its plan. */
type BuildingDetails = Pick<BuildingRequest, 'kind' | 'keyItem' | 'ruined'>;

/** Builds to whichever of several floor plans finds room, tried in random order. */
export function buildFromPlans(
  context: LayoutContext, plans: readonly FloorPlan[], details: BuildingDetails, search: BuildingSearch,
): Building | null {
  const { draft, site, rng } = context;
  for (const plan of rng.shuffled(plans)) {
    const building = buildNear(draft, rng, plannedRequest(rng, plan, { ...details, siteId: site.id }), search);
    if (building) return building;
  }
  return null;
}

/** As `buildFromPlans`, somewhere on the site about `preferredDistance` from its centre. */
export function buildOnSite(
  context: LayoutContext, plans: readonly FloorPlan[], details: BuildingDetails, faceTowards: GridPoint, preferredDistance: number,
): Building | null {
  const { site } = context;
  return buildFromPlans(context, plans, details, { centre: site.centre, searchRadius: site.radius, faceTowards, preferredDistance });
}

/** Builds as close to the water as dry ground allows. Returns null when the whole shore is too rough. */
export function buildNearShore(context: LayoutContext, request: BuildingRequest): Building | null {
  const { draft, site, rng } = context;
  const waterline = 3;
  const attempts = 25;
  const shore: GridPoint[] = [];
  forEachTileInCircle(site.centre, site.radius, (x, y) => {
    if (draft.isUnclaimed(x, y) && draft.coastDistance[draft.index(x, y)]! <= waterline) shore.push({ x, y });
  });
  for (const centre of rng.shuffled(shore).slice(0, attempts)) {
    const building = buildNear(draft, rng, request, { centre, searchRadius: 6, faceTowards: site.centre, preferredDistance: 0 });
    if (building) return building;
  }
  return null;
}

/** Closest walkable, unblocked land tile to a point. */
export function nearestOpenTile(draft: IslandDraft, centre: GridPoint): GridPoint {
  for (let reach = 0; reach < MAP_SIZE; reach++) {
    let found: GridPoint | null = null;
    let foundInland = -1;
    forEachTile(rectAround(centre, reach * 2 + 1, reach * 2 + 1), (x, y) => {
      if (!draft.isOpenGround(x, y)) return;
      const inland = draft.coastDistance[draft.index(x, y)]!;
      if (inland > foundInland) {
        found = { x, y };
        foundInland = inland;
      }
    });
    if (found) return found;
  }
  return centre;
}

