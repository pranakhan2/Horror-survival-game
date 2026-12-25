/**
 * The shape of a generated island.
 *
 * World generation (src/worldgen) produces one `IslandData` from a seed. It is the
 * static stage: terrain, roads, buildings, scenery, and where interesting things
 * start out. It never changes during play; everything that changes (who is alive,
 * what has been looted, which doors are open) lives in the `GameState` (src/sim/types.ts).
 *
 * Because it is fully determined by the seed, a saved game stores only the seed and
 * regenerates the island on load.
 */
import type { Direction, GridPoint, Rect } from '../core/grid';
import type { ItemId, LootTableId, MonsterKind } from '../content/ids';

/** Tiles along each edge of the square island map. */
export const MAP_SIZE = 256;

/** Elevation (in world units) of the water surface. Land tiles sit above it. */
export const SEA_LEVEL = 0;

/** Ground type of a tile, stored one byte per tile in `IslandData.terrain`. */
export enum Terrain {
  DeepWater = 0,   // open sea; impassable
  ShallowWater,    // wading depth; impassable except where worldgen leaves it walkable (marsh fringes)
  Beach,           // sand and shingle
  Grass,           // open meadow
  Forest,          // forest floor; trees stand here as props
  Marsh,           // boggy ground; walkable but slow, home of lurkers
  Rock,            // bare stone, walkable
  Cliff,           // too steep; impassable
  Road,            // the road network: asphalt in the village, gravel beyond it; two tiles wide
  Path,            // narrow dirt footpath
  Farmland,        // ploughed fields
  Planks,          // wooden pier and boardwalk
  Floor,           // inside a building
  Pavement,        // sidewalk beside a village street
}

/** How much slower than a road each terrain is to walk on (1 = full speed). Indexed by `Terrain`. */
export const TERRAIN_MOVE_COST: readonly number[] = [
  Infinity, 3, 1.3, 1.2, 1.5, 2.2, 1.4, Infinity, 1, 1.1, 1.4, 1, 1, 1,
];

// ---------------------------------------------------------------------------
// Sites: named places on the island
// ---------------------------------------------------------------------------

export type SiteKind =
  | 'ferry_dock'       // where the game begins
  | 'village'          // the main settlement: houses, shop, tavern
  | 'family_home'      // the uncle's house; becomes the player's base
  | 'church'
  | 'cemetery'
  | 'lighthouse'
  | 'ritual_site'      // where the cult's ritual went wrong; the heart of the fog
  | 'farm'
  | 'cabin'            // an isolated dwelling in the woods
  | 'radio_tower'
  | 'shipwreck'
  | 'quarry'
  | 'fishing_camp'
  | 'standing_stones'  // ancient ring; rune puzzle
  | 'campsite'         // abandoned tents; someone was hiding here
  | 'marsh_shrine';    // a small cult shrine

export interface Site {
  /** Index into `IslandData.sites`. */
  id: number;
  kind: SiteKind;
  /** Generated proper name, e.g. "Harrow's Rest" or "St. Brannoc's". */
  name: string;
  centre: GridPoint;
  /** Approximate extent in tiles; the site is "discovered" when the player comes within it. */
  radius: number;
  /** 0 (safe) .. 1 (deadly). Drives monster placement and loot quality. */
  danger: number;
}

// ---------------------------------------------------------------------------
// Buildings
// ---------------------------------------------------------------------------

export type BuildingKind =
  | 'house' | 'family_home' | 'shop' | 'tavern' | 'church' | 'lighthouse'
  | 'barn' | 'shed' | 'cabin' | 'boathouse' | 'radio_station' | 'ferry_office' | 'crypt' | 'ruin'
  | 'ship_hull'; // the wreck: a steel hull lying on the shore, entered through a breach; drawn as a ship, not a house

/**
 * A building occupies `footprint` on the grid. Its outer ring of tiles is wall
 * (blocked), except the `door` tile; the tiles inside are `Terrain.Floor`.
 * The renderer draws walls and a roof, and hides the roof while the player is inside.
 */
export interface Building {
  /** Index into `IslandData.buildings`. */
  id: number;
  siteId: number;
  kind: BuildingKind;
  footprint: Rect;
  /** The walkable gap in the wall ring. */
  door: GridPoint;
  /** Which way the door faces, looking out of the building. */
  doorFacing: Direction;
  /** Item that unlocks the door, or null when the door is open. A crowbar or lockpick may also work (sim's decision). */
  keyItem: ItemId | null;
  /** Seed for cosmetic variation: wall colour, roof shape, boarded windows, decay. */
  styleSeed: number;
  /** A ruin has broken walls and no roof. */
  ruined: boolean;
}

