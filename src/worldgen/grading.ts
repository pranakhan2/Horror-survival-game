/**
 * Grades the finished layout: levels the ground under buildings, smooths roads, and eases
 * any step too tall to stroll over.
 */
import { Terrain } from '../world/types';
import { IslandDraft, expandRect, forEachTile } from './draft';

/** Lowest ground a building may stand on. */
const MINIMUM_BUILDING_ELEVATION = 0.35;
const MINIMUM_LAND_ELEVATION = 0.08;
const ROAD_SMOOTHING_PASSES = 14;
const SLOPE_RELAXING_PASSES = 60;
/** Walkable neighbours end up differing by about this much at most. */
const COMFORTABLE_STEP = 0.42;

/** Levels building ground, smooths roads and relaxes steep steps, in that order. */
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
    forEachTile(pad, (x, y) => {
      if (draft.heightLocked[draft.index(x, y)] === 0) draft.elevation[draft.index(x, y)] = level;
    });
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
  return terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Pavement;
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
  const { elevation, heightLocked } = draft;
  const pairs = listWalkablePairs(draft);
  for (let pass = 0; pass < SLOPE_RELAXING_PASSES; pass++) {
    let hasMoved = false;
    for (let position = 0; position < pairs.length; position += 2) {
      const tile = pairs[position]!;
      const neighbour = pairs[position + 1]!;
      const step = elevation[neighbour]! - elevation[tile]!;
      const excess = Math.abs(step) - COMFORTABLE_STEP;
      if (excess <= 0) continue;
      const correction = Math.sign(step) * excess;
      const tileShare = heightLocked[neighbour] === 1 ? 1 : heightLocked[tile] === 1 ? 0 : 0.5;
      elevation[tile]! += correction * tileShare;
      elevation[neighbour]! -= correction * (1 - tileShare);
      hasMoved = true;
    }
    if (!hasMoved) return;
  }
}

/** Neighbouring tiles that can both be walked on and are not both fixed in height, flattened two by two. */
function listWalkablePairs(draft: IslandDraft): number[] {
  const { terrain, heightLocked, size } = draft;
  const isWalkableLand = (tile: number): boolean => terrain[tile] !== Terrain.Cliff
    && terrain[tile] !== Terrain.DeepWater && terrain[tile] !== Terrain.ShallowWater;
  const pairs: number[] = [];
  const consider = (tile: number, neighbour: number): void => {
    const canMove = heightLocked[tile] === 0 || heightLocked[neighbour] === 0;
    if (canMove && isWalkableLand(neighbour)) pairs.push(tile, neighbour);
  };
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      const tile = draft.index(x, y);
      if (!isWalkableLand(tile)) continue;
      consider(tile, tile + 1);
      consider(tile, tile + size);
    }
  }
  return pairs;
}
