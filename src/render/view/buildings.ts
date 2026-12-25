/**
 * Houses, barns, the church and the rest. Walls and roof are baked separately so
 * that stepping inside opens the building up: the roof dissolves and the walls
 * nearest the camera drop to waist height (see the cutaway in atmosphere.ts).
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import type { Building, BuildingKind, IslandData } from '../../world/types';
import { PALETTE } from '../palette';
import type { ModelLibrary } from '../api';
import type { Atmosphere, SurfaceFeatures } from './atmosphere';
import { bakeModel, bakedGroup } from './bakeModel';
import { DoorLeaf, findDoorPivot } from './doorLeaf';
import type { FortificationState } from './fortifications';
import { Fortification } from './fortifications';
import type { HeightField } from './heightField';
import type { LampSpot } from './lampGlow';
import type { SurfaceMaterials } from './surfaceMaterials';

/** Time for a roof to dissolve or return, in seconds. */
const ROOF_FADE_SECONDS = 0.35;
/** Window light is moved this far out from the wall so it falls on the ground outside, in tiles. */
const WINDOW_LIGHT_OFFSET = 0.55;
/** Windows per building that cast light outside; the rest only glow. More would drown the night in orange. */
const MAXIMUM_WINDOW_LAMPS = 4;
/** From the library's window light points back to just in front of the glass, in world units. */
const PANE_DEPTH = 0.15;
/** Higher lights are lanterns, lamp rooms and belfries, not windows anybody could stand at. */
const TALLEST_WINDOW = 1.6;
/** A slammed door may be this far from where the slam was heard, in tiles. */
const SLAM_REACH = 10;
/** Buildings whose windows always stay dark, and those where someone always keeps a lamp burning. */
const UNLIT_KINDS: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['lighthouse', 'crypt', 'ruin', 'shed', 'barn', 'ship_hull']);
const ALWAYS_LIT_KINDS: ReadonlySet<BuildingKind> = new Set<BuildingKind>(['family_home', 'tavern', 'church', 'ferry_office']);

/** What the model library calls the lighthouse's tower. */
const TOWER_PART_NAME = 'tower';

/** Window glass that can be darkened by boarding it up. */
interface LitWindow {
  mesh: THREE.Mesh;
  litGlass: THREE.Material;
  darkGlass: THREE.Material;
}

/** One window as seen from outside. */
interface Pane {
  buildingId: number;
  position: THREE.Vector3;
  outward: THREE.Vector3;
  isLit: boolean;
}

/** Where someone would stand who had just come out of a front door. */
interface Doorway {
  position: THREE.Vector3;
  outward: THREE.Vector3;
}

/** How far from the middle of the doorway's tile that is, in tiles: just clear of the closed door. */
const DOORSTEP_DISTANCE = 0.75;

export class Buildings {
  readonly group = new THREE.Group();
  /** Lit windows and doorways, for the lamp system. */
  readonly lampSpots: LampSpot[] = [];
  /** World position of each lighthouse's great lamp, by building id. */
  readonly greatLamps = new Map<number, THREE.Vector3>();

  private readonly fortifications = new Map<number, Fortification>();
  private readonly litWindows = new Map<number, LitWindow[]>();
  private readonly roofs = new Map<number, THREE.Object3D[]>();
  private readonly doors = new Map<number, DoorLeaf>();
  private readonly panes: Pane[] = [];
  /** The building currently opened up, or closing again. */
  private openBuildingId: number | null = null;
  private openness = 0;

