/**
 * Furnishes buildings room by room: puts furniture, containers, devices, curios and notes
 * on floor tiles while making sure no part of a room is ever walled off and everything can
 * be used. What belongs in each room is listed in roomContents.ts.
 */
import { DIRECTION_VECTORS, Direction, GridPoint, facingAngle, tileIndex } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { Building, ContainerKind, ContainerSpot, CurioLook, DeviceSpot, NoteSpot, PropKind } from '../world/types';
import { stepFrom } from './buildings';
import { IslandDraft, ORTHOGONAL_STEPS } from './draft';
import { CURIOS_IN_THE_MIDDLE, Placement, ROOM_CONTENTS, RoomContents } from './roomContents';
import { RoomArea, roomsOf } from './rooms';

/** Furniture may fill a room until only this share of its floor is left open. */
const FLOOR_KEPT_FROM_FURNITURE = 0.62;
/** Containers, curios, notes and devices may use up a little more of it. */
const FLOOR_KEPT_FROM_INTERACTABLES = 0.42;

/** Puts in what a room could not do without: altars, engines, beds. */
export function installFixtures(draft: IslandDraft, rng: Rng): void {
  forEachRoom(draft, rng, (room, { devices = [], beds = 0 }) => {
    room.addFixedPieces();
    for (const device of devices) room.addDevice(device);
    for (let bed = 0; bed < beds; bed++) room.addBed();
  });
}

/** Adds the containers and the rest of the furniture, as far as there is floor for them. */
export function furnishBuildings(draft: IslandDraft, rng: Rng): void {
  forEachRoom(draft, rng, (room, { containers, furniture = [], litter = [], rugChance = 0 }) => {
    for (const { kind, lootTable, chance = 1 } of containers) {
      if (room.rng.chance(chance)) room.addContainer(kind, lootTable);
    }
    if (room.rng.chance(rugChance)) room.addFloorCovering('rug', room.area.thresholds[0]!);
    for (const { kind, placement, count } of furniture) {
      for (let i = 0; i < count; i++) room.addFurniture(kind, placement);
    }
    for (const { kind, count } of litter) room.addLitter(kind, count);
  });
}

function forEachRoom(draft: IslandDraft, rng: Rng, visit: (room: Room, contents: RoomContents) => void): void {
  draft.rooms.forEach((area, position) => visit(new Room(draft, area, rng.fork(`room ${position}`)), ROOM_CONTENTS[area.role]));
}

/** The rooms of a building that pass a test, ready to have things put in them. */
export function openRooms(draft: IslandDraft, rng: Rng, building: Building, accept: (area: RoomArea) => boolean = () => true): Room[] {
  return roomsOf(draft, building).filter(accept).map((area) => new Room(draft, area, rng));
}

/** One room's floor, with the rules for putting things on it. */
export class Room {
  readonly building: Building;
  private readonly floor: ReadonlySet<number>;

  constructor(readonly draft: IslandDraft, readonly area: RoomArea, readonly rng: Rng) {
    this.building = draft.buildings[area.buildingId]!;
    this.floor = new Set(area.tiles.map((tile) => draft.index(tile.x, tile.y)));
  }

  get richness(): number {
    return this.draft.sites[this.building.siteId]!.danger;
  }

  /** Stands the altar and pews of a floor plan in their places. */
  addFixedPieces(): void {
    const inward = rotationFacing(this.building.doorFacing) + Math.PI;
    for (const { kind, tiles } of this.area.fixedPieces) {
      if (!this.canOccupy(tiles, FLOOR_KEPT_FROM_INTERACTABLES)) continue;
      const x = tiles.reduce((total, tile) => total + tile.x + 0.5, 0) / tiles.length;
      const y = tiles.reduce((total, tile) => total + tile.y + 0.5, 0) / tiles.length;
      const rotation = kind === 'pew' ? inward : inward + Math.PI;
      this.draft.addSolidPropAt(kind, x, y, false, { rotation, variant: this.rng.int(0, 3) });
      if (kind === 'altar_table') this.lightAltar(tiles[0]!);
    }
  }

  private lightAltar(altar: GridPoint): void {
    const { x, y } = DIRECTION_VECTORS[this.building.doorFacing];
    for (const side of [-1, 1]) {
      this.draft.addPropOnTile('candles', { x: altar.x + y * side, y: altar.y + x * side }, { emitsLight: true });
    }
  }

  addFurniture(kind: PropKind, placement: Placement): boolean {
    const tile = this.findTile(placement, FLOOR_KEPT_FROM_FURNITURE);
    if (!tile) return false;
    this.draft.addSolidProp(kind, tile, false, { rotation: this.rotationAt(tile), variant: this.rng.int(0, 3) });
    return true;
  }

