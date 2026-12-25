/**
 * The insides of buildings: the walls between rooms and the doors in them. World
 * generation only marks inner walls on the map (floor tiles that block sight); this
 * raises something to look at, in keeping with the frames of the inner doors.
 *
 * Like everything indoors they show only while the building is opened up. The walls are
 * then cut low, all of them, so that every room and what stands in it can be seen at a
 * glance; the doors keep their full height, which is what makes them read as doors.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { GridPoint } from '../../core/grid';
import { NEIGHBOUR_STEPS, rectContains, tileIndex } from '../../core/grid';
import type { Building, BuildingKind, InnerDoor, IslandData } from '../../world/types';
import { Terrain } from '../../world/types';
import type { ModelLibrary } from '../api';
import { PALETTE } from '../palette';
import { PARTITION_CUT_HEIGHT } from './atmosphere';
import { bakeModel, bakedGroup } from './bakeModel';
import type { HeightField } from './heightField';
import { easeFactor } from './maths';
import type { SurfaceMaterials } from './surfaceMaterials';

/** These match the library's door frames. */
const WALL_THICKNESS = 0.24;
const WALL_HEIGHT = 1.7;
/** How far an inner wall runs into an outer wall's tile before it meets the plaster, in tiles. */
const REACH_INTO_OUTER_WALL = 0.44;
/** What is left standing in a ruin. */
const RUINED_WALL_HEIGHT = 0.62;
/** The cap that shows once a wall has been cut lies just under the cut. */
const CAP_DEPTH = 0.012;
const SKIRTING = { height: 0.1, depth: 0.018 };

const STONE_KINDS: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['crypt', 'ruin']);
const TIMBER_KINDS: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['shed', 'barn', 'boathouse']);

const LEAF_NAME = 'leaf';
/** How briskly a door swings, per second, and the angle that counts as arrived, in radians. */
const SWING_RATE = 6;
const ARRIVED_ANGLE = 0.002;

/** What stands beside a tile: an inner wall or doorway, the building's outer wall, or neither. */
type NeighbourKind = 'inner' | 'outer' | 'open';

interface HungDoor {
  door: InnerDoor;
  leaf: THREE.Object3D | null;
  openAngle: number;
  closedAngle: number;
  isOpen: boolean;
}

interface Interior {
  building: Building;
  group: THREE.Group;
  doors: HungDoor[];
}

export class InnerRooms {
  readonly group = new THREE.Group();
  private readonly interiors = new Map<number, Interior>();
  private readonly doors = new Map<number, HungDoor>();

  constructor(
    private readonly island: IslandData, private readonly models: ModelLibrary,
    private readonly ground: HeightField, private readonly materials: SurfaceMaterials,
  ) {
    for (const building of island.buildings) this.furnish(building);
  }

  /** The inner doors that stand shut in the building now open to view. A tap on one means its tile. */
  shutDoorsIn(buildingId: number | null): GridPoint[] {
    const interior = buildingId === null ? undefined : this.interiors.get(buildingId);
    return interior?.doors.filter((hung) => !hung.isOpen).map(({ door }) => door.tile) ?? [];
  }

  /** The door swings if anyone is there to see it; otherwise it is simply found open. */
  setDoorOpen(innerDoorId: number): void {
    const hung = this.doors.get(innerDoorId);
    if (hung) hung.isOpen = true;
  }

  /** `shownBuildingId` is the building whose roof is off, wholly or partly. */
  update(shownBuildingId: number | null, deltaSeconds: number): void {
    for (const [buildingId, { building, group, doors }] of this.interiors) {
      const wasVisible = group.visible;
      group.visible = building.ruined || buildingId === shownBuildingId;
      if (group.visible) for (const hung of doors) swing(hung, wasVisible ? deltaSeconds : null);
    }
  }

  dispose(): void {
    this.group.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
  }

