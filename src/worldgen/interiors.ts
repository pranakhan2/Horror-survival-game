/**
 * Furnishes buildings: puts furniture, containers and devices on floor tiles while
 * making sure no part of the floor is ever walled off and everything can be used.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, facingAngle, tileIndex } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { Building, BuildingKind, ContainerKind, ContainerSpot, DeviceSpot, NoteSpot, PropKind } from '../world/types';
import { stepFrom } from './buildings';
import { IslandDraft, ORTHOGONAL_STEPS, expandRect, forEachTile } from './draft';

/** Furniture may fill a room until only this share of its floor is left open. */
const FLOOR_KEPT_FROM_FURNITURE = 0.62;
/** Containers, notes and devices may use up a little more of it. */
const FLOOR_KEPT_FROM_INTERACTABLES = 0.42;

type Placement = 'wall' | 'middle';

interface FurniturePlan {
  kind: PropKind;
  placement: Placement;
  count: number;
  /** Stands tall enough to hide what is behind it. */
  isOpaque?: boolean;
}

interface ContainerPlan {
  kind: ContainerKind;
  lootTable: LootTableId;
  /** 0..1; how likely this container is to be there at all. Defaults to certain. */
  chance?: number;
}

interface RoomPlan {
  devices?: readonly DeviceSpot['kind'][];
  containers: readonly ContainerPlan[];
  furniture: readonly FurniturePlan[];
}

const ROOM_PLANS: Record<BuildingKind, RoomPlan> = {
  house: {
    containers: [
      { kind: 'cupboard', lootTable: 'kitchen' }, { kind: 'chest', lootTable: 'bedroom' },
      { kind: 'medicine_cabinet', lootTable: 'medical', chance: 0.3 }, { kind: 'desk', lootTable: 'office', chance: 0.25 },
      { kind: 'crate', lootTable: 'junk', chance: 0.25 },
    ],
    furniture: [
      { kind: 'stove', placement: 'wall', count: 1 }, { kind: 'table', placement: 'middle', count: 1 },
      { kind: 'chair', placement: 'wall', count: 1 }, { kind: 'bookshelf', placement: 'wall', count: 1, isOpaque: true },
    ],
  },
  family_home: { containers: [], furniture: [] }, // furnished by hand below
  church: { containers: [], furniture: [] }, // furnished by hand below
  shop: {
    containers: [
      { kind: 'cupboard', lootTable: 'general_store' }, { kind: 'crate', lootTable: 'general_store' },
      { kind: 'barrel', lootTable: 'general_store' }, { kind: 'medicine_cabinet', lootTable: 'medical' },
    ],
    furniture: [{ kind: 'counter', placement: 'middle', count: 2 }, { kind: 'bookshelf', placement: 'wall', count: 2, isOpaque: true }],
  },
  tavern: {
    containers: [
      { kind: 'barrel', lootTable: 'tavern' }, { kind: 'cupboard', lootTable: 'tavern' }, { kind: 'crate', lootTable: 'kitchen' },
      { kind: 'locker', lootTable: 'tavern', chance: 0.5 },
    ],
    furniture: [
      { kind: 'counter', placement: 'middle', count: 2 }, { kind: 'stove', placement: 'wall', count: 1 },
      { kind: 'table', placement: 'middle', count: 1 }, { kind: 'chair', placement: 'middle', count: 2 },
    ],
  },
  lighthouse: {
    devices: ['generator', 'lighthouse_lamp'],
    containers: [{ kind: 'chest', lootTable: 'workshop' }],
    furniture: [],
  },
  radio_station: {
    devices: ['generator', 'radio_transmitter'],
    containers: [
      { kind: 'desk', lootTable: 'office' }, { kind: 'locker', lootTable: 'military', chance: 0.6 },
      { kind: 'toolbox_bench', lootTable: 'workshop', chance: 0.5 },
    ],
    furniture: [{ kind: 'chair', placement: 'wall', count: 1 }],
  },
  barn: {
    containers: [
      { kind: 'crate', lootTable: 'farm' }, { kind: 'barrel', lootTable: 'farm' }, { kind: 'toolbox_bench', lootTable: 'workshop' },
    ],
    furniture: [{ kind: 'hay_bale', placement: 'wall', count: 5 }, { kind: 'woodpile', placement: 'wall', count: 1 }],
  },
  shed: {
    containers: [{ kind: 'toolbox_bench', lootTable: 'workshop' }, { kind: 'crate', lootTable: 'junk', chance: 0.7 }],
    furniture: [{ kind: 'woodpile', placement: 'wall', count: 1 }],
  },
  cabin: {
    containers: [
      { kind: 'chest', lootTable: 'bedroom' }, { kind: 'cupboard', lootTable: 'kitchen' },
      { kind: 'toolbox_bench', lootTable: 'workshop', chance: 0.3 },
    ],
    furniture: [{ kind: 'stove', placement: 'wall', count: 1 }, { kind: 'chair', placement: 'wall', count: 1 }],
  },
  boathouse: {
    containers: [
      { kind: 'crate', lootTable: 'fishing' }, { kind: 'barrel', lootTable: 'fishing' }, { kind: 'toolbox_bench', lootTable: 'workshop' },
    ],
    furniture: [{ kind: 'table', placement: 'middle', count: 1 }],
  },
  ferry_office: {
    containers: [{ kind: 'desk', lootTable: 'office' }, { kind: 'cupboard', lootTable: 'office' }],
    furniture: [{ kind: 'counter', placement: 'middle', count: 1 }, { kind: 'chair', placement: 'wall', count: 1 }],
  },
  crypt: {
    containers: [{ kind: 'offering_bowl', lootTable: 'cult_cache' }, { kind: 'chest', lootTable: 'cult_cache' }],
    furniture: [],
  },
  ruin: {
    containers: [{ kind: 'chest', lootTable: 'junk' }, { kind: 'crate', lootTable: 'workshop', chance: 0.5 }],
    furniture: [{ kind: 'boulder', placement: 'middle', count: 1 }],
  },
};

