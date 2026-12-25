/** Someone standing in the fog; and, when the mind is going, someone who cannot be. */
import { Terrain } from '../../../world/types';
import type { Placement } from './index';
import { LIMIT_OF_SIGHT_TILES, Surroundings, aheadness, canSee, chooseOne, isFreeOutdoors, terrainAt, tilesAround } from './surroundings';

/** Just inside the limit of sight, and out of reach. */
export const FIGURE_TILES = { min: 9, max: LIMIT_OF_SIGHT_TILES };
/** Those who are not there at all may stand nearer. */
export const UNREAL_FIGURE_TILES = { min: 6, max: LIMIT_OF_SIGHT_TILES };
/** Where people walk. A figure stands off to the side of it. */
const WAYS: readonly Terrain[] = [Terrain.Road, Terrain.Path, Terrain.Pavement, Terrain.Planks, Terrain.Floor];
/** Neither behind the player's back nor in the middle of his way. */
const AHEADNESS = { min: 0, max: 0.95 };

export function stageFigure(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const places = tilesAround(scene, FIGURE_TILES, (tile) => {
    if (WAYS.includes(terrainAt(scene.island, tile)) || !isFreeOutdoors(scene, tile)) return false;
    const ahead = aheadness(scene, tile);
    return ahead >= AHEADNESS.min && ahead <= AHEADNESS.max && canSee(scene, tile);
  });
  const tile = chooseOne(scene, places);
  return tile && { tile, towards: null };
}

/** The uncle, in a doorway if there is one to be seen, or else out on the road or the water. */
export function stageUncle(scene: Surroundings): Placement | null {
  if (scene.isIndoors) return null;
  const inView = tilesAround(scene, UNREAL_FIGURE_TILES, (tile) => aheadness(scene, tile) >= AHEADNESS.min && canSee(scene, tile));
  const doorways = scene.island.buildings.map(({ door }) => door)
    .filter((door) => inView.some(({ x, y }) => x === door.x && y === door.y));
  const ways = inView.filter((tile) => [Terrain.Road, Terrain.Path, Terrain.ShallowWater].includes(terrainAt(scene.island, tile)));
  const tile = chooseOne(scene, doorways.length > 0 ? doorways : ways);
  return tile && { tile, towards: null };
}
