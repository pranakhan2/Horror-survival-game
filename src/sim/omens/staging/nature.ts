/** Water, birds, lamplight and far-off voices. */
import { GridPoint, NEIGHBOUR_STEPS, distance, inBounds } from '../../../core/grid';
import { PropKind, Terrain } from '../../../world/types';
import { DAWN_MINUTE, MINUTES_PER_DAY, START_MINUTE_OF_DAY } from '../../types';
import { isNight, minuteOfDay } from '../../queries';
import type { Placement } from './index';
import { LIMIT_OF_SIGHT_TILES, Surroundings, aheadness, canSee, chooseOne, propTiles, terrainAt, tilesAround } from './surroundings';

export const WATER_TILES = { min: 3, max: 9 };
/** How far the shape is seen to go. */
const SWIM_TILES = 6;
const WATER: readonly Terrain[] = [Terrain.DeepWater, Terrain.ShallowWater];

export const BIRD_TILES = { min: 5, max: LIMIT_OF_SIGHT_TILES };
const PERCHES: readonly PropKind[] = ['pine', 'oak', 'dead_tree', 'birch'];

export const LAMP_TILES = { min: 0, max: 9 };

/** Far beyond sight. */
export const CRY_TILES = { min: 22, max: 34 };
const CRY_ATTEMPTS = 8;

/** Something long passes through open water beside the way. */
export function stageShape(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const starts = tilesAround(scene, WATER_TILES, (tile) => isWater(scene, tile) && canSee(scene, tile));
  const swims = starts.flatMap((tile) => NEIGHBOUR_STEPS.flatMap((step): Placement[] => {
    const towards = { x: tile.x + step.x * SWIM_TILES, y: tile.y + step.y * SWIM_TILES };
    return isOpenWater(scene, tile, step) && distance(towards, scene.here) <= LIMIT_OF_SIGHT_TILES ? [{ tile, towards }] : [];
  }));
  return chooseOne(scene, swims);
}

function isWater({ island }: Surroundings, tile: GridPoint): boolean {
  return inBounds(island.size, tile.x, tile.y) && WATER.includes(terrainAt(island, tile));
}

function isOpenWater(scene: Surroundings, from: GridPoint, step: GridPoint): boolean {
  for (let steps = 1; steps <= SWIM_TILES; steps++) {
    if (!isWater(scene, { x: from.x + step.x * steps, y: from.y + step.y * steps })) return false;
  }
  return true;
}

/** Crows out of a tree, or gulls off the shore, by daylight. */
export function stageBirds(scene: Surroundings): Placement | null {
  if (scene.isIndoors || isNight(scene.context.state)) return null;
  const isInView = (tile: GridPoint): boolean => aheadness(scene, tile) > 0 && canSee(scene, tile);
  const trees = propTiles(scene, PERCHES, BIRD_TILES).filter(isInView);
  const shore = tilesAround(scene, BIRD_TILES, (tile) => terrainAt(scene.island, tile) === Terrain.Beach && isInView(tile));
  const tile = chooseOne(scene, trees.length > 0 ? trees : shore);
  return tile && { tile, towards: null };
}

/** The lamps are lit from the grey of the afternoon until morning. */
export function stageLamps(scene: Surroundings): Placement | null {
  const minute = minuteOfDay(scene.context.state);
  const areLit = minute >= START_MINUTE_OF_DAY % MINUTES_PER_DAY || minute < DAWN_MINUTE;
  if (scene.isIndoors || !areLit) return null;
  const [nearest] = propTiles(scene, ['lamppost'], LAMP_TILES).sort((one, other) => distance(one, scene.here) - distance(other, scene.here));
  return nearest ? { tile: nearest, towards: null } : null;
}

/** From somewhere far off, over land or sea. */
export function stageCry({ context: { rng }, island, here }: Surroundings): Placement {
  for (let attempt = 0; attempt < CRY_ATTEMPTS; attempt++) {
    const angle = rng.range(0, Math.PI * 2);
    const away = rng.range(CRY_TILES.min, CRY_TILES.max);
    const tile = { x: Math.round(here.x + Math.cos(angle) * away), y: Math.round(here.y + Math.sin(angle) * away) };
    if (inBounds(island.size, tile.x, tile.y)) return { tile, towards: null };
  }
  return { tile: null, towards: null };
}
