/**
 * Grows the wild scenery: trees in clumps and clearings, undergrowth, reeds, and rocks.
 * Woods stay passable, and nothing solid is planted on ground that must stay clear.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import { PropKind, Terrain } from '../world/types';
import { IslandDraft, ORTHOGONAL_STEPS } from './draft';
import { BOULDER_SCALES } from './dressing';
import { NoiseField, clamp, smoothstep } from './noise';

/** Chance that a forest tile in the thick of a clump is filled by trees. */
const DENSEST_TREE_CHANCE = 0.5;
/** Dead trees and strange growths appear within this many tiles of the ritual site. */
const BLIGHT_RADIUS = 36;
/** Most props an island may hold, so that drawing it stays fast. */
export const MAXIMUM_PROPS = 13000;
/** Clutter that can be thinned without anyone missing it, the most expendable first. */
const EXPENDABLE_PROPS: readonly PropKind[] = ['tall_grass', 'reeds', 'rock', 'bush', 'mushrooms'];

interface GrowthConditions {
  tile: GridPoint;
  /** 0 in clearings .. 1 in thickets. */
  density: number;
  /** -1..1; low favours conifers, high favours broadleaf trees. */
  soil: number;
  /** 0..1; how far the ritual has poisoned the ground here. */
  blight: number;
}

/** Plants the whole island. */
export function growScenery(draft: IslandDraft, rng: Rng): void {
  const clumps = new NoiseField(rng);
  const soils = new NoiseField(rng);
  const ritualCentre = draft.landmark('ritual_site').centre;
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      if (!draft.isOpenGround(x, y)) continue;
      const tile = { x, y };
      const conditions: GrowthConditions = {
        tile,
        density: smoothstep(-0.55, 0.4, clumps.layered(x / 7, y / 7, 2)),
        soil: soils.sample(x / 19, y / 19),
        blight: clamp(1 - distance(tile, ritualCentre) / BLIGHT_RADIUS, 0, 1),
      };
      growTile(draft, rng, conditions);
    }
  }
}

function growTile(draft: IslandDraft, rng: Rng, conditions: GrowthConditions): void {
  const { tile, density, blight } = conditions;
  const canBeFilled = draft.canPlaceObject(tile.x, tile.y) && !isBesideRoute(draft, tile);
  switch (draft.terrainAt(tile.x, tile.y)) {
    case Terrain.Forest:
      if (canBeFilled && rng.chance(0.06 + density * (DENSEST_TREE_CHANCE - 0.06))) plantTrees(draft, rng, conditions);
      else growForestFloor(draft, rng, conditions);
      break;
    case Terrain.Grass:
      if (canBeFilled && draft.siteAt[draft.index(tile.x, tile.y)] === -1 && rng.chance(0.045 * density)) plantTrees(draft, rng, conditions);
      else if (rng.chance(0.18)) plantSmall(draft, rng, 'tall_grass', tile);
      else if (rng.chance(0.03)) plantSmall(draft, rng, 'bush', tile);
      else if (canBeFilled && rng.chance(0.006)) plantBoulder(draft, rng, tile);
      break;
    case Terrain.Marsh:
      if (canBeFilled && rng.chance(0.045)) plantTree(draft, rng, 'dead_tree', tile, tile.x + 0.5, tile.y + 0.5);
      else if (rng.chance(0.42)) plantSmall(draft, rng, 'reeds', tile);
      else if (rng.chance(0.12)) plantSmall(draft, rng, 'tall_grass', tile);
      break;
    case Terrain.ShallowWater:
      if (rng.chance(0.4)) plantSmall(draft, rng, 'reeds', tile);
      break;
    case Terrain.Rock:
      if (canBeFilled && rng.chance(0.05)) plantBoulder(draft, rng, tile);
      else if (rng.chance(0.12)) plantSmall(draft, rng, 'rock', tile);
      break;
    case Terrain.Beach:
      if (canBeFilled && rng.chance(0.02)) plantBoulder(draft, rng, tile);
      else if (rng.chance(0.07)) plantSmall(draft, rng, 'rock', tile);
      else if (rng.chance(0.012)) plantLowWood(draft, rng, 'fallen_log', tile);
      break;
  }
  const isOutdoorsAndClear = draft.isOpenGround(tile.x, tile.y) && draft.keepWalkable[draft.index(tile.x, tile.y)] === 0;
  if (isOutdoorsAndClear && rng.chance(blight * 0.07)) plantSmall(draft, rng, 'strange_growth', tile);
}

