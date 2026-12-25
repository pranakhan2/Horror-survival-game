/**
 * The island while it is being built.
 *
 * Every generation step reads and writes one `IslandDraft`. Besides the arrays that
 * end up in `IslandData`, it tracks working notes the finished island does not need:
 * which tiles must stay walkable, which ground is already spoken for, and so on.
 */
import { DIRECTION_VECTORS, GridPoint, Rect, inBounds, rectContains, tileIndex } from '../core/grid';
import { deviceFootprint, footprintTiles, needsQuarterTurn, propFootprint, solidVariants, standingPoint } from './footprints';
import type { RoomArea } from './rooms';
import type { SiteCharacter } from './siteCharacters';
import type { TownPlan } from './town';
import {
  Building, BuildPlot, ContainerSpot, DeviceSpot, InnerDoor, Interactable, MAP_SIZE, MonsterSpawn, NoteSpot, Prop, PropKind,
  Site, SiteKind, SurvivorSpawn, Terrain,
} from '../world/types';

/** The four orthogonal neighbours of a tile. */
export const ORTHOGONAL_STEPS: readonly GridPoint[] = [
  DIRECTION_VECTORS.north, DIRECTION_VECTORS.east, DIRECTION_VECTORS.south, DIRECTION_VECTORS.west,
];

/** Where the pier, the ferry and the player's arrival are arranged. */
export interface DockPlan {
  /** Last land tile before the water, on the pier's centre line. */
  shore: GridPoint;
  /** Unit step from land out to sea. */
  outward: GridPoint;
  /** Unit step along the shore, towards the side where the ferry lies. */
  berthward: GridPoint;
}

/** Optional appearance of a prop; anything left out gets a neutral default. */
export interface PropAppearance {
  rotation?: number;
  scale?: number;
  variant?: number;
  emitsLight?: boolean;
}

export class IslandDraft {
  readonly size = MAP_SIZE;
  readonly tileCount = MAP_SIZE * MAP_SIZE;

  readonly elevation = new Float32Array(this.tileCount);
  readonly terrain = new Uint8Array(this.tileCount);
  readonly blocked = new Uint8Array(this.tileCount);
  readonly opaque = new Uint8Array(this.tileCount);
  readonly siteAt = new Int16Array(this.tileCount).fill(-1);
  readonly buildingAt = new Int16Array(this.tileCount).fill(-1);

  readonly sites: Site[] = [];
  readonly buildings: Building[] = [];
  props: Prop[] = [];
  readonly interactables: Interactable[] = [];
  readonly monsterSpawns: MonsterSpawn[] = [];
  readonly survivorSpawns: SurvivorSpawn[] = [];
  readonly buildPlots: BuildPlot[] = [];
  readonly innerDoors: InnerDoor[] = [];

  /** Every room of every building; see rooms.ts. */
  readonly rooms: RoomArea[] = [];
  /** What sets an optional site apart from others of its kind, by site id; plain ones have no entry. */
  readonly siteCharacters = new Map<number, SiteCharacter>();
  /** Buildings where somebody has shut themselves in, in the order they are wanted. */
  readonly shelters: Building[] = [];
  /** Dry ends of the marsh boardwalks, where something was left. */
  readonly boardwalkEnds: GridPoint[] = [];

  /** 1 for every tile inside the coastline, including marsh pools. */
  readonly insideCoast = new Uint8Array(this.tileCount);
  /** Distance in tiles from land to the nearest open water (sea or lake), or from water to land. */
  readonly coastDistance = new Float32Array(this.tileCount);
  /** 1 for the fresh water of the inland lake, which is not inside the coast either. */
  readonly lakeWater = new Uint8Array(this.tileCount);
  lakeCentre: GridPoint = { x: 0, y: 0 };
  /** Middle of the tidal islet. */
  isletCentre: GridPoint = { x: 0, y: 0 };
  /** Heart of the great marsh. */
  marshCentre: GridPoint = { x: 0, y: 0 };
  /** The town's streets, once its place is chosen. */
  town: TownPlan | null = null;
  /** North-west tile of the 2x2 road block where the trunk road leaves the landing. */
  pierRoadCorner: GridPoint = { x: 0, y: 0 };
  /** North-west tile of the 2x2 road block that forms the gate of the family home's yard. */
  homeGateCorner: GridPoint = { x: 0, y: 0 };
  /** The first stretch of the trunk road, from the landing to the town. */
  dockRoad: GridPoint[] = [];
  /** 1 where nothing may ever stand: roads, doorsteps, build plots. */
  readonly keepWalkable = new Uint8Array(this.tileCount);
  /** 1 where the ground is claimed by a building, yard, field or plot, so nothing else is laid out there. */
  readonly reserved = new Uint8Array(this.tileCount);
  /** 1 where height is fixed by a building or pier and must not be smoothed. */
  readonly heightLocked = new Uint8Array(this.tileCount);
  /** A walkable tile in each site (by site id) where roads arrive. */
  readonly siteAnchors: GridPoint[] = [];
  /** Tiles where a new road joined an existing one. */
  readonly junctions: GridPoint[] = [];

