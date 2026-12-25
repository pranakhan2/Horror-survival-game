/**
 * Contracts inside the rendering layer.
 *
 * Two halves cooperate:
 *   - the MODEL LIBRARY (src/render/models) knows what things look like and builds
 *     Three.js objects for them;
 *   - the WORLD VIEW (src/render/view) owns the scene, camera, lighting and fog,
 *     places models according to the island and the game state, and answers
 *     "what did the player tap?".
 *
 * Neither half imports the simulation's logic; the game hands the world view a
 * list of `EntityView`s each frame.
 *
 * Model conventions: +Y is up; a model's origin is on the ground at its centre;
 * one unit is one tile (about 1.5 m, so a person is ~1.2 units tall); a model with
 * rotation 0 faces +Z (south on the map). Models use flat-shaded
 * MeshStandardMaterial in PALETTE colours, cast and receive shadows, and share
 * materials wherever possible.
 */
import type * as THREE from 'three';
import type { GridPoint } from '../core/grid';
import type { MonsterKind, StructureKind } from '../content/ids';
import type { Omen } from '../sim/events';
import type { Building, ContainerKind, CurioLook, DeviceSpot, PropKind } from '../world/types';

// ---------------------------------------------------------------------------
// Model library
// ---------------------------------------------------------------------------

/** What a creature is doing, for animation. */
export type AnimationName = 'idle' | 'walk' | 'run' | 'attack' | 'hurt' | 'die' | 'dormant';

/** A creature model that can pose itself. */
export interface AnimatedModel {
  root: THREE.Object3D;
  /**
   * Poses the model. `time` is seconds since the animation began; one-shot
   * animations (attack, hurt, die) hold their last pose once finished.
   */
  pose(animation: AnimationName, time: number): void;
  /** Length of a one-shot animation in seconds (looping animations return 0). */
  duration(animation: AnimationName): number;
}

export interface BuildingModel {
  /** Walls, floor, door frame, windows, chimney: always visible. */
  body: THREE.Object3D;
  /** Roof and upper storeys: hidden while the player is inside. Null for ruins. */
  roof: THREE.Object3D | null;
  /** Local positions of windows and lamps that should glow at night. */
  lightPoints: THREE.Vector3[];
  /** Planks and furniture heaped across the inside of the door; shown while the door is barred. Null for ruins. */
  doorBarricade: THREE.Object3D | null;
  /** Rough boards nailed over every window; shown while the windows are boarded. Null for ruins. */
  windowBoards: THREE.Object3D | null;
}

/** How many distinct looks `createProp` offers per kind; variants beyond this wrap around. */
export const PROP_VARIANT_COUNT = 4;

export interface ModelLibrary {
  /**
   * Static scenery. The same (kind, variant) may be requested once and instanced
   * many times, so the result must be a plain hierarchy of meshes with no
   * per-instance state. `variant` is taken modulo `PROP_VARIANT_COUNT`.
   */
  createProp(kind: PropKind, variant: number): THREE.Object3D;
  /** A building sized to its footprint, positioned so its footprint's north-west corner is at the local origin. */
  createBuilding(building: Building): BuildingModel;
  createContainer(kind: ContainerKind): THREE.Object3D;
  createDevice(kind: DeviceSpot['kind'], glyph?: number): THREE.Object3D;
  /** A curio: a thing the story may give meaning to. Fits within one tile unless its look is plainly larger. */
  createCurio(look: CurioLook): THREE.Object3D;
  /** An inner door in its frame, closed, spanning one tile across the local X axis; a child named 'leaf' swings open. A sturdy one is iron-bound, for doors only the story opens. */
  createInnerDoor(isSturdy?: boolean): THREE.Object3D;
  /** A base structure filling a 2x2 tile plot, centred on the local origin. */
  createStructure(kind: StructureKind): THREE.Object3D;
  /** The player character. */
  createPlayer(): AnimatedModel;
  createSurvivor(appearanceSeed: number): AnimatedModel;
  createMonster(kind: MonsterKind): AnimatedModel;
  /** The vehicle ferry, about 14 units long, bow towards +Z, waterline at y = 0. */
  createFerry(): THREE.Object3D;
  /** The player's car, parked on the dock. */
  createCar(): THREE.Object3D;
}

// ---------------------------------------------------------------------------
// World view
// ---------------------------------------------------------------------------

/** One moving thing to draw this frame. */
export interface EntityView {
  /** Unique and stable across frames, e.g. "player", "monster:12", "survivor:3". */
  key: string;
  model: { type: 'player' } | { type: 'survivor'; appearanceSeed: number } | { type: 'monster'; kind: MonsterKind };
  /** Position in tile units (tile centres are at .5), already interpolated along the walking path. */
  x: number;
  y: number;
  /** Radians; 0 faces south. */
  facing: number;
  animation: AnimationName;
  /** Carries a lit lamp: gets a warm point light. */
  carriesLight: boolean;
  /** Drawn translucent and wavering (hallucinations). */
  ghostly: boolean;
}

