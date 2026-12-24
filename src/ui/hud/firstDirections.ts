/** How to reach the uncle's house, in plain words, worked out from where the roads of this island really go. */
import { tileIndex } from '../../core/grid';
import type { Game } from '../../game/game';
import { findWalkingPath } from '../../sim/queries';
import { compassDirection } from '../../sim/story/places';

/** Close enough to the house to count as arriving: its door may be locked. */
const NEAR_THE_HOUSE = 10;

export function firstDirections({ context, island }: Game): string {
  const village = island.sites[island.landmarks.village]!;
  const home = island.sites[island.landmarks.familyHome]!;
  const route = findWalkingPath(context, island.playerStart, home.centre, { stopWithin: NEAR_THE_HOUSE, maxExpansions: island.size ** 2 }) ?? [];
  const passesThroughTown = route.some(({ x, y }) => island.siteAt[tileIndex(island.size, x, y)] === village.id);
  return passesThroughTown
    ? `Follow Main Street through the town, then the road ${compassDirection(village.centre, home.centre)} to your uncle's house`
    : `Follow the road ${compassDirection(island.playerStart, home.centre)} to your uncle's house`;
}