  index(x: number, y: number): number {
    return tileIndex(this.size, x, y);
  }

  contains(x: number, y: number): boolean {
    return inBounds(this.size, x, y);
  }

  terrainAt(x: number, y: number): Terrain {
    return this.contains(x, y) ? this.terrain[this.index(x, y)]! : Terrain.DeepWater;
  }

  /** True for any tile within the coastline and outside the lake. */
  isLand(x: number, y: number): boolean {
    return this.contains(x, y) && this.insideCoast[this.index(x, y)] === 1;
  }

  /** True for walkable outdoor land. */
  isOpenGround(x: number, y: number): boolean {
    if (!this.isLand(x, y)) return false;
    const tile = this.index(x, y);
    return this.blocked[tile] === 0 && this.buildingAt[tile] === -1;
  }

  /** True when scenery or an object may be put here without breaking a road, doorstep or plot. */
  canPlaceObject(x: number, y: number): boolean {
    return this.isOpenGround(x, y) && this.keepWalkable[this.index(x, y)] === 0;
  }

  /** True when a site layout may still claim this tile. */
  isUnclaimed(x: number, y: number): boolean {
    if (!this.isLand(x, y)) return false;
    const tile = this.index(x, y);
    return this.reserved[tile] === 0 && this.keepWalkable[tile] === 0 && this.buildingAt[tile] === -1;
  }

  block(x: number, y: number, isOpaque = false): void {
    const tile = this.index(x, y);
    this.blocked[tile] = 1;
    if (isOpaque) this.opaque[tile] = 1;
  }

  unblock(x: number, y: number): void {
    const tile = this.index(x, y);
    this.blocked[tile] = 0;
    this.opaque[tile] = 0;
  }

  /** Marks a tile that later steps must leave clear. Ignores tiles off the map. */
  keepClear(x: number, y: number): void {
    if (this.contains(x, y)) this.keepWalkable[this.index(x, y)] = 1;
  }

  reserveRect(rect: Rect): void {
    forEachTile(rect, (x, y) => {
      if (this.contains(x, y)) this.reserved[this.index(x, y)] = 1;
    });
  }

  addSite(kind: SiteKind, centre: GridPoint, radius: number): Site {
    const site: Site = { id: this.sites.length, kind, name: '', centre, radius, danger: 0 };
    this.sites.push(site);
    this.siteAnchors.push(centre);
    return site;
  }

  sitesOfKind(kind: SiteKind): Site[] {
    return this.sites.filter((site) => site.kind === kind);
  }

  /** The first site of a kind; used for landmarks, which always exist by the time this is called. */
  landmark(kind: SiteKind): Site {
    const site = this.sites.find((candidate) => candidate.kind === kind);
    if (!site) throw new Error(`Island draft has no ${kind}`);
    return site;
  }

  /** Adds scenery at an exact position in tile units. Does not affect walkability. */
  addProp(kind: PropKind, x: number, y: number, appearance: PropAppearance = {}): void {
    const prop: Prop = {
      kind, x, y,
      rotation: appearance.rotation ?? 0,
      scale: appearance.scale ?? 1,
      variant: appearance.variant ?? 0,
    };
    if (appearance.emitsLight) prop.emitsLight = true;
    this.props.push(prop);
  }

  /** Adds scenery at the centre of a tile. */
  addPropOnTile(kind: PropKind, tile: GridPoint, appearance: PropAppearance = {}): void {
    this.addProp(kind, tile.x + 0.5, tile.y + 0.5, appearance);
  }

  /**
   * Adds scenery nobody can walk through, blocking every tile its model covers. Objects
   * longer than one tile are turned square to the grid.
   */
  addSolidProp(kind: PropKind, tile: GridPoint, isOpaque: boolean, appearance: PropAppearance = {}): void {
    const { x, y } = standingPoint(propFootprint(kind, appearance.scale), tile);
    this.addSolidPropAt(kind, x, y, isOpaque, appearance);
  }

  /** As `addSolidProp`, but at an exact position; objects of even width sit between tiles. */
  addSolidPropAt(kind: PropKind, x: number, y: number, isOpaque: boolean, appearance: PropAppearance = {}): void {
    const footprint = propFootprint(kind, appearance.scale);
    const variants = solidVariants(kind);
    const rotation = appearance.rotation ?? 0;
    // Leaning a degree or two off square is fine; more would swing the ends out of the footprint.
    const quarterTurn = Math.round(rotation / (Math.PI / 2)) * (Math.PI / 2);
    const isSquareEnough = Math.abs(rotation - quarterTurn) < 0.08;
    this.addProp(kind, x, y, {
      ...appearance,
      rotation: needsQuarterTurn(footprint) && !isSquareEnough ? quarterTurn : rotation,
      variant: variants[(appearance.variant ?? 0) % variants.length]!,
    });
    for (const tile of footprintTiles(footprint, x, y, rotation)) this.block(tile.x, tile.y, isOpaque);
  }

