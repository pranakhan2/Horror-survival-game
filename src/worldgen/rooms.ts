/**
 * Divides a building into rooms: raises the inner walls of its floor plan, hangs its
 * inner doors, and works out what stands between the front door and each room.
 *
 * Inside a building, a tile that is `opaque` is always inner wall. Nothing else may be
 * opaque there, so the renderer and the story can read the rooms off the map.
 */
import { DIRECTION_VECTORS, GridPoint } from '../core/grid';
import type { Rng } from '../core/rng';
import type { ItemId } from '../content/ids';
import { Building, Terrain } from '../world/types';
import { IslandDraft, ORTHOGONAL_STEPS, expandRect, forEachTile } from './draft';
import {
  ALTAR_MARK, ENTRANCE_MARK, FloorPlan, INNER_DOOR_MARKS, JAMMED_DOOR_MARK, KEYED_DOOR_MARK, PEW_MARK, RoomRole,
  STORY_DOOR_MARK, WALL_MARK,
} from './floorPlans';

/**
 * How hard a room is to get into once inside the building, easiest first:
 * straight in, through closed doors, only with an inner door's key, or only when the story allows.
 */
export type RoomAccess = 'entry' | 'closed' | 'keyed' | 'sealed';
const ACCESS_ORDER: readonly RoomAccess[] = ['entry', 'closed', 'keyed', 'sealed'];

/** Something a floor plan stands in an exact place. A pew covers the tile and the one to its right. */
export interface FixedPiece {
  kind: 'altar_table' | 'pew';
  tiles: readonly GridPoint[];
}

export interface RoomArea {
  buildingId: number;
  role: RoomRole;
  tiles: readonly GridPoint[];
  /** Tiles just inside its doors, which stay clear. The first is where one usually comes in. */
  thresholds: readonly GridPoint[];
  access: RoomAccess;
  fixedPieces: readonly FixedPiece[];
}

/** How often a bulkhead that might have jammed has. */
const JAMMED_CHANCE = 0.45;

/** Converts between a floor plan's rows and columns and tiles on the map. */
class PlanFrame {
  private readonly entranceColumn: number;

  constructor(private readonly building: Building, private readonly plan: FloorPlan, private readonly isMirrored: boolean) {
    this.entranceColumn = plan.rows[plan.rows.length - 1]!.indexOf(ENTRANCE_MARK);
  }

  tile(row: number, column: number): GridPoint {
    const facing = DIRECTION_VECTORS[this.building.doorFacing];
    const { door } = this.building;
    const depth = this.plan.rows.length - 1 - row;
    const side = (column - this.entranceColumn) * (this.isMirrored ? -1 : 1);
    return { x: door.x - facing.x * depth + facing.y * side, y: door.y - facing.y * depth - facing.x * side };
  }

  forEachMark(visit: (mark: string, tile: GridPoint, row: number, column: number) => void): void {
    this.plan.rows.forEach((marks, row) => {
      for (let column = 0; column < marks.length; column++) visit(marks[column]!, this.tile(row, column), row, column);
    });
  }
}

/** Splits a building that has just been raised, or records it as one room when it has no plan. */
export function divideIntoRooms(draft: IslandDraft, rng: Rng, building: Building, plan: FloorPlan | null, isMirrored: boolean): void {
  if (!plan) {
    const tiles: GridPoint[] = [];
    forEachTile(expandRect(building.footprint, -1), (x, y) => tiles.push({ x, y }));
    draft.rooms.push({
      buildingId: building.id, role: building.kind, tiles, thresholds: [insideDoor(building)], access: 'entry', fixedPieces: [],
    });
    return;
  }
  const frame = new PlanFrame(building, plan, isMirrored);
  raiseInnerWalls(draft, rng, building, plan, frame);
  const rooms = findRooms(draft, building, plan, frame);
  draft.rooms.push(...rankByAccess(draft, building, rooms));
}

/** The rooms of a building, those nearest the way in first. */
export function roomsOf(draft: IslandDraft, building: Building): RoomArea[] {
  return draft.rooms.filter((room) => room.buildingId === building.id)
    .sort((a, b) => ACCESS_ORDER.indexOf(a.access) - ACCESS_ORDER.indexOf(b.access));
}

/** The room a tile lies in, or undefined outdoors, in walls and in doorways. */
export function roomAt(draft: IslandDraft, tile: GridPoint): RoomArea | undefined {
  const buildingId = draft.buildingAt[draft.index(tile.x, tile.y)]!;
  if (buildingId === -1) return undefined;
  return draft.rooms.find((room) => room.buildingId === buildingId && room.tiles.some((floor) => isSame(floor, tile)));
}

/** True when a room can be walked into without an inner door's key or the story's leave. */
export function isFreelyEntered(room: RoomArea): boolean {
  return room.access === 'entry' || room.access === 'closed';
}

function raiseInnerWalls(draft: IslandDraft, rng: Rng, building: Building, plan: FloorPlan, frame: PlanFrame): void {
  const { footprint } = building;
  const inside = expandRect(footprint, -1);
  frame.forEachMark((mark, tile) => {
    const isInside = tile.x >= inside.x && tile.y >= inside.y && tile.x < inside.x + inside.w && tile.y < inside.y + inside.h;
    if (mark === WALL_MARK && isInside) draft.block(tile.x, tile.y, true);
    if (!isInnerDoor(mark)) return;
    const isJammed = mark === JAMMED_DOOR_MARK && rng.chance(JAMMED_CHANCE);
    draft.addInnerDoor({
      buildingId: building.id, tile, keyItem: mark === KEYED_DOOR_MARK ? keyOf(plan) : null,
      storyLocked: mark === STORY_DOOR_MARK || isJammed,
    });
  });
}