/** Kinds of building people slept in. */
const BUILDINGS_WITH_BEDS: ReadonlySet<BuildingKind> = new Set(['house', 'cabin']);
const BUILDINGS_WITH_RUGS: ReadonlySet<BuildingKind> = new Set(['house', 'cabin', 'tavern']);

/** Furnishes every building on the island. */
export function furnishBuildings(draft: IslandDraft, rng: Rng): void {
  for (const building of draft.buildings) {
    const room = new Room(draft, building, rng.fork(`room ${building.id}`));
    if (building.kind === 'family_home') furnishFamilyHome(room);
    else if (building.kind === 'church') furnishChurch(room);
    else furnishFromPlan(room, ROOM_PLANS[building.kind]);
  }
}

/** One building's floor, with the rules for putting things on it. */
export class Room {
  private readonly floorTiles: GridPoint[] = [];

  constructor(readonly draft: IslandDraft, readonly building: Building, readonly rng: Rng) {
    forEachTile(expandRect(building.footprint, -1), (x, y) => this.floorTiles.push({ x, y }));
  }

  get richness(): number {
    return this.draft.sites[this.building.siteId]!.danger;
  }

  /**
   * A floor tile in room coordinates: `depth` steps in from the door's inner tile,
   * `side` steps to the left (negative) or right (positive) of the door's line.
   */
  tileAt(depth: number, side: number): GridPoint {
    const inward = DIRECTION_VECTORS[this.building.doorFacing];
    const { door } = this.building;
    return {
      x: door.x - inward.x * (depth + 1) + inward.y * side,
      y: door.y - inward.y * (depth + 1) - inward.x * side,
    };
  }

  /** Tiles from the door's inner tile to the back wall. */
  get depth(): number {
    const { w, h } = this.building.footprint;
    return this.isDoorOnHorizontalWall ? h - 2 : w - 2;
  }

  /** Rotation that faces from the door towards the back of the room. */
  get inwardRotation(): number {
    return rotationFacing(this.building.doorFacing) + Math.PI;
  }

  private get isDoorOnHorizontalWall(): boolean {
    return this.building.doorFacing === 'north' || this.building.doorFacing === 'south';
  }

  addFurniture(kind: PropKind, placement: Placement, isOpaque = false): boolean {
    const tile = this.findTile(placement, FLOOR_KEPT_FROM_FURNITURE);
    if (!tile) return false;
    this.draft.addSolidProp(kind, tile, isOpaque, { rotation: this.rotationAt(tile), variant: this.rng.int(0, 3) });
    return true;
  }

  /** Puts furniture on an exact tile if that seals nothing off. */
  addFurnitureAt(kind: PropKind, tile: GridPoint, rotation: number, isOpaque = false): boolean {
    if (!this.canOccupy([tile], FLOOR_KEPT_FROM_INTERACTABLES)) return false;
    this.draft.addSolidProp(kind, tile, isOpaque, { rotation, variant: this.rng.int(0, 3) });
    return true;
  }