  constructor(
    private readonly island: IslandData,
    models: ModelLibrary,
    private readonly ground: HeightField,
    private readonly materials: SurfaceMaterials,
    private readonly atmosphere: Atmosphere,
  ) {
    for (const building of island.buildings) {
      const model = models.createBuilding(building);
      const floor = ground.floorElevation(building);
      const place = (object: THREE.Object3D): void => {
        object.position.set(building.footprint.x, floor, building.footprint.y);
        this.group.add(object);
      };
      const origin = new THREE.Vector3(building.footprint.x, floor, building.footprint.y);
      const hasLitWindows = isInhabited(building);
      const doorPivot = findDoorPivot(model.body);
      const tower = model.body.children.find((child) => child.name === TOWER_PART_NAME) ?? null;
      const isFixed = (mesh: THREE.Mesh): boolean => !isWithin(mesh, doorPivot) && !isWithin(mesh, tower);
      const body = bakedGroup(bakeModel(model.body, materials, { isWall: true }, { hasLitWindows, include: isFixed }));
      this.rememberLitWindows(building.id, body, { isWall: true });
      place(body);
      const door = DoorLeaf.of(model.body, origin, materials);
      if (door) {
        this.doors.set(building.id, door);
        this.group.add(door.leaf);
      }
      // The lighthouse's tower fills the room below it, so it dissolves along with the roof.
      const overhead = [model.roof, tower].filter((part) => part !== null).map((part) => {
        const roof = bakedGroup(bakeModel(part, materials, { isRoof: true }, { hasLitWindows }));
        this.rememberLitWindows(building.id, roof, { isRoof: true });
        place(roof);
        return roof;
      });
      this.roofs.set(building.id, overhead);
      this.fortifications.set(building.id, new Fortification(model, origin, building.footprint, this.group, materials));
      const lightPoints = [...model.lightPoints];
      if (building.kind === 'lighthouse') {
        // The great lamp comes first in the list, and stays dark until the player lights it.
        const greatLamp = lightPoints.shift();
        if (greatLamp) this.greatLamps.set(building.id, greatLamp.clone().add(origin));
      }
      for (const point of lightPoints) {
        const outward = outwardFrom(building, point);
        const position = point.clone().add(origin).addScaledVector(outward, -PANE_DEPTH);
        if (point.y < TALLEST_WINDOW) this.panes.push({ buildingId: building.id, position, outward, isLit: hasLitWindows });
      }
      if (hasLitWindows) {
        for (const point of spreadOut(lightPoints, MAXIMUM_WINDOW_LAMPS)) this.lampSpots.push(windowLamp(building, point, floor));
      }
    }
  }

  /** Raises or removes a building's planks. No lamplight escapes a boarded window. */
  setFortification(buildingId: number, state: FortificationState): void {
    this.fortifications.get(buildingId)?.setState(state);
    this.doors.get(buildingId)?.setBarred(state.doorBarred); // an open leaf would stand in the heap
    for (const { mesh, litGlass, darkGlass } of this.litWindows.get(buildingId) ?? []) {
      mesh.material = state.windowsBoarded ? darkGlass : litGlass;
    }
  }

  /**
   * The window nearest to a point that faces the camera, is on screen and has not been boarded,
   * whichever building it belongs to, or null when there is none within `reach` tiles.
   */
  windowNear(x: number, y: number, reach: number, viewAway: THREE.Vector2, isOnScreen: (place: THREE.Vector3) => boolean): Pane | null {
    let nearest: Pane | null = null;
    let nearestDistance = reach;
    for (const pane of this.panes) {
      const distance = Math.hypot(pane.position.x - x, pane.position.z - y);
      if (distance >= nearestDistance || !facesCamera(pane.outward, viewAway) || !isOnScreen(pane.position)) continue;
      if (this.fortifications.get(pane.buildingId)?.hasBoardedWindows) continue;
      nearest = pane;
      nearestDistance = distance;
    }
    return nearest;
  }

  /**
   * The nearest front door within `reach` tiles, seen from outside: one that faces the camera and is
   * on screen if there is one, or else simply the nearest.
   */
  doorwayNear(x: number, y: number, reach: number, viewAway: THREE.Vector2, isOnScreen: (place: THREE.Vector3) => boolean): Doorway | null {
    const doorways = this.island.buildings.map((building) => this.doorwayOf(building))
      .map((doorway) => ({ doorway, distance: Math.hypot(doorway.position.x - x, doorway.position.z - y) }))
      .filter(({ distance }) => distance < reach)
      .sort((a, b) => a.distance - b.distance);
    const inView = doorways.find(({ doorway }) => facesCamera(doorway.outward, viewAway) && isOnScreen(doorway.position));
    return (inView ?? doorways[0])?.doorway ?? null;
  }

  /** The front door that fills a tile, or null when it is not a doorway. */
  doorwayAt(tile: GridPoint): Doorway | null {
    const building = this.island.buildings.find(({ door }) => door.x === tile.x && door.y === tile.y);
    return building ? this.doorwayOf(building) : null;
  }

  private doorwayOf(building: Building): Doorway {
    const { door, footprint } = building;
    const outward = outwardFrom(building, new THREE.Vector3(door.x + 0.5 - footprint.x, 0, door.y + 0.5 - footprint.y));
    const x = door.x + 0.5 + outward.x * DOORSTEP_DISTANCE;
    const y = door.y + 0.5 + outward.z * DOORSTEP_DISTANCE;
    return { position: new THREE.Vector3(x, this.ground.surfaceAt(x, y), y), outward };
  }

  /** Bangs the nearest front door within a few tiles of a point. */
  slamDoorNear(x: number, y: number): void {
    const distanceTo = (id: number): number => {
      const { door } = this.island.buildings[id]!;
      return Math.hypot(door.x + 0.5 - x, door.y + 0.5 - y);
    };
    const nearest = [...this.doors.keys()].sort((a, b) => distanceTo(a) - distanceTo(b))[0];
    if (nearest !== undefined && distanceTo(nearest) < SLAM_REACH) this.doors.get(nearest)!.slam();
  }