function growForestFloor(draft: IslandDraft, rng: Rng, { tile, density }: GrowthConditions): void {
  const undergrowth: readonly [PropKind, number][] = [
    ['bush', 0.07], ['tall_grass', 0.12 * (1.2 - density)], ['stump', 0.018], ['fallen_log', 0.014], ['mushrooms', 0.03 * density + 0.005],
    ['rock', 0.02],
  ];
  for (const [kind, likelihood] of undergrowth) {
    if (!rng.chance(likelihood)) continue;
    if (kind === 'stump' || kind === 'fallen_log') plantLowWood(draft, rng, kind, tile);
    else plantSmall(draft, rng, kind, tile);
    return;
  }
}

/** Fills a tile with one to three trees; thickets hold more. */
function plantTrees(draft: IslandDraft, rng: Rng, conditions: GrowthConditions): void {
  const { tile, density } = conditions;
  const treeCount = 1 + (rng.chance(0.3 + density * 0.7) ? 1 : 0) + (rng.chance(density * 0.75) ? 1 : 0);
  const firstAngle = rng.range(0, Math.PI * 2);
  const spread = treeCount === 1 ? 0.12 : 0.3;
  for (let tree = 0; tree < treeCount; tree++) {
    const angle = firstAngle + (tree / treeCount) * Math.PI * 2;
    const x = tile.x + 0.5 + Math.cos(angle) * spread;
    const y = tile.y + 0.5 + Math.sin(angle) * spread;
    plantTree(draft, rng, chooseTree(rng, conditions), tile, x, y);
  }
}

function chooseTree(rng: Rng, { soil, blight }: GrowthConditions): PropKind {
  if (rng.chance(0.05 + blight * 0.75)) return 'dead_tree';
  const broadleafShare = smoothstep(-0.15, 0.35, soil);
  if (!rng.chance(broadleafShare)) return 'pine';
  return rng.chance(0.6) ? 'oak' : 'birch';
}

function plantTree(draft: IslandDraft, rng: Rng, kind: PropKind, tile: GridPoint, x: number, y: number): void {
  draft.addProp(kind, x, y, { rotation: rng.range(0, Math.PI * 2), scale: rng.range(0.75, 1.3), variant: rng.int(0, 3) });
  draft.block(tile.x, tile.y, true);
}

function plantBoulder(draft: IslandDraft, rng: Rng, tile: GridPoint): void {
  const scale = rng.pick(BOULDER_SCALES);
  if (!draft.canPlaceSolidProp('boulder', tile, 0, scale)) return;
  draft.addSolidProp('boulder', tile, true, { rotation: rng.range(0, Math.PI * 2), scale, variant: rng.int(0, 3) });
}

/** Stumps and logs are low enough to see over but must be walked round. */
function plantLowWood(draft: IslandDraft, rng: Rng, kind: 'stump' | 'fallen_log', tile: GridPoint): void {
  if (!draft.canPlaceObject(tile.x, tile.y) || isBesideRoute(draft, tile)) return;
  draft.addSolidProp(kind, tile, false, { rotation: rng.range(0, Math.PI * 2), scale: rng.range(0.85, 1), variant: rng.int(0, 3) });
}

/** Plants something underfoot. Never on roads, doorsteps or build plots. */
function plantSmall(draft: IslandDraft, rng: Rng, kind: PropKind, tile: GridPoint): void {
  if (draft.keepWalkable[draft.index(tile.x, tile.y)] === 1) return;
  draft.addProp(kind, tile.x + rng.range(0.2, 0.8), tile.y + rng.range(0.2, 0.8), {
    rotation: rng.range(0, Math.PI * 2), scale: rng.range(0.7, 1.25), variant: rng.int(0, 3),
  });
}

/** Trees keep back one tile from roads and paths, so routes read clearly from above. */
function isBesideRoute(draft: IslandDraft, tile: GridPoint): boolean {
  return ORTHOGONAL_STEPS.some((step) => {
    const terrain = draft.terrainAt(tile.x + step.x, tile.y + step.y);
    return terrain === Terrain.Road || terrain === Terrain.Path;
  });
}

/** Removes just enough small clutter, evenly across the island, to stay within the prop limit. */
export function thinScenery(draft: IslandDraft, rng: Rng): void {
  for (const kind of EXPENDABLE_PROPS) {
    const excess = draft.props.length - MAXIMUM_PROPS;
    if (excess <= 0) return;
    const expendable = rng.shuffled(draft.props.filter((prop) => prop.kind === kind));
    const removed = new Set(expendable.slice(0, excess));
    draft.props = draft.props.filter((prop) => !removed.has(prop));
  }
}