  /** A bed takes two tiles with its head against a wall. */
  addBed(): boolean {
    for (const head of this.rng.shuffled(this.floorTiles)) {
      for (const direction of this.rng.shuffled<Direction>(['north', 'east', 'south', 'west'])) {
        const behind = stepFrom(head, direction, -1);
        const foot = stepFrom(head, direction, 1);
        if (this.isFloor(behind) || !this.isFloor(foot)) continue;
        if (!this.canOccupy([head, foot], FLOOR_KEPT_FROM_FURNITURE)) continue;
        this.draft.addSolidPropAt('bed', (head.x + foot.x + 1) / 2, (head.y + foot.y + 1) / 2, false, {
          rotation: rotationFacing(direction), variant: this.rng.int(0, 3),
        });
        return true;
      }
    }
    return false;
  }

  /** A pew fills two tiles, on the left (-1) or right (1) of the aisle. */
  addPew(depth: number, side: 1 | -1): void {
    const inner = this.tileAt(depth, side);
    const outer = this.tileAt(depth, side * 2);
    if (!this.canOccupy([inner, outer], FLOOR_KEPT_FROM_INTERACTABLES)) return;
    this.draft.addSolidPropAt('pew', (inner.x + outer.x + 1) / 2, (inner.y + outer.y + 1) / 2, false, {
      rotation: this.inwardRotation, variant: this.rng.int(0, 3),
    });
  }

  /** Lays something flat on the floor; it never blocks. */
  addFloorCovering(kind: PropKind, tile: GridPoint): void {
    this.draft.addPropOnTile(kind, tile, { rotation: rotationFacing(this.building.doorFacing), variant: this.rng.int(0, 3) });
  }

  addContainer(kind: ContainerKind, lootTable: LootTableId, at?: GridPoint): ContainerSpot | null {
    const tile = this.interactableTile(at);
    return tile && this.draft.addContainer({
      kind, lootTable, richness: this.richness, lock: null, guaranteed: [], ...this.spotAt(tile),
    });
  }

  addDevice(kind: DeviceSpot['kind'], at?: GridPoint): DeviceSpot | null {
    const tile = this.interactableTile(at);
    return tile && this.draft.addDevice({ kind, ...this.spotAt(tile) });
  }

  addNote(theme: NoteSpot['theme']): NoteSpot | null {
    const tile = this.interactableTile();
    return tile && this.draft.addNote({ theme, revealsCodeFor: null, ...this.spotAt(tile) });
  }

  private interactableTile(preferred?: GridPoint): GridPoint | null {
    if (preferred && this.canOccupy([preferred], FLOOR_KEPT_FROM_INTERACTABLES)) return preferred;
    return this.findTile('wall', FLOOR_KEPT_FROM_INTERACTABLES) ?? this.findTile('middle', FLOOR_KEPT_FROM_INTERACTABLES);
  }

  private spotAt(tile: GridPoint): { tile: GridPoint; siteId: number; buildingId: number; rotation: number } {
    return { tile, siteId: this.building.siteId, buildingId: this.building.id, rotation: this.rotationAt(tile) };
  }

  private findTile(placement: Placement, floorKept: number): GridPoint | null {
    const candidates = this.floorTiles.filter((tile) => (this.wallBehind(tile) !== null) === (placement === 'wall'));
    return this.rng.shuffled(candidates).find((tile) => this.canOccupy([tile], floorKept)) ?? null;
  }

  private isFloor(tile: GridPoint): boolean {
    return this.floorTiles.some((floor) => floor.x === tile.x && floor.y === tile.y);
  }

  /** The direction of an adjoining wall, or null for tiles in the middle of the room. */
  private wallBehind(tile: GridPoint): Direction | null {
    const directions: Direction[] = ['north', 'east', 'south', 'west'];
    return directions.find((direction) => !this.isFloor(stepFrom(tile, direction, 1))) ?? null;
  }

  /** Things stand with their backs to a wall, or face the door when there is none. */
  private rotationAt(tile: GridPoint): number {
    const wall = this.wallBehind(tile);
    return wall ? rotationFacing(wall) + Math.PI : rotationFacing(this.building.doorFacing);
  }

  /** True when filling these tiles leaves enough floor, all of it connected to the door and serving every object. */
  private canOccupy(tiles: readonly GridPoint[], floorKept: number): boolean {
    const { draft } = this;
    const areFree = tiles.every((tile) => {
      const index = draft.index(tile.x, tile.y);
      return this.isFloor(tile) && draft.blocked[index] === 0 && draft.keepWalkable[index] === 0;
    });
    if (!areFree) return false;
    const filled = new Set(tiles.map((tile) => draft.index(tile.x, tile.y)));
    const open = this.floorTiles
      .map((tile) => draft.index(tile.x, tile.y))
      .filter((index) => draft.blocked[index] === 0 && !filled.has(index));
    if (open.length < this.floorTiles.length * floorKept) return false;

    const reached = this.floodFrom(this.tileAt(0, 0), new Set(open));
    if (reached.size !== open.length) return false;
    const objects = draft.interactables.filter((spot) => spot.buildingId === this.building.id).map((spot) => spot.tile);
    return [...objects, ...tiles].every((tile) =>
      ORTHOGONAL_STEPS.some((step) => reached.has(tileIndex(draft.size, tile.x + step.x, tile.y + step.y))));
  }