  /** True when every tile a solid prop would cover is free. */
  canPlaceSolidProp(kind: PropKind, tile: GridPoint, rotation: number, scale = 1): boolean {
    const footprint = propFootprint(kind, scale);
    const point = standingPoint(footprint, tile);
    return footprintTiles(footprint, point.x, point.y, rotation).every(({ x, y }) => this.canPlaceObject(x, y));
  }

  addContainer(spot: Omit<ContainerSpot, 'id' | 'type'>): ContainerSpot {
    return this.registerInteractable({ ...spot, type: 'container', id: this.interactables.length });
  }

  addNote(spot: Omit<NoteSpot, 'id' | 'type'>): NoteSpot {
    return this.registerInteractable({ ...spot, type: 'note', id: this.interactables.length });
  }

  addDevice(spot: Omit<DeviceSpot, 'id' | 'type'>): DeviceSpot {
    const covered = footprintTiles(deviceFootprint(spot.kind), spot.tile.x + 0.5, spot.tile.y + 0.5, spot.rotation);
    for (const { x, y } of covered) this.block(x, y);
    return this.registerInteractable({ ...spot, type: 'device', id: this.interactables.length });
  }

  /** Hangs a door inside a building. Its tile stays walkable: play decides whether it is shut. */
  addInnerDoor(door: Omit<InnerDoor, 'id'>): InnerDoor {
    const innerDoor: InnerDoor = { ...door, id: this.innerDoors.length };
    this.innerDoors.push(innerDoor);
    this.keepClear(door.tile.x, door.tile.y);
    return innerDoor;
  }

  containers(): ContainerSpot[] {
    return this.interactables.filter((spot): spot is ContainerSpot => spot.type === 'container');
  }

  notes(): NoteSpot[] {
    return this.interactables.filter((spot): spot is NoteSpot => spot.type === 'note');
  }

  curios(): DeviceSpot[] {
    return this.interactables.filter((spot): spot is DeviceSpot => spot.type === 'device' && spot.kind === 'curio');
  }

  private registerInteractable<Spot extends Interactable>(spot: Spot): Spot {
    this.interactables.push(spot);
    this.block(spot.tile.x, spot.tile.y);
    return spot;
  }
}

/** Visits every tile of a rectangle, row by row. */
export function forEachTile(rect: Rect, visit: (x: number, y: number) => void): void {
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) visit(x, y);
  }
}

/** Visits every tile whose centre lies within `radius` of `centre`. */
export function forEachTileInCircle(centre: GridPoint, radius: number, visit: (x: number, y: number) => void): void {
  const reach = Math.floor(radius);
  for (let offsetY = -reach; offsetY <= reach; offsetY++) {
    for (let offsetX = -reach; offsetX <= reach; offsetX++) {
      if (offsetX * offsetX + offsetY * offsetY <= radius * radius) visit(centre.x + offsetX, centre.y + offsetY);
    }
  }
}

/** Grows a rectangle by `margin` tiles on every side (negative shrinks it). */
export function expandRect(rect: Rect, margin: number): Rect {
  return { x: rect.x - margin, y: rect.y - margin, w: rect.w + margin * 2, h: rect.h + margin * 2 };
}

/** A rectangle of the given size centred on a tile. */
export function rectAround(centre: GridPoint, width: number, height: number): Rect {
  return { x: centre.x - Math.floor(width / 2), y: centre.y - Math.floor(height / 2), w: width, h: height };
}

/** True for tiles on the outermost ring of the rectangle. */
export function isOnRectEdge(rect: Rect, x: number, y: number): boolean {
  return rectContains(rect, x, y) && !rectContains(expandRect(rect, -1), x, y);
}

/** Straight-line distance from a tile to the nearest tile of a rectangle; 0 inside it. */
export function distanceToRect(rect: Rect, tile: GridPoint): number {
  const dx = Math.max(rect.x - tile.x, 0, tile.x - (rect.x + rect.w - 1));
  const dy = Math.max(rect.y - tile.y, 0, tile.y - (rect.y + rect.h - 1));
  return Math.hypot(dx, dy);
}

/** Tiles evenly spaced on a circle, for stone rings and tent circles. */
export function ringOfTiles(centre: GridPoint, radius: number, count: number, startAngle: number): GridPoint[] {
  return Array.from({ length: count }, (_, step) => {
    const angle = startAngle + (step / count) * Math.PI * 2;
    return { x: Math.round(centre.x + Math.cos(angle) * radius), y: Math.round(centre.y + Math.sin(angle) * radius) };
  });
}