  private furnish(building: Building): void {
    const group = new THREE.Group();
    const walls = this.wallTiles(building);
    const doors = this.island.innerDoors.filter((door) => door.buildingId === building.id);
    if (walls.length === 0 && doors.length === 0) return;
    const floor = this.ground.floorElevation(building);
    const pieces = [
      ...this.wallRuns(building, walls, 'x'), ...this.wallRuns(building, walls, 'y'), ...this.thickWallFillings(building, walls),
      ...doors.flatMap((door) => this.doorwayPieces(building, door)),
    ];
    if (pieces.length > 0) {
      const mesh = new THREE.Mesh(mergeGeometries(pieces), this.materials.paintedSurface({ isPartition: true }));
      for (const piece of pieces) piece.dispose();
      mesh.position.y = floor;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    const hung = doors.map((door) => this.hang(building, door, floor, group));
    for (const door of hung) this.doors.set(door.door.id, door);
    group.visible = building.ruined;
    this.interiors.set(building.id, { building, group, doors: hung });
    this.group.add(group);
  }

  private hang(building: Building, door: InnerDoor, floor: number, group: THREE.Group): HungDoor {
    const model = this.models.createInnerDoor(door.storyLocked);
    const leafModel = model.getObjectByName(LEAF_NAME) ?? null;
    const root = new THREE.Group();
    root.position.set(door.tile.x + 0.5, floor, door.tile.y + 0.5);
    root.rotation.y = this.runsEastWest(building, door.tile) ? 0 : Math.PI / 2;
    root.add(bakedGroup(bakeModel(model, this.materials, { thins: true }, { include: (mesh) => !isWithin(mesh, leafModel) })));
    let leaf: THREE.Group | null = null;
    if (leafModel) {
      leaf = bakedGroup(bakeModel(leafModel, this.materials, { thins: true }));
      leaf.position.copy(leafModel.position);
      root.add(leaf);
    }
    // Thin shadows on a floor that is mostly in shade already are not worth a draw call each.
    root.traverse((part) => { part.castShadow = false; });
    group.add(root);
    return {
      door, leaf, isOpen: false,
      openAngle: angleFrom(leafModel, 'openAngle', -1.45), closedAngle: angleFrom(leafModel, 'closedAngle', 0),
    };
  }

  private wallTiles({ footprint }: Building): GridPoint[] {
    const { size, terrain, opaque } = this.island;
    const tiles: GridPoint[] = [];
    for (let y = footprint.y + 1; y < footprint.y + footprint.h - 1; y++) {
      for (let x = footprint.x + 1; x < footprint.x + footprint.w - 1; x++) {
        const index = tileIndex(size, x, y);
        if (terrain[index] === Terrain.Floor && opaque[index] === 1 && !this.doorAt(x, y)) tiles.push({ x, y });
      }
    }
    return tiles;
  }

  private neighbour(building: Building, x: number, y: number): NeighbourKind {
    const { footprint, door } = building;
    if (!rectContains(footprint, x, y)) return 'open';
    const isRing = x === footprint.x || y === footprint.y || x === footprint.x + footprint.w - 1 || y === footprint.y + footprint.h - 1;
    if (isRing) return x === door.x && y === door.y ? 'open' : 'outer';
    if (this.doorAt(x, y)) return 'inner';
    const index = tileIndex(this.island.size, x, y);
    return this.island.opaque[index] === 1 ? 'inner' : 'open';
  }

  private doorAt(x: number, y: number): boolean {
    return this.island.innerDoors.some(({ tile }) => tile.x === x && tile.y === y);
  }

  /** Whether the wall a door sits in runs from east to west. */
  private runsEastWest(building: Building, { x, y }: GridPoint): boolean {
    const solid = (dx: number, dy: number): number => (this.neighbour(building, x + dx, y + dy) === 'open' ? 0 : 1);
    return solid(1, 0) + solid(-1, 0) >= solid(0, 1) + solid(0, -1);
  }

  /**
   * The inner walls that run along one axis, each in a single piece from one end to the other.
   * A tile with no wall beside it in either direction still gets a post, as a run of one.
   */
  private wallRuns(building: Building, walls: readonly GridPoint[], axis: 'x' | 'y'): THREE.BufferGeometry[] {
    const isWall = (tile: GridPoint): boolean => walls.some((wall) => wall.x === tile.x && wall.y === tile.y);
    const beside = (tile: GridPoint, steps: number, along: 'x' | 'y'): GridPoint =>
      along === 'x' ? { x: tile.x + steps, y: tile.y } : { x: tile.x, y: tile.y + steps };
    const kindBeside = (tile: GridPoint, steps: number, along: 'x' | 'y'): NeighbourKind => {
      const { x, y } = beside(tile, steps, along);
      return this.neighbour(building, x, y);
    };
    /** How far a run reaches past the middle of its last tile. */
    const reach = (tile: GridPoint, step: number): number => {
      const kind = kindBeside(tile, step, axis);
      return kind === 'open' ? WALL_THICKNESS / 2 : 0.5 + (kind === 'outer' ? REACH_INTO_OUTER_WALL : 0);
    };
    const across = axis === 'x' ? 'y' : 'x';
    return walls.filter((tile) => !isWall(beside(tile, -1, axis))).flatMap((first) => {
      let last = first;
      while (isWall(beside(last, 1, axis))) last = beside(last, 1, axis);
      const standsAlone = last === first && kindBeside(first, -1, axis) === 'open' && kindBeside(first, 1, axis) === 'open';
      const isCovered = standsAlone && (axis === 'y' || kindBeside(first, -1, across) !== 'open' || kindBeside(first, 1, across) !== 'open');
      if (isCovered) return [];
      const half = WALL_THICKNESS / 2;
      const from = first[axis] + 0.5 - reach(first, -1);
      const to = last[axis] + 0.5 + reach(last, 1);
      const middle = first[across] + 0.5;
      return [axis === 'x' ? wallBox(building, from, middle - half, to, middle + half) : wallBox(building, middle - half, from, middle + half, to)];
    });
  }

  /** Where inner walls stand two deep, the space between them is masonry, not a row of little cells. */
  private thickWallFillings(building: Building, walls: readonly GridPoint[]): THREE.BufferGeometry[] {
    const isWall = (x: number, y: number): boolean => walls.some((wall) => wall.x === x && wall.y === y);
    const { x: west, y: north, w, h } = building.footprint;
    const fillings: THREE.BufferGeometry[] = [];
    for (let y = north; y < north + h - 1; y++) {
      for (let x = west; x < west + w - 1; x++) {
        const corners = [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }];
        const isSolid = corners.every((corner) => isWall(corner.x, corner.y) || this.neighbour(building, corner.x, corner.y) === 'outer');
        if (isSolid && corners.filter((corner) => isWall(corner.x, corner.y)).length >= 2) fillings.push(wallBox(building, x + 0.5, y + 0.5, x + 1.5, y + 1.5));
      }
    }
    return fillings;
  }

