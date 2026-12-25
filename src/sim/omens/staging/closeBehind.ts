/** What is close to the player and not to be seen: steps behind him, a word at his ear. */
import { recall } from '../memory';
import type { Placement } from './index';
import { Surroundings, aheadness, chooseOne, tilesAround } from './surroundings';
import { isWalkable } from '../../queries';

export const FOOTSTEP_TILES = { min: 1.5, max: 4 };
/** The player must have been walking for this many tiles for there to have been anything in step with him. */
export const FEWEST_TILES_IN_STEP = 5;
/** Nearly straight behind. */
const BEHIND = -0.7;

/** Only when he has just stopped: the steps are heard to stop as well, a pace too late. */
export function stageFootsteps(scene: Surroundings): Placement | null {
  const { context, here } = scene;
  const { player } = context.state;
  if (player.path.length > 0 || recall(context.state, 'tilesThisWalk') < FEWEST_TILES_IN_STEP) return null;
  const behind = tilesAround(scene, FOOTSTEP_TILES, (tile) => aheadness(scene, tile) <= BEHIND && isWalkable(context, tile.x, tile.y));
  const tile = chooseOne(scene, behind);
  return tile && { tile, towards: { ...here } };
}

/** It has no place, being at the ear. */
export function stageWhisper(): Placement {
  return { tile: null, towards: null };
}