/** Everything about the game's current moment that affects how the scene looks. */
export interface SceneConditions {
  /** 0..24, fractional hours. */
  hourOfDay: number;
  /** 0 (lost) .. 1 (calm). Low values warp the picture. */
  sanity: number;
  /** Radius in tiles of the player's light, 0 when dark-handed. */
  playerLightRadius: number;
  /** Building the player is inside (its roof is hidden), or null. */
  insideBuildingId: number | null;
  /** True during turn-based combat: slightly tighter camera, cooler grade. */
  inCombat: boolean;
  /** How thick the fog is compared with normal: 1 is normal, about 0.6 once the lighthouse is lit, about 1.5 in a fog surge. */
  fogDensityScale: number;
}

/** Coloured tile overlays, used mostly in combat. */
export interface TileHighlights {
  /** Tiles the player can move to this turn. */
  reachable: GridPoint[];
  /** Tiles holding something the player can attack. */
  attackable: GridPoint[];
  /** Reachable tiles where stepping away from an enemy would give it a free attack; drawn in a warning amber. */
  provoking: GridPoint[];
  /** The route the player is about to walk. */
  path: GridPoint[];
  /** A single tile under the finger or cursor. */
  hover: GridPoint | null;
}

/** What a tap landed on, most specific first. */
export type PickResult =
  | { type: 'entity'; key: string; tile: GridPoint }
  | { type: 'interactable'; id: number; tile: GridPoint }
  | { type: 'tile'; tile: GridPoint }
  | null;

export interface WorldView {
  /** Per-frame update: positions creatures, advances animation, moves the camera, draws. */
  render(entities: readonly EntityView[], conditions: SceneConditions, deltaSeconds: number): void;
  /** Call when the canvas changes size or the device rotates. */
  resize(width: number, height: number): void;

  /** The camera eases towards this point (tile units). Normally the player's position. */
  setCameraTarget(x: number, y: number, snap?: boolean): void;
  /** Multiplies zoom (pinch or wheel); clamped to sensible limits. */
  zoomBy(factor: number): void;
  /** Turns the camera around the target by a quarter turn (+1 clockwise, -1 counter-clockwise), animated. */
  rotateBy(quarterTurns: number): void;
  /** Slides the view by a screen-space drag (in CSS pixels); it springs back to the target when play resumes. */
  panBy(deltaX: number, deltaY: number): void;

  /** What is under a screen point (CSS pixels relative to the canvas). */
  pick(screenX: number, screenY: number): PickResult;
  /** Screen position (CSS pixels) of a point in tile units at ground level; for floating labels and damage numbers. */
  project(x: number, y: number, heightAboveGround?: number): { x: number; y: number; visible: boolean };

  setHighlights(highlights: Partial<TileHighlights>): void;
  /** Shows a container as open/looted, a device as running, a note as taken, and so on. */
  setInteractableState(id: number, state: { opened?: boolean; activated?: boolean; removed?: boolean }): void;
  /** Adds, replaces or removes the structure drawn on a build plot. */
  setStructure(plotId: number, kind: StructureKind | null): void;
  /** Shows a building's door barricade and window boards; boarded windows no longer glow at night. */
  setBuildingFortification(buildingId: number, state: { doorBarred: boolean; windowsBoarded: boolean }): void;
  /** Swings open the door of a building the player has unlocked (used when restoring a saved game). */
  setBuildingUnlocked(buildingId: number): void;
  /** Stages a moment of foreshadowing in the world: a silhouette, a darting shape, a flicker. Kinds with nothing to see are ignored. */
  showOmen(omen: Omen): void;
  /** Shows an inner door standing open (when it is opened, and when restoring a saved game). */
  setInnerDoorOpen(innerDoorId: number): void;
  /** Tiles that are on fire right now; each burns with a small lasting flame until left out of the next call. */
  setBurningTiles(tiles: readonly GridPoint[]): void;
  /** Shows or hides the ferry at its berth (it leaves after dropping the player off). */
  setFerryVisible(visible: boolean): void;
  /** Places the ferry explicitly (tile units, radians); used by the arrival sequence. */
  setFerryPose(x: number, y: number, rotation: number): void;
  /** A brief effect at a tile: a hit spark, a muzzle flash, a puff of fog as something dies. */
  playEffect(kind: 'hit' | 'miss' | 'gunshot' | 'fire' | 'dispel' | 'pickup' | 'rune', tile: GridPoint): void;

  /** Frees GPU resources. */
  dispose(): void;
}