  /** The door's own frame fills its tile; only the gap up to an outer wall is left to close. */
  private doorwayPieces(building: Building, { tile }: InnerDoor): THREE.BufferGeometry[] {
    const isEastWest = this.runsEastWest(building, tile);
    return ORTHOGONAL_STEPS
      .filter((step) => (step.x !== 0) === isEastWest && this.neighbour(building, tile.x + step.x, tile.y + step.y) === 'outer')
      .map((step) => arm(building, { x: tile.x + 0.5, y: tile.y + 0.5 }, step, 0.5, 0.5 + REACH_INTO_OUTER_WALL));
  }
}

const ORTHOGONAL_STEPS = NEIGHBOUR_STEPS.filter((step) => step.x === 0 || step.y === 0);

/** A length of wall leading from `from` to `to` tiles away from a point, in one of the four directions. */
function arm(building: Building, start: GridPoint, step: GridPoint, from: number, to: number): THREE.BufferGeometry {
  const half = WALL_THICKNESS / 2;
  const xs = step.x === 0 ? [start.x - half, start.x + half] : [start.x + step.x * from, start.x + step.x * to].sort((a, b) => a - b);
  const ys = step.y === 0 ? [start.y - half, start.y + half] : [start.y + step.y * from, start.y + step.y * to].sort((a, b) => a - b);
  return wallBox(building, xs[0]!, ys[0]!, xs[1]!, ys[1]!);
}

