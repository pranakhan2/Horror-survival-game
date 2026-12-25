/**
 * What can be seen, shot at or reached across the ground between two tiles:
 * open lines, lines through a window, and low cover.
 */
import { GridPoint, chebyshevDistance, inBounds, sameTile, tileIndex, tilesOnLine } from '../../core/grid';
import { Building, Terrain } from '../../world/types';
import type { SimContext } from '../context';
import { buildingAtTile, closedInnerDoorAt, hasLineOfSight, isDoorBarred, isWalkable } from '../queries';

/** Ground that cannot be stood on but offers nothing to hide behind. */
const OPEN_BUT_IMPASSABLE: readonly Terrain[] = [Terrain.DeepWater, Terrain.ShallowWater, Terrain.Cliff];

/** A clear line between two tiles: nothing opaque, and no barricaded or closed inner door, strictly between them. */
export function hasOpenLine(context: SimContext, from: GridPoint, to: GridPoint): boolean {
  return hasLineOfSight(context.island, from, to)
    && !tilesOnLine(from, to).slice(1, -1).some((tile) => isBarredDoorTile(context, tile) || closedInnerDoorAt(context, tile) !== null);
}

/**
 * Whether two tiles, one inside a building and one out, see each other through its
 * windows. Any of its outer walls will do; boarding the windows closes them all.
 */
export function hasWindowLine(context: SimContext, from: GridPoint, to: GridPoint): boolean {
  const { island, state } = context;
  const fromBuilding = buildingAtTile(island, from);
  const toBuilding = buildingAtTile(island, to);
  if (fromBuilding === toBuilding) return false;
  const buildings = [fromBuilding, toBuilding].filter((id) => id >= 0).map((id) => island.buildings[id]!);
  if (buildings.some((building) => building.ruined || state.fortifications[building.id]?.windowsBoarded)) return false;
  return tilesOnLine(from, to).slice(1, -1).every(
    (tile) => !closedInnerDoorAt(context, tile)
      && (!island.opaque[tileIndex(island.size, tile.x, tile.y)] || buildings.some((building) => isOuterWall(building, tile))));
}

/** Whether something low stands beside the target on the line of a shot: a cart, a pew, a window frame. */
export function isInCover(context: SimContext, shooter: GridPoint, target: GridPoint): boolean {
  if (chebyshevDistance(shooter, target) <= 1) return false;
  if (!hasOpenLine(context, shooter, target)) return hasWindowLine(context, shooter, target);
  const line = tilesOnLine(shooter, target);
  return isLowObstacle(context, line[line.length - 2]!);
}

function isLowObstacle(context: SimContext, tile: GridPoint): boolean {
  const { island } = context;
  if (!inBounds(island.size, tile.x, tile.y) || isWalkable(context, tile.x, tile.y)) return false;
  const index = tileIndex(island.size, tile.x, tile.y);
  return !island.opaque[index] && !OPEN_BUT_IMPASSABLE.includes(island.terrain[index]!);
}

function isBarredDoorTile(context: SimContext, tile: GridPoint): boolean {
  const buildingId = buildingAtTile(context.island, tile);
  return buildingId >= 0 && isDoorBarred(context.state, buildingId) && sameTile(context.island.buildings[buildingId]!.door, tile);
}

function isOuterWall({ footprint }: Building, tile: GridPoint): boolean {
  const isWithin = tile.x >= footprint.x && tile.y >= footprint.y && tile.x < footprint.x + footprint.w && tile.y < footprint.y + footprint.h;
  return isWithin && (tile.x === footprint.x || tile.y === footprint.y
    || tile.x === footprint.x + footprint.w - 1 || tile.y === footprint.y + footprint.h - 1);
}

/** The building whose barricaded door stands between an outsider and someone inside, or null. */
export function barricadeBetween(context: SimContext, outsider: GridPoint, insider: GridPoint): Building | null {
  const buildingId = buildingAtTile(context.island, insider);
  if (buildingId < 0 || buildingId === buildingAtTile(context.island, outsider)) return null;
  return isDoorBarred(context.state, buildingId) ? context.island.buildings[buildingId]! : null;
}