function isInnerDoor(mark: string): boolean {
  return (INNER_DOOR_MARKS as readonly string[]).includes(mark);
}

function keyOf(plan: FloorPlan): ItemId {
  if (!plan.keyItem) throw new Error('A floor plan has a keyed door but names no key');
  return plan.keyItem;
}

/** Gathers the floor into rooms: every patch of it that no wall or door divides. */
function findRooms(draft: IslandDraft, building: Building, plan: FloorPlan, frame: PlanFrame): RoomArea[] {
  const marks = new Map<number, string>();
  const pieces: FixedPiece[] = [];
  frame.forEachMark((mark, tile, row, column) => {
    if (mark === WALL_MARK || mark === ENTRANCE_MARK || isInnerDoor(mark)) return;
    marks.set(draft.index(tile.x, tile.y), mark);
    if (mark === ALTAR_MARK) pieces.push({ kind: 'altar_table', tiles: [tile] });
    if (mark === PEW_MARK && isPewStart(plan.rows[row]!, column)) pieces.push({ kind: 'pew', tiles: [tile, frame.tile(row, column + 1)] });
  });
  const rooms: RoomArea[] = [];
  const unassigned = new Set(marks.keys());
  for (const start of marks.keys()) {
    if (!unassigned.has(start)) continue;
    const patch = spreadOver(start, unassigned, draft.size);
    const tiles = patch.map((index) => ({ x: index % draft.size, y: Math.floor(index / draft.size) }));
    const letter = patch.map((index) => marks.get(index)!).find((mark) => plan.roles[mark] !== undefined)!;
    rooms.push({
      buildingId: building.id, role: plan.roles[letter]!, tiles, thresholds: [], access: 'sealed',
      fixedPieces: pieces.filter((piece) => tiles.some((tile) => isSame(tile, piece.tiles[0]!))),
    });
  }
  return rooms;
}

/** Runs of pew marks are read two by two from the left. */
function isPewStart(row: string, column: number): boolean {
  let runStart = column;
  while (row[runStart - 1] === PEW_MARK) runStart--;
  return (column - runStart) % 2 === 0;
}

/** Takes everything joined to `start` out of `floor` and returns it. */
function spreadOver(start: number, floor: Set<number>, size: number): number[] {
  const patch = [start];
  floor.delete(start);
  for (const tile of patch) {
    for (const next of [tile - size, tile + size, tile - 1, tile + 1]) {
      if (floor.delete(next)) patch.push(next);
    }
  }
  return patch;
}

/** Walks in from the front door, room by room, to find how each can be got into and where its doors are. */
function rankByAccess(draft: IslandDraft, building: Building, rooms: readonly RoomArea[]): RoomArea[] {
  const doors = draft.innerDoors.filter((door) => door.buildingId === building.id);
  const roomBeside = (tile: GridPoint): { position: number; threshold: GridPoint }[] => ORTHOGONAL_STEPS.flatMap((step) => {
    const threshold = { x: tile.x + step.x, y: tile.y + step.y };
    const position = rooms.findIndex((room) => room.tiles.some((floor) => isSame(floor, threshold)));
    return position === -1 ? [] : [{ position, threshold }];
  });
  const thresholds: GridPoint[][] = rooms.map(() => []);
  const access: RoomAccess[] = rooms.map(() => 'sealed');
  const entrance = insideDoor(building);
  const entryRoom = rooms.findIndex((room) => room.tiles.some((tile) => isSame(tile, entrance)));
  access[entryRoom] = 'entry';
  thresholds[entryRoom]!.push(entrance);

  for (const door of doors) {
    for (const { position, threshold } of roomBeside(door.tile)) {
      thresholds[position]!.push(threshold);
      draft.keepClear(threshold.x, threshold.y);
    }
  }
  // A room is as hard to reach as the hardest door on the easiest way to it.
  for (let pass = 0; pass < rooms.length; pass++) {
    for (const door of doors) {
      const hardness: RoomAccess = door.storyLocked ? 'sealed' : door.keyItem !== null ? 'keyed' : 'closed';
      const sides = roomBeside(door.tile).map(({ position }) => position);
      for (const [from, to] of [[sides[0], sides[1]], [sides[1], sides[0]]]) {
        if (from === undefined || to === undefined) continue;
        const through = Math.max(ACCESS_ORDER.indexOf(access[from]!), ACCESS_ORDER.indexOf(hardness));
        if (through < ACCESS_ORDER.indexOf(access[to]!)) access[to] = ACCESS_ORDER[through]!;
      }
    }
  }
  return rooms.map((room, position) => ({ ...room, thresholds: thresholds[position]!, access: access[position]! }));
}

/** The floor tile just inside a building's front door. */
export function insideDoor({ door, doorFacing }: Building): GridPoint {
  const facing = DIRECTION_VECTORS[doorFacing];
  return { x: door.x - facing.x, y: door.y - facing.y };
}

function isSame(a: GridPoint, b: GridPoint): boolean {
  return a.x === b.x && a.y === b.y;
}

/** True for a tile (by index) that is a wall between two rooms of one building. */
export function isInnerWall({ terrain, opaque }: { terrain: Uint8Array; opaque: Uint8Array }, tile: number): boolean {
  return terrain[tile] === Terrain.Floor && opaque[tile] === 1;
}