/** An upright block with a skirting board, and a hidden cap that becomes its top once the wall is cut low. */
function wallBox(building: Building, west: number, north: number, east: number, south: number): THREE.BufferGeometry {
  const colours = wallColours(building.kind);
  const height = building.ruined ? RUINED_WALL_HEIGHT : WALL_HEIGHT;
  const size = { x: east - west, z: south - north };
  const centre = { x: (west + east) / 2, z: (north + south) / 2 };
  const block = paint(new THREE.BoxGeometry(size.x, height, size.z).translate(centre.x, height / 2, centre.z), colours.face, colours.top);
  const skirting = paint(
    new THREE.BoxGeometry(size.x + SKIRTING.depth, SKIRTING.height, size.z + SKIRTING.depth).translate(centre.x, SKIRTING.height / 2, centre.z),
    colours.skirting, colours.skirting,
  );
  if (building.ruined) return mergeGeometries([block, skirting]);
  const cap = new THREE.PlaneGeometry(size.x, size.z).rotateX(-Math.PI / 2).translate(centre.x, PARTITION_CUT_HEIGHT - CAP_DEPTH, centre.z);
  return mergeGeometries([block, skirting, paint(cap, colours.top, colours.top)]);
}

/** Bakes one colour into upright faces and another into those that look up. */
function paint(geometry: THREE.BufferGeometry, face: THREE.Color, top: THREE.Color): THREE.BufferGeometry {
  geometry.deleteAttribute('uv');
  const normals = geometry.getAttribute('normal');
  const colours = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) (normals.getY(i) > 0.5 ? top : face).toArray(colours, i * 3);
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, 3));
  return geometry;
}

function wallColours(kind: BuildingKind): { face: THREE.Color; top: THREE.Color; skirting: THREE.Color } {
  const face = STONE_KINDS.has(kind)
    ? new THREE.Color(PALETTE.stoneDark)
    : TIMBER_KINDS.has(kind) ? new THREE.Color(PALETTE.woodWeathered) : new THREE.Color(PALETTE.plaster).lerp(new THREE.Color(PALETTE.oak), 0.12);
  return {
    face,
    // Paler or darker than the faces, so the plan of the rooms stands out when seen from above.
    top: face.clone().multiplyScalar(STONE_KINDS.has(kind) ? 1.35 : 0.62),
    skirting: STONE_KINDS.has(kind) ? face.clone().multiplyScalar(0.7) : new THREE.Color(PALETTE.woodDark),
  };
}

/** Moves a leaf towards where it belongs; with no time to go by it is there at once. */
function swing(hung: HungDoor, deltaSeconds: number | null): void {
  if (!hung.leaf) return;
  const goal = hung.isOpen ? hung.openAngle : hung.closedAngle;
  const remaining = goal - hung.leaf.rotation.y;
  if (deltaSeconds === null || Math.abs(remaining) < ARRIVED_ANGLE) hung.leaf.rotation.y = goal;
  else hung.leaf.rotation.y += remaining * easeFactor(SWING_RATE, deltaSeconds);
}

function angleFrom(leaf: THREE.Object3D | null, key: 'openAngle' | 'closedAngle', fallback: number): number {
  const angle: unknown = leaf?.userData[key];
  return typeof angle === 'number' ? angle : fallback;
}

function isWithin(object: THREE.Object3D, ancestor: THREE.Object3D | null): boolean {
  if (!ancestor) return false;
  for (let step: THREE.Object3D | null = object; step; step = step.parent) if (step === ancestor) return true;
  return false;
}