  /** A bed takes two tiles with its head against a wall. */
  addBed(): boolean {
    for (const head of this.rng.shuffled(this.area.tiles)) {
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

  /** Lays something flat on the floor; it never blocks. */
  addFloorCovering(kind: PropKind, tile: GridPoint): void {
    this.draft.addPropOnTile(kind, tile, { rotation: rotationFacing(this.building.doorFacing), variant: this.rng.int(0, 3) });
  }

  /** Drops small things on whatever floor is still open. */
  addLitter(kind: PropKind, count: number): void {
    const open = this.area.tiles.filter((tile) => this.draft.blocked[this.draft.index(tile.x, tile.y)] === 0);
    for (const tile of this.rng.shuffled(open).slice(0, count)) {
      this.draft.addPropOnTile(kind, tile, {
        rotation: this.rng.range(0, Math.PI * 2), variant: this.rng.int(0, 3), emitsLight: kind === 'candles',
      });
    }
  }

  addContainer(kind: ContainerKind, lootTable: LootTableId): ContainerSpot | null {
    const tile = this.findInteractableTile('wall');
    return tile && this.draft.addContainer({
      kind, lootTable, richness: this.richness, lock: null, guaranteed: [], ...this.spotAt(tile),
    });
  }

  addDevice(kind: DeviceSpot['kind']): DeviceSpot | null {
    const tile = this.findInteractableTile(kind === 'shrine' ? 'middle' : 'wall');
    return tile && this.draft.addDevice({ kind, ...this.spotAt(tile) });
  }

  addCurio(look: CurioLook): DeviceSpot | null {
    const tile = this.findInteractableTile(CURIOS_IN_THE_MIDDLE.has(look) ? 'middle' : 'wall');
    return tile && this.draft.addDevice({ kind: 'curio', look, ...this.spotAt(tile) });
  }

  addNote(theme: NoteSpot['theme']): NoteSpot | null {
    const tile = this.findInteractableTile('wall');
    return tile && this.draft.addNote({ theme, revealsCodeFor: null, ...this.spotAt(tile) });
  }

  private findInteractableTile(preferred: Placement): GridPoint | null {
    const other = preferred === 'wall' ? 'middle' : 'wall';
    return this.findTile(preferred, FLOOR_KEPT_FROM_INTERACTABLES) ?? this.findTile(other, FLOOR_KEPT_FROM_INTERACTABLES);
  }

  private spotAt(tile: GridPoint): { tile: GridPoint; siteId: number; buildingId: number; rotation: number } {
    return { tile, siteId: this.building.siteId, buildingId: this.building.id, rotation: this.rotationAt(tile) };
  }

  private findTile(placement: Placement, floorKept: number): GridPoint | null {
    const candidates = this.area.tiles.filter((tile) => (this.wallBehind(tile) !== null) === (placement === 'wall'));
    return this.rng.shuffled(candidates).find((tile) => this.canOccupy([tile], floorKept)) ?? null;
  }

  private isFloor(tile: GridPoint): boolean {
    return this.floor.has(this.draft.index(tile.x, tile.y));
  }

  /** The direction of an adjoining wall, or null for tiles in the middle of the room. */
  private wallBehind(tile: GridPoint): Direction | null {
    const directions: Direction[] = ['north', 'east', 'south', 'west'];
    return directions.find((direction) => !this.isFloor(stepFrom(tile, direction, 1))) ?? null;
  }

  /** Things stand with their backs to a wall, or face the front of the building when there is none. */
  private rotationAt(tile: GridPoint): number {
    const wall = this.wallBehind(tile);
    return wall ? rotationFacing(wall) + Math.PI : rotationFacing(this.building.doorFacing);
  }

  /** True when filling these tiles leaves enough floor, all of it connected and serving every object. */
  private canOccupy(tiles: readonly GridPoint[], floorKept: number): boolean {
    const { draft } = this;
    const indices = tiles.map((tile) => draft.index(tile.x, tile.y));
    if (!indices.every((index) => this.floor.has(index) && draft.blocked[index] === 0 && draft.keepWalkable[index] === 0)) return false;
    const filled = new Set(indices);
    const open = new Set([...this.floor].filter((index) => draft.blocked[index] === 0 && !filled.has(index)));
    if (open.size < this.floor.size * floorKept) return false;

    const reached = this.floodFrom(this.area.thresholds[0]!, open);
    if (reached.size !== open.size) return false;
    const objects = draft.interactables
      .filter((spot) => spot.buildingId === this.building.id && this.isFloor(spot.tile)).map((spot) => spot.tile);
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
