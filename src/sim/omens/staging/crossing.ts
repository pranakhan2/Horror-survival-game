/** Something runs across the road ahead, out of cover on one side and into cover on the other. */
import { GridPoint, NEIGHBOUR_STEPS, distance } from '../../../core/grid';
import { Terrain } from '../../../world/types';
import type { Placement } from './index';
import { LIMIT_OF_SIGHT_TILES, Surroundings, aheadness, canSee, chooseOne, isFreeOutdoors, isOpaque, terrainAt, tilesAround } from './surroundings';

/** How far ahead it crosses, in tiles: near enough to be seen, too far to be reached. */
export const CROSSING_AHEAD_TILES = { min: 7, max: 10 };
/** How nearly dead ahead the crossing must be. */
const LEAST_AHEADNESS = 0.85;
/** How far its line may lean towards or away from the player: 0 is square across his way. */
const GREATEST_LEAN = 0.5;
/** Tiles it runs on either side of the middle of the road. */
const RUN_TILES = { min: 2, max: 7 };
/** It never comes nearer to the player than this. */
const CLEARANCE_TILES = 5;
const ROADS: readonly Terrain[] = [Terrain.Road, Terrain.Path];

export function stageCrossing(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const onTheRoad = tilesAround(scene, CROSSING_AHEAD_TILES, (tile) =>
    ROADS.includes(terrainAt(scene.island, tile)) && aheadness(scene, tile) >= LEAST_AHEADNESS && isFreeOutdoors(scene, tile) && canSee(scene, tile));
  const runs = onTheRoad.flatMap((middle) => runsThrough(scene, middle));
  return chooseOne(scene, runs);
}

function runsThrough(scene: Surroundings, middle: GridPoint): Placement[] {
  const { heading } = scene;
  return NEIGHBOUR_STEPS.flatMap((step) => {
    const lean = Math.abs(step.x * heading.x + step.y * heading.y) / Math.hypot(step.x, step.y);
    if (lean > GREATEST_LEAN) return [];
    const start = coverAlong(scene, middle, { x: -step.x, y: -step.y });
    const end = start && coverAlong(scene, middle, step);
    return start && end ? [{ tile: start, towards: end }] : [];
  });
}

/** The first tile in a direction where something could be out of sight, over open ground all the way. */
function coverAlong(scene: Surroundings, from: GridPoint, step: GridPoint): GridPoint | null {
  for (let steps = 1; steps <= RUN_TILES.max; steps++) {
    const tile = { x: from.x + step.x * steps, y: from.y + step.y * steps };
    if (!isFreeOutdoors(scene, tile) || distance(tile, scene.here) < CLEARANCE_TILES) return null;
    if (steps >= RUN_TILES.min && isCover(scene, tile)) return tile;
  }
  return null;
}

/** Out of the player's sight, in the fog, or up against a tree or the corner of a house. */
export function isCover(scene: Surroundings, tile: GridPoint): boolean {
  return distance(tile, scene.here) >= LIMIT_OF_SIGHT_TILES || !canSee(scene, tile)
    || NEIGHBOUR_STEPS.some((step) => isOpaque(scene.island, { x: tile.x + step.x, y: tile.y + step.y }));
}