  private floodFrom(start: GridPoint, open: ReadonlySet<number>): Set<number> {
    const { size } = this.draft;
    const reached = new Set([tileIndex(size, start.x, start.y)]);
    for (const tile of reached) {
      for (const next of [tile - size, tile + size, tile - 1, tile + 1]) {
        if (open.has(next)) reached.add(next);
      }
    }
    return reached;
  }
}

function rotationFacing(direction: Direction): number {
  return facingAngle({ x: 0, y: 0 }, DIRECTION_VECTORS[direction]);
}

function furnishFromPlan(room: Room, plan: RoomPlan): void {
  const { building, rng } = room;
  for (const device of plan.devices ?? []) room.addDevice(device);
  if (BUILDINGS_WITH_BEDS.has(building.kind)) room.addBed();
  for (const container of plan.containers) {
    if (rng.chance(container.chance ?? 1)) room.addContainer(container.kind, container.lootTable);
  }
  if (BUILDINGS_WITH_RUGS.has(building.kind) && rng.chance(0.6)) room.addFloorCovering('rug', room.tileAt(1, 0));
  if (building.kind === 'crypt') dressCrypt(room);
  for (const { kind, placement, count, isOpaque } of plan.furniture) {
    for (let i = 0; i < count; i++) room.addFurniture(kind, placement, isOpaque);
  }
}

function dressCrypt(room: Room): void {
  room.draft.addPropOnTile('candles', room.tileAt(2, 1), { emitsLight: true });
  room.addFloorCovering('bones', room.tileAt(1, -1));
}

/** Rows of pews either side of an aisle, leading to the altar. */
function furnishChurch(room: Room): void {
  const altarDepth = room.depth - 2;
  room.addFurnitureAt('altar_table', room.tileAt(altarDepth, 0), room.inwardRotation + Math.PI);
  for (const side of [-1, 1]) {
    room.draft.addPropOnTile('candles', room.tileAt(altarDepth, side), { emitsLight: true });
  }
  for (let depth = 2; depth <= altarDepth - 2; depth += 2) {
    for (const side of [-1, 1] as const) room.addPew(depth, side);
  }
  for (let step = 0; step < altarDepth; step += 2) room.addFloorCovering('rug', room.tileAt(step, 0));
  room.addContainer('chest', 'church', room.tileAt(room.depth - 1, -3));
  room.addContainer('cupboard', 'church', room.tileAt(room.depth - 1, 3));
  room.addContainer('desk', 'church', room.tileAt(room.depth - 3, 3));
  room.addContainer('cupboard', 'church', room.tileAt(room.depth - 3, -3));
  room.addContainer('offering_bowl', 'cult_cache', room.tileAt(room.depth - 1, 1));
}

/** The uncle's house: a study behind bookshelves on one side, living and sleeping space on the other. */
function furnishFamilyHome(room: Room): void {
  const studySide = room.rng.chance(0.5) ? 1 : -1;
  const backRow = room.depth - 1;
  const faceDoor = room.inwardRotation + Math.PI;

  // Bookshelves part the study from the rest, leaving the front end open.
  for (let depth = 3; depth <= backRow; depth++) {
    room.addFurnitureAt('bookshelf', room.tileAt(depth, studySide * 2), faceDoor + (studySide * Math.PI) / 2, true);
  }
  room.addDevice('uncle_desk', room.tileAt(backRow, studySide * 4));
  room.addFloorCovering('rug', room.tileAt(backRow - 1, studySide * 3));
  room.addContainer('cupboard', 'family_home', room.tileAt(3, studySide * 4));
  room.addContainer('chest', 'family_home', room.tileAt(backRow, studySide * 3));

  const livingSide = -studySide;
  room.addFurnitureAt('stove', room.tileAt(2, livingSide * 4), faceDoor);
  room.addFurnitureAt('table', room.tileAt(2, livingSide * 2), faceDoor);
  room.addFurnitureAt('chair', room.tileAt(3, livingSide * 2), faceDoor);
  room.addFloorCovering('rug', room.tileAt(1, 0));
  room.addContainer('cupboard', 'kitchen', room.tileAt(0, livingSide * 4));
  room.addContainer('medicine_cabinet', 'medical', room.tileAt(backRow, livingSide * 1));
  room.addContainer('chest', 'bedroom', room.tileAt(backRow, livingSide * 4));
  room.addBed();
}
