/**
 * Raises buildings: finds room for a footprint, puts up the wall ring, cuts the door
 * and keeps the doorstep clear.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, Rect, distance, rectCentre } from '../core/grid';
import type { Rng } from '../core/rng';
import type { ItemId } from '../content/ids';
import { Building, BuildingKind, Terrain } from '../world/types';
import { IslandDraft, expandRect, forEachTile, isOnRectEdge } from './draft';
import { ENTRANCE_MARK, FloorPlan } from './floorPlans';
import { divideIntoRooms } from './rooms';

/** What to build, before its position is known. */
export interface BuildingRequest {
  kind: BuildingKind;
  siteId: number;
  /** Tiles along the side with the door. */
  width: number;
  /** Tiles from the door wall to the back wall. */
  depth: number;
  keyItem?: ItemId;
  ruined?: boolean;
  /** Its rooms. Without a plan it is one room with the door in the middle of its front. */
  plan?: FloorPlan;
  /** Swaps the plan's left and right. */
  isMirrored?: boolean;
}

/** A request for a building of several rooms, sized to fit its plan and turned over half the time. */
export function plannedRequest(
  rng: Rng, plan: FloorPlan, details: Omit<BuildingRequest, 'width' | 'depth' | 'plan' | 'isMirrored'>,
): BuildingRequest {
  return { ...details, plan, isMirrored: rng.chance(0.5), width: plan.rows[0]!.length, depth: plan.rows.length };
}

/** Where to look for room. */
export interface BuildingSearch {
  centre: GridPoint;
  searchRadius: number;
  /** The door will look towards this point. */
  faceTowards: GridPoint;
  /** Ideal distance from `centre` to the middle of the building. */
  preferredDistance: number;
}

/** Tiles in front of a door that must stay free. */
const DOORSTEP_LENGTH = 2;
/** Distance tiles of random preference when choosing between similar spots. */
const POSITION_JITTER = 3;

/** The footprint a request takes up when its door faces the given way, with its corner at `corner`. */
export function footprintAt(request: BuildingRequest, facing: Direction, corner: GridPoint): Rect {
  const doorIsOnLongAxis = facing === 'north' || facing === 'south';
  return {
    ...corner,
    w: doorIsOnLongAxis ? request.width : request.depth,
    h: doorIsOnLongAxis ? request.depth : request.width,
  };
}

/** The footprint centred on a tile. */
export function footprintAround(request: BuildingRequest, facing: Direction, centre: GridPoint): Rect {
  const { w, h } = footprintAt(request, facing, centre);
  return { x: centre.x - Math.floor(w / 2), y: centre.y - Math.floor(h / 2), w, h };
}

/** The compass direction that best points from one tile to another. */
export function directionTowards(from: GridPoint, to: GridPoint): Direction {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'east' : 'west';
  return dy > 0 ? 'south' : 'north';
}

/** The tile `steps` away in a direction; negative steps go the other way. */
export function stepFrom(tile: GridPoint, direction: Direction, steps: number): GridPoint {
  const vector = DIRECTION_VECTORS[direction];
  return { x: tile.x + vector.x * steps, y: tile.y + vector.y * steps };
}

/** True when the footprint and a margin around it are free, dry, unclaimed land. */
export function hasRoomFor(draft: IslandDraft, footprint: Rect, margin = 1): boolean {
  let isFree = true;
  forEachTile(expandRect(footprint, margin), (x, y) => {
    if (!draft.isUnclaimed(x, y) || draft.coastDistance[draft.index(x, y)]! < 2) isFree = false;
  });
  return isFree;
}