// ---------------------------------------------------------------------------
// Props: scenery with no game state
// ---------------------------------------------------------------------------

export type PropKind =
  // Vegetation
  | 'pine' | 'oak' | 'dead_tree' | 'birch' | 'bush' | 'reeds' | 'tall_grass' | 'stump' | 'fallen_log' | 'mushrooms'
  // Stone
  | 'rock' | 'boulder' | 'standing_stone'
  // Man-made, outdoors
  | 'fence' | 'stone_wall' | 'gravestone' | 'cross_grave' | 'lamppost' | 'signpost' | 'well' | 'scarecrow'
  | 'hay_bale' | 'cart' | 'wrecked_car' | 'abandoned_truck' | 'rowboat' | 'fishing_nets' | 'dock_post'
  | 'tent' | 'dead_campfire' | 'woodpile' | 'bench' | 'antenna_mast' | 'ship_hull'
  // Cult and uncanny
  | 'ritual_pillar' | 'effigy' | 'candles' | 'strange_growth' | 'bones'
  // Furniture (inside buildings)
  | 'bed' | 'table' | 'chair' | 'bookshelf' | 'stove' | 'pew' | 'altar_table' | 'counter' | 'rug';

export interface Prop {
  kind: PropKind;
  /** Position in tile units; may sit anywhere within a tile (e.g. 12.3, 40.8). */
  x: number;
  y: number;
  /** Rotation about the vertical axis, radians. */
  rotation: number;
  /** Uniform size multiplier; 1 is the model's natural size. */
  scale: number;
  /** Picks a visual variant of the model. Any integer. */
  variant: number;
  /** True when the prop glows after dark (lit lampposts, candles). */
  emitsLight?: boolean;
}

// ---------------------------------------------------------------------------
// Interactables: things the player can tap and use
// ---------------------------------------------------------------------------

export type ContainerKind =
  | 'cupboard' | 'chest' | 'crate' | 'barrel' | 'locker' | 'desk' | 'medicine_cabinet' | 'toolbox_bench'
  | 'car_trunk' | 'corpse' | 'washed_up_debris' | 'offering_bowl' | 'safe';

/** How a locked container or device can be opened. */
export type LockSpec =
  | { type: 'key'; item: ItemId }
  | { type: 'pickable' }                       // lockpick set or crowbar
  | { type: 'code'; digits: string; clueNoteId: number }; // digits are revealed by the note with this interactable id

interface InteractableBase {
  /** Index into `IslandData.interactables`. */
  id: number;
  /** The tile it stands on. That tile is blocked; the player uses it from an adjacent tile. */
  tile: GridPoint;
  siteId: number;
  /** Building it is inside, or null when outdoors. */
  buildingId: number | null;
  /** Rotation about the vertical axis, radians. */
  rotation: number;
}

/** Something to search for items. */
export interface ContainerSpot extends InteractableBase {
  type: 'container';
  kind: ContainerKind;
  lootTable: LootTableId;
  /** 0..1; higher gives more and better loot. Usually the site's danger. */
  richness: number;
  lock: LockSpec | null;
  /** Items guaranteed to be inside, in addition to the rolled loot (keys, quest objects). */
  guaranteed: { item: ItemId; quantity: number }[];
}

/** A readable scrap: letter, diary page, cult tract. Its text is written by the story system. */
export interface NoteSpot extends InteractableBase {
  type: 'note';
  /** What kind of writing to generate. */
  theme: 'villager' | 'cult' | 'uncle' | 'official' | 'warning';
  /** When set, this note reveals the code for the safe with that interactable id. */
  revealsCodeFor: number | null;
}

/** A device that is part of a puzzle or the main story. Behaviour belongs to the story system. */
export interface DeviceSpot extends InteractableBase {
  type: 'device';
  kind:
    | 'generator'         // needs fuel and a fuse; powers its site (lighthouse lamp, radio tower)
    | 'radio_transmitter' // works once its site has power
    | 'lighthouse_lamp'   // lighting it thins the fog nearby
    | 'rune_stone'        // one of several at the standing stones; must be touched in the right order
    | 'ritual_altar'      // the finale happens here
    | 'uncle_desk'        // in the family home study; starts the main mystery
    | 'ferry_ramp'        // at the dock; the way off the island
    | 'grave'             // the uncle's grave
    | 'shrine'            // minor cult shrine; can be cleansed
    | 'curio';            // something to examine or work; what it means is the story's choice for this playthrough
  /** For rune stones: which glyph (0-based) this stone carries. */
  glyph?: number;
  /** For curios: what the thing is, so that it can be drawn. */
  look?: CurioLook;
}

