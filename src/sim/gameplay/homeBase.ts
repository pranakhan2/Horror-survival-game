/** Where the player stands in relation to the family home, once it has become the base. */
import { GridPoint, distance } from '../../core/grid';
import type { StructureKind } from '../../content/ids';
import type { SimContext } from '../context';
import { buildingAtTile } from '../queries';
import { STATION_RANGE_TILES } from './tuning';

/**
 * Story flag the story system may set to `true` while something has broken into the
 * house. Until then monsters outside a fight will not cross its threshold.
 */
export const HOME_BREACHED_FLAG = 'home_breached';

/** Whether a tile belongs to the established family home. */
export function isHomeTile(context: SimContext, tile: GridPoint): boolean {
  return context.state.base.established && buildingAtTile(context.island, tile) === context.island.familyHomeBuildingId;
}

/** Whether the player is inside the established family home. */
export function isPlayerHome(context: SimContext): boolean {
  return isHomeTile(context, context.state.player.tile);
}

/** Whether monsters are currently kept out of the established family home. */
export function isHomeSecure(context: SimContext): boolean {
  return context.state.base.established && context.state.flags[HOME_BREACHED_FLAG] !== true;
}

export function hasStructure(context: SimContext, kind: StructureKind): boolean {
  return context.state.base.structures.some((structure) => structure.kind === kind);
}

/** Whether the player is close enough to the house to use what has been built around it. */
export function isNearHome(context: SimContext): boolean {
  const { footprint } = context.island.buildings[context.island.familyHomeBuildingId]!;
  const { tile } = context.state.player;
  const nearestPoint = {
    x: Math.min(Math.max(tile.x, footprint.x), footprint.x + footprint.w - 1),
    y: Math.min(Math.max(tile.y, footprint.y), footprint.y + footprint.h - 1),
  };
  return distance(tile, nearestPoint) <= STATION_RANGE_TILES;
}
