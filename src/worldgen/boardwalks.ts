/**
 * Lays the reed cutters' boardwalks: planks from one dry hummock to the next through the
 * marsh about the inmost shrine, with the ground between them mostly drowned. Some walks
 * lead round, some to nothing but a last dry hummock where somebody left something.
 */
import { GridPoint, distance } from '../core/grid';
import { findPath } from '../core/pathfinding';
import type { Rng } from '../core/rng';
import { Terrain } from '../world/types';
import { doorstep } from './buildings';
import { innermostShrine } from './chapters';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTileInCircle } from './draft';
import { NoiseField } from './noise';
import { addOutdoorCurio } from './curios';
import { placeContainerAt, placeNoteAt } from './outdoorSpots';

/** How far from the shrine the walks reach. */
const NETWORK_RADIUS = 27;
const MINIMUM_HUMMOCKS = 9;
const MAXIMUM_HUMMOCKS = 13;
const HUMMOCK_SPACING = 7;
const HUMMOCK_RADIUS = 1.5;
/** Extra walks that join two hummocks already reached, so that the network has loops. */
const LOOP_COUNT = 2;
const PLACEMENT_ATTEMPTS = 700;
const PLANK_ELEVATION = 0.25;
const HUMMOCK_ELEVATION = 0.35;
const POOL_ELEVATION = -0.25;
/** Ground within this many tiles of a walk stays above water, so that a careless step is only a wet one. */
const DRY_MARGIN = 1.5;
/** Noise above this is drowned. Lower drowns more. */
const DROWNED_ABOVE = -0.22;

/** Builds the walks, drowns the ground between them, and notes where the dead ends are. */
export function layBoardwalks(draft: IslandDraft, rng: Rng): void {
  const shrine = innermostShrine(draft);
  const hummocks = chooseHummocks(draft, rng, shrine.centre);
  const starts = [draft.siteAnchors[shrine.id]!, ...draft.buildings.filter((building) => building.siteId === shrine.id).map(doorstep)];
  const joined: GridPoint[] = [...starts];
  const walksAt = new Map<GridPoint, number>();
  const countWalk = (hummock: GridPoint): void => { walksAt.set(hummock, (walksAt.get(hummock) ?? 0) + 1); };

  const waiting = [...hummocks].sort((a, b) => distance(a, shrine.centre) - distance(b, shrine.centre));
  for (const hummock of waiting) {
    const nearest = joined.reduce((best, tile) => (distance(tile, hummock) < distance(best, hummock) ? tile : best));
    if (!layWalk(draft, hummock, nearest)) continue;
    raiseHummock(draft, hummock);
    countWalk(hummock);
    countWalk(nearest);
    joined.push(hummock);
  }
  const reached = hummocks.filter((hummock) => joined.includes(hummock));
  for (let loop = 0; loop < LOOP_COUNT && reached.length > 2; loop++) {
    const [from, ...others] = rng.shuffled(reached);
    const to = others.sort((a, b) => distance(a, from!) - distance(b, from!))[1]!;
    if (!layWalk(draft, from!, to)) continue;
    countWalk(from!);
    countWalk(to);
  }
  draft.boardwalkEnds.push(...rng.shuffled(reached.filter((hummock) => walksAt.get(hummock) === 1)));
  drownGround(draft, new NoiseField(rng), shrine.centre);
}

/** Puts something at each dead end worth the walk: by turns a cache, a curio and a paper. */
export function furnishBoardwalkEnds(draft: IslandDraft, rng: Rng): void {
  const shrine = innermostShrine(draft);
  draft.boardwalkEnds.forEach((tile, position) => {
    if (!draft.canPlaceObject(tile.x, tile.y)) return;
    const rotation = rng.int(0, 3) * (Math.PI / 2);
    if (position % 3 === 0) placeContainerAt(draft, tile, shrine, rng.pick(['chest', 'crate', 'corpse']), rng.pick(['cult_cache', 'fishing']), rotation);
    else if (position % 3 === 1) addOutdoorCurio(draft, rng, shrine, tile, rng.pick(['idol', 'cairn', 'altar_niche']));
    else placeNoteAt(draft, tile, shrine, 'cult', rotation);
  });
}