/**
 * The things world generation scatters as hooks for the story to give meaning to. A curio has
 * no behaviour of its own: each playthrough the story decides which of them matter and why.
 */
export type CurioLook =
  | 'portrait' | 'mirror' | 'bookshelf' | 'writing_desk' | 'map_table' | 'piano' | 'grandfather_clock'
  | 'strongbox' | 'loose_boards' | 'trapdoor' | 'lever' | 'machine' | 'ship_wheel' | 'ship_bell'
  | 'idol' | 'altar_niche' | 'tide_pool' | 'gravestone' | 'well_head' | 'cairn';

/** A door inside a building, dividing it into rooms. Closed doors block movement and sight. */
export interface InnerDoor {
  /** Index into `IslandData.innerDoors`. */
  id: number;
  buildingId: number;
  tile: GridPoint;
  /** Item that unlocks it, or null when it needs no key. */
  keyItem: ItemId | null;
  /** True when only the story can open it (a sealed crypt, a door that waits for a rite); no key or tool will. */
  storyLocked: boolean;
}

export type Interactable = ContainerSpot | NoteSpot | DeviceSpot;

// ---------------------------------------------------------------------------
// Starting populations
// ---------------------------------------------------------------------------

export interface MonsterSpawn {
  kind: MonsterKind;
  tile: GridPoint;
  /** Site this monster haunts, or null for a wanderer in the wilds. */
  siteId: number | null;
}

export interface SurvivorSpawn {
  tile: GridPoint;
  siteId: number;
  buildingId: number | null;
}

/** A 2x2-tile patch of the family home's yard where the player may build one structure. */
export interface BuildPlot {
  id: number;
  /** North-west tile of the 2x2 patch. All four tiles are walkable until built on. */
  tile: GridPoint;
}

// ---------------------------------------------------------------------------
// The island
// ---------------------------------------------------------------------------

export interface IslandData {
  seed: string;
  /** Always `MAP_SIZE`; stored for convenience. */
  size: number;
  /** Generated name of the island, e.g. "Morrow Isle". */
  name: string;

  /** Per-tile ground height in world units (index with `tileIndex`). Sea floor is negative. */
  elevation: Float32Array;
  /** Per-tile `Terrain` value. */
  terrain: Uint8Array;
  /** Per-tile 1 when nothing can ever walk there (water, cliffs, walls, large props, interactables). */
  blocked: Uint8Array;
  /** Per-tile 1 when the tile stops line of sight (walls, dense trees, boulders). */
  opaque: Uint8Array;
  /** Per-tile site id, or -1 when the tile belongs to no site. */
  siteAt: Int16Array;
  /** Per-tile building id whose footprint covers the tile (walls included), or -1. */
  buildingAt: Int16Array;

  sites: Site[];
  buildings: Building[];
  props: Prop[];
  interactables: Interactable[];
  monsterSpawns: MonsterSpawn[];
  survivorSpawns: SurvivorSpawn[];
  buildPlots: BuildPlot[];

  /** Quick lookups for the places the story always needs. Values are site ids. */
  landmarks: {
    ferryDock: number;
    village: number;
    familyHome: number;
    church: number;
    cemetery: number;
    lighthouse: number;
    ritualSite: number;
    standingStones: number;
    radioTower: number;
  };
  /** Building id of the uncle's house. */
  familyHomeBuildingId: number;
  /** Where the player stands after driving off the ferry (on the dock). */
  playerStart: GridPoint;
  /** Doors inside buildings. Larger buildings, above all the chapter locations, have several rooms. */
  innerDoors: InnerDoor[];
  /**
   * Where the player's own car stands on the dock, in tile units, and its heading in radians
   * (a multiple of a quarter turn). The car is about 2.6 tiles long and 1 wide; world
   * generation marks the three tiles under it as blocked so nothing walks through it.
   */
  playerCar: { x: number; y: number; rotation: number };
  /** Where the docked ferry is drawn, in tile units, and its heading in radians. */
  ferryBerth: { x: number; y: number; rotation: number };
  /** The correct order in which to touch the rune stones (glyph numbers). */
  runeOrder: number[];
}