  /** The building whose inside can be seen, if only through a roof still dissolving. */
  get shownBuildingId(): number | null {
    return this.openness > 0 ? this.openBuildingId : null;
  }

  /** Opens a door whose lock has been dealt with. */
  setUnlocked(buildingId: number): void {
    this.doors.get(buildingId)?.unlock();
  }

  update(insideBuildingId: number | null, deltaSeconds: number): void {
    for (const fortification of this.fortifications.values()) fortification.update(deltaSeconds);
    if (insideBuildingId !== null) this.doors.get(insideBuildingId)?.unlock();
    for (const door of this.doors.values()) door.update(deltaSeconds);
    const step = deltaSeconds / ROOF_FADE_SECONDS;
    if (insideBuildingId !== this.openBuildingId && this.openness > 0) {
      this.openness = Math.max(0, this.openness - step);
    }
    if (this.openness === 0 && insideBuildingId !== this.openBuildingId) this.switchTo(insideBuildingId);
    if (insideBuildingId !== null && insideBuildingId === this.openBuildingId) {
      this.openness = Math.min(1, this.openness + step);
    }
    this.atmosphere.uniforms.atmosphereCutawayLevel.value.y = this.openness;
    if (this.openBuildingId !== null) {
      for (const roof of this.roofs.get(this.openBuildingId) ?? []) roof.visible = this.openness < 1;
    }
  }

  dispose(): void {
    this.group.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
  }

  private rememberLitWindows(buildingId: number, part: THREE.Group, features: SurfaceFeatures): void {
    const windows = this.litWindows.get(buildingId) ?? [];
    for (const child of part.children) {
      if (!(child instanceof THREE.Mesh) || !this.materials.isLitGlass(child.material)) continue;
      windows.push({ mesh: child, litGlass: child.material, darkGlass: this.materials.paintedSurface(features) });
    }
    this.litWindows.set(buildingId, windows);
  }

  private switchTo(buildingId: number | null): void {
    this.openBuildingId = buildingId;
    if (buildingId === null) return;
    const building = this.island.buildings[buildingId]!;
    const { x, y, w, h } = building.footprint;
    this.atmosphere.uniforms.atmosphereCutaway.value.set(x, y, x + w, y + h);
    this.atmosphere.uniforms.atmosphereCutawayLevel.value.x = this.ground.floorElevation(building);
  }
}

function isWithin(object: THREE.Object3D, ancestor: THREE.Object3D | null): boolean {
  if (!ancestor) return false;
  for (let step: THREE.Object3D | null = object; step; step = step.parent) if (step === ancestor) return true;
  return false;
}

/** Whether lamps burn behind the windows after dark. About half the houses have nobody left to light one. */
function isInhabited(building: Building): boolean {
  if (building.ruined || UNLIT_KINDS.has(building.kind)) return false;
  return ALWAYS_LIT_KINDS.has(building.kind) || building.styleSeed % 2 === 0;
}

/** Up to `maximum` entries taken evenly from a list. */
function spreadOut<T>(items: readonly T[], maximum: number): T[] {
  const stride = Math.max(1, items.length / maximum);
  return items.filter((_, index) => Math.floor(index / stride) !== Math.floor((index - 1) / stride));
}

/** A lamp for one window, nudged outwards so that it lights the yard rather than the wall. */
function windowLamp(building: Building, localPoint: THREE.Vector3, floor: number): LampSpot {
  const { x, y } = building.footprint;
  const outward = outwardFrom(building, localPoint);
  return {
    position: new THREE.Vector3(x + localPoint.x, floor + localPoint.y, y + localPoint.z).addScaledVector(outward, WINDOW_LIGHT_OFFSET),
    colour: new THREE.Color(PALETTE.lamplight),
    buildingId: null,
    size: 'window',
    windowOfBuilding: building.id,
  };
}

/** True for a wall turned towards the viewer rather than away. */
function facesCamera(outward: THREE.Vector3, viewAway: THREE.Vector2): boolean {
  return -(outward.x * viewAway.x + outward.z * viewAway.y) > 0.3;
}

/** The way out through whichever wall a point in the building's own space is closest to. */
function outwardFrom({ footprint: { w, h } }: Building, localPoint: THREE.Vector3): THREE.Vector3 {
  const x = localPoint.x - w / 2;
  const z = localPoint.z - h / 2;
  // Compares distances to the walls, so windows near a corner of a long wall are not mistaken for the short one's.
  return w / 2 - Math.abs(x) < h / 2 - Math.abs(z)
    ? new THREE.Vector3(Math.sign(x) || 1, 0, 0)
    : new THREE.Vector3(0, 0, Math.sign(z) || 1);
}