/** Finds a good free spot and builds there. Returns null when nothing fits. */
export function buildNear(draft: IslandDraft, rng: Rng, request: BuildingRequest, search: BuildingSearch): Building | null {
  let best: { footprint: Rect; facing: Direction } | null = null;
  let bestScore = -Infinity;
  const { centre, searchRadius } = search;
  for (let y = centre.y - searchRadius; y <= centre.y + searchRadius; y++) {
    for (let x = centre.x - searchRadius; x <= centre.x + searchRadius; x++) {
      const middle = { x, y };
      const facing = directionTowards(middle, search.faceTowards);
      const score = rng.range(0, POSITION_JITTER) - Math.abs(distance(middle, centre) - search.preferredDistance);
      if (score <= bestScore) continue;
      const footprint = footprintAround(request, facing, middle);
      if (!hasRoomFor(draft, footprint)) continue;
      best = { footprint, facing };
      bestScore = score;
    }
  }
  return best && raiseBuilding(draft, rng, request, best.footprint, best.facing);
}

/** Puts a building on the map. The caller has checked that there is room. */
export function raiseBuilding(
  draft: IslandDraft, rng: Rng, request: BuildingRequest, footprint: Rect, facing: Direction,
): Building {
  const door = doorTile(footprint, facing, request);
  const building: Building = {
    id: draft.buildings.length,
    siteId: request.siteId,
    kind: request.kind,
    footprint,
    door,
    doorFacing: facing,
    keyItem: request.keyItem ?? null,
    styleSeed: rng.int(0, 0x7fffffff),
    ruined: request.ruined ?? false,
  };
  draft.buildings.push(building);
  draft.reserveRect(expandRect(footprint, 1));

  forEachTile(footprint, (x, y) => {
    const tile = draft.index(x, y);
    draft.buildingAt[tile] = building.id;
    draft.unblock(x, y);
    if (isOnRectEdge(footprint, x, y) && !(x === door.x && y === door.y)) {
      draft.terrain[tile] = Terrain.Grass;
      draft.block(x, y, true);
    } else {
      draft.terrain[tile] = Terrain.Floor;
    }
  });

  divideIntoRooms(draft, rng, building, request.plan ?? null, request.isMirrored ?? false);

  for (let step = -1; step <= DOORSTEP_LENGTH; step++) {
    const tile = stepFrom(door, facing, step);
    if (!draft.contains(tile.x, tile.y)) continue;
    draft.keepClear(tile.x, tile.y);
    const index = draft.index(tile.x, tile.y);
    const needsFooting = draft.buildingAt[index] === -1
      && (draft.terrain[index] === Terrain.Cliff || draft.terrain[index] === Terrain.ShallowWater);
    if (needsFooting && draft.isLand(tile.x, tile.y)) {
      // Not a path yet: roads.ts joins every doorstep to the network, and must see that this one is not.
      draft.terrain[index] = Terrain.Grass;
      draft.unblock(tile.x, tile.y);
    }
  }
  return building;
}

/** The way in: where the plan shows it, or mid-wall. */
function doorTile(footprint: Rect, facing: Direction, { plan, isMirrored, width }: BuildingRequest): GridPoint {
  const middle = rectCentre(footprint);
  if (plan) {
    const drawn = plan.rows[plan.rows.length - 1]!.indexOf(ENTRANCE_MARK);
    const fromLeft = isMirrored ? width - 1 - drawn : drawn;
    // Left and right are as seen by someone outside, facing the front. North and east walls run the other way.
    const fromRight = width - 1 - fromLeft;
    middle.x = footprint.x + (facing === 'north' ? fromRight : fromLeft);
    middle.y = footprint.y + (facing === 'east' ? fromRight : fromLeft);
  }
  switch (facing) {
    case 'north': return { x: middle.x, y: footprint.y };
    case 'south': return { x: middle.x, y: footprint.y + footprint.h - 1 };
    case 'west': return { x: footprint.x, y: middle.y };
    case 'east': return { x: footprint.x + footprint.w - 1, y: middle.y };
  }
}

/** The outdoor tile directly in front of a building's door. */
export function doorstep(building: Building): GridPoint {
  return stepFrom(building.door, building.doorFacing, 1);
}