function chooseHummocks(draft: IslandDraft, rng: Rng, centre: GridPoint): GridPoint[] {
  const wantedCount = rng.int(MINIMUM_HUMMOCKS, MAXIMUM_HUMMOCKS);
  const hummocks: GridPoint[] = [];
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS && hummocks.length < wantedCount; attempt++) {
    const tile = { x: centre.x + rng.int(-NETWORK_RADIUS, NETWORK_RADIUS), y: centre.y + rng.int(-NETWORK_RADIUS, NETWORK_RADIUS) };
    if (distance(tile, centre) > NETWORK_RADIUS || !isWetGround(draft, tile)) continue;
    if (hummocks.some((other) => distance(other, tile) < HUMMOCK_SPACING)) continue;
    let isFree = true;
    forEachTileInCircle(tile, HUMMOCK_RADIUS + 1, (x, y) => { if (!draft.isUnclaimed(x, y)) isFree = false; });
    if (isFree) hummocks.push(tile);
  }
  return hummocks;
}

function isWetGround(draft: IslandDraft, { x, y }: GridPoint): boolean {
  const terrain = draft.terrainAt(x, y);
  return draft.isLand(x, y) && (terrain === Terrain.Marsh || terrain === Terrain.ShallowWater);
}

/** Runs planks between two points, straight where it can, using walks that are already there. */
function layWalk(draft: IslandDraft, from: GridPoint, to: GridPoint): boolean {
  const route = findPath(from, to, {
    size: draft.size,
    allowDiagonals: false,
    costOf: (x, y) => {
      if (!draft.isLand(x, y) || draft.buildingAt[draft.index(x, y)] !== -1) return Infinity;
      const terrain = draft.terrainAt(x, y);
      const isTrodden = terrain === Terrain.Path || terrain === Terrain.Planks || terrain === Terrain.Road;
      if (isTrodden) return 1;
      const isSolid = draft.blocked[draft.index(x, y)] === 1 && terrain !== Terrain.ShallowWater;
      if (isSolid) return Infinity;
      return draft.reserved[draft.index(x, y)] === 1 ? 6 : 2;
    },
  });
  if (!route) return false;
  for (const { x, y } of [from, ...route]) {
    draft.keepClear(x, y);
    if (!isWetGround(draft, { x, y })) continue;
    const tile = draft.index(x, y);
    draft.terrain[tile] = Terrain.Planks;
    draft.elevation[tile] = PLANK_ELEVATION;
    draft.unblock(x, y);
  }
  return true;
}

/** A little island of grass. Its middle is left for whatever was put there. */
function raiseHummock(draft: IslandDraft, centre: GridPoint): void {
  forEachTileInCircle(centre, HUMMOCK_RADIUS, (x, y) => {
    const tile = draft.index(x, y);
    const isMiddle = x === centre.x && y === centre.y;
    if (draft.terrain[tile] === Terrain.Planks && !isMiddle) return;
    draft.terrain[tile] = Terrain.Grass;
    draft.elevation[tile] = HUMMOCK_ELEVATION;
    draft.unblock(x, y);
    if (isMiddle) draft.keepWalkable[tile] = 0;
  });
}

/** Floods the marsh in patches, leaving a margin beside everything that is walked on or built. */
function drownGround(draft: IslandDraft, depths: NoiseField, centre: GridPoint): void {
  const drowned: GridPoint[] = [];
  forEachTileInCircle(centre, NETWORK_RADIUS, (x, y) => {
    if (!draft.isUnclaimed(x, y) || draft.terrainAt(x, y) !== Terrain.Marsh) return;
    if (depths.sample(x / 5, y / 5) < DROWNED_ABOVE) return;
    let isBesideWalk = false;
    forEachTileInCircle({ x, y }, DRY_MARGIN, (nearX, nearY) => {
      if (!draft.contains(nearX, nearY)) return;
      const near = draft.index(nearX, nearY);
      const isUsed = draft.keepWalkable[near] === 1 || draft.reserved[near] === 1 || draft.terrain[near] === Terrain.Grass;
      if (isUsed) isBesideWalk = true;
    });
    if (!isBesideWalk) drowned.push({ x, y });
  });
  for (const { x, y } of drowned) {
    const tile = draft.index(x, y);
    draft.terrain[tile] = Terrain.ShallowWater;
    draft.elevation[tile] = POOL_ELEVATION;
  }
  // As elsewhere in the marsh, one can wade at a pool's edge but not across it.
  for (const { x, y } of drowned) {
    const isEdge = ORTHOGONAL_STEPS.some((step) => draft.terrainAt(x + step.x, y + step.y) === Terrain.Marsh);
    if (!isEdge) draft.block(x, y);
  }
}
