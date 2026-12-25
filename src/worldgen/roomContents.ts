/**
 * What each kind of room holds: the furniture that shows what it was for, the containers
 * worth searching, and the looks of the curios that would belong there.
 */
import type { LootTableId } from '../content/ids';
import type { ContainerKind, CurioLook, DeviceSpot, NoteSpot, PropKind } from '../world/types';
import type { RoomRole } from './floorPlans';

export type Placement = 'wall' | 'middle';

export interface FurniturePlan {
  kind: PropKind;
  placement: Placement;
  count: number;
}

export interface ContainerPlan {
  kind: ContainerKind;
  lootTable: LootTableId;
  /** 0..1; how likely this container is to be there at all. Defaults to certain. */
  chance?: number;
}

export interface RoomContents {
  devices?: readonly DeviceSpot['kind'][];
  containers: readonly ContainerPlan[];
  furniture?: readonly FurniturePlan[];
  /** Beds stand with their heads to a wall. */
  beds?: number;
  /** Chance of a rug by the door. */
  rugChance?: number;
  /** Things that lie about the floor without being in the way. */
  litter?: readonly { kind: 'candles' | 'bones' | 'strange_growth'; count: number }[];
  /** Curios that would not look out of place, likeliest first when a building has none yet. */
  curios: readonly CurioLook[];
  /** What was written here, when that differs from the rest of the site. */
  noteTheme?: NoteSpot['theme'];
}

const wall = (kind: PropKind, count = 1): FurniturePlan => ({ kind, placement: 'wall', count });
const middle = (kind: PropKind, count = 1): FurniturePlan => ({ kind, placement: 'middle', count });
const holds = (kind: ContainerKind, lootTable: LootTableId, chance = 1): ContainerPlan => ({ kind, lootTable, chance });

export const ROOM_CONTENTS: Record<RoomRole, RoomContents> = {
  // Buildings of one room -----------------------------------------------------
  house: {
    containers: [
      holds('cupboard', 'kitchen'), holds('chest', 'bedroom'), holds('medicine_cabinet', 'medical', 0.3),
      holds('desk', 'office', 0.25), holds('crate', 'junk', 0.2),
    ],
    furniture: [wall('stove'), middle('table'), wall('chair')], beds: 1, rugChance: 0.6,
    curios: ['portrait', 'grandfather_clock', 'mirror', 'piano', 'bookshelf', 'loose_boards', 'writing_desk'],
  },
  shop: {
    containers: [
      holds('cupboard', 'general_store'), holds('crate', 'general_store'), holds('barrel', 'general_store'),
      holds('medicine_cabinet', 'medical'),
    ],
    furniture: [middle('counter', 2), wall('bookshelf', 1)],
    curios: ['strongbox', 'grandfather_clock', 'loose_boards'],
  },
  tavern: {
    containers: [
      holds('barrel', 'tavern'), holds('cupboard', 'tavern'), holds('crate', 'kitchen'), holds('locker', 'tavern', 0.5),
    ],
    furniture: [middle('counter', 2), wall('stove'), middle('table'), middle('chair', 2)], rugChance: 0.6,
    curios: ['piano', 'ship_wheel', 'mirror', 'ship_bell', 'trapdoor'],
  },
  barn: {
    containers: [holds('crate', 'farm'), holds('barrel', 'farm'), holds('toolbox_bench', 'workshop')],
    furniture: [wall('hay_bale', 5), wall('woodpile')],
    curios: ['trapdoor', 'loose_boards', 'machine'],
  },
  shed: {
    containers: [holds('toolbox_bench', 'workshop'), holds('crate', 'junk', 0.6)],
    furniture: [wall('woodpile')],
    curios: ['loose_boards', 'machine', 'strongbox'],
  },
  cabin: {
    containers: [holds('chest', 'bedroom'), holds('cupboard', 'kitchen'), holds('toolbox_bench', 'workshop', 0.3)],
    furniture: [wall('stove'), wall('chair')], beds: 1, rugChance: 0.6,
    curios: ['loose_boards', 'portrait', 'strongbox', 'mirror', 'trapdoor'],
  },
  boathouse: {
    containers: [holds('crate', 'fishing'), holds('barrel', 'fishing'), holds('toolbox_bench', 'workshop')],
    furniture: [middle('table')],
    curios: ['ship_wheel', 'ship_bell', 'machine', 'loose_boards'],
  },
  ferry_office: {
    containers: [holds('desk', 'office'), holds('cupboard', 'office')],
    furniture: [middle('counter'), wall('chair')],
    curios: ['map_table', 'grandfather_clock', 'ship_bell'],
  },
  ruin: {
    containers: [holds('chest', 'junk'), holds('crate', 'workshop', 0.5)],
    furniture: [middle('boulder')],
    curios: ['loose_boards', 'strongbox', 'trapdoor'],
  },
  // These always have a floor plan; the entries only complete the table.
  ship_hull: { containers: [], curios: ['ship_wheel'] },
  family_home: { containers: [], curios: ['portrait'] },
  church: { containers: [], curios: ['altar_niche'] },
  lighthouse: { containers: [], curios: ['lever'] },
  radio_station: { containers: [], curios: ['machine'] },
  crypt: { containers: [], curios: ['altar_niche'] },

  // The chapel ----------------------------------------------------------------
  nave: {
    containers: [holds('offering_bowl', 'cult_cache')],
    curios: ['altar_niche', 'portrait', 'loose_boards'],
  },
  vestry: {
    containers: [holds('chest', 'church'), holds('desk', 'church')],
    curios: ['writing_desk', 'mirror', 'strongbox', 'portrait'],
  },
  bell_tower: {
    containers: [holds('cupboard', 'church')],
    curios: ['ship_bell', 'lever', 'loose_boards'],
  },
  sacristy: {
    containers: [holds('cupboard', 'church'), holds('chest', 'church', 0.5)],
    furniture: [wall('bookshelf')],
    curios: ['bookshelf', 'loose_boards', 'grandfather_clock'],
  },
  antechamber: {
    containers: [holds('offering_bowl', 'cult_cache')],
    litter: [{ kind: 'candles', count: 2 }],
    curios: ['altar_niche', 'mirror', 'lever'],
  },
  ossuary: {
    containers: [holds('corpse', 'corpse'), holds('chest', 'cult_cache')],
    litter: [{ kind: 'bones', count: 6 }, { kind: 'candles', count: 2 }],
    curios: ['altar_niche', 'gravestone', 'loose_boards', 'idol'],
  },
  vault: {
    containers: [holds('chest', 'cult_cache')],
    litter: [{ kind: 'candles', count: 3 }, { kind: 'bones', count: 2 }],
    curios: ['idol', 'altar_niche', 'trapdoor'],
  },

  // The light -----------------------------------------------------------------
  watch_room: {
    containers: [holds('locker', 'fishing'), holds('desk', 'office')],
    furniture: [wall('chair')],
    curios: ['map_table', 'grandfather_clock', 'ship_bell'], noteTheme: 'official',
  },
  lamp_room: {
    devices: ['lighthouse_lamp'],
    containers: [holds('chest', 'workshop')],
    curios: ['lever', 'machine', 'mirror'], noteTheme: 'official',
  },
  oil_store: {
    containers: [holds('barrel', 'workshop'), holds('crate', 'junk', 0.6)],
    curios: ['machine', 'loose_boards', 'strongbox'],
  },
  generator_room: {
    devices: ['generator'],
    containers: [holds('toolbox_bench', 'workshop')],
    curios: ['machine', 'lever'], noteTheme: 'official',
  },

  // The wreck -----------------------------------------------------------------
  hold: {
    containers: [holds('crate', 'shipwreck'), holds('barrel', 'fishing'), holds('crate', 'shipwreck', 0.6)],
    curios: ['strongbox', 'idol', 'loose_boards'],
  },
  crew_quarters: {
    containers: [holds('locker', 'shipwreck'), holds('chest', 'bedroom', 0.7)], beds: 1,
    curios: ['mirror', 'portrait', 'loose_boards'], noteTheme: 'villager',
  },
  galley: {
    containers: [holds('cupboard', 'kitchen')],
    furniture: [wall('stove')],
    curios: ['ship_bell', 'loose_boards', 'trapdoor'], noteTheme: 'villager',
  },
  engine_room: {
    containers: [holds('toolbox_bench', 'workshop')],
    curios: ['machine', 'lever'], noteTheme: 'official',
  },
  captains_cabin: {
    containers: [holds('desk', 'office')],
    curios: ['map_table', 'ship_wheel', 'mirror', 'portrait'], noteTheme: 'official',
  },

  // The marsh -----------------------------------------------------------------
  drowned_porch: {
    containers: [holds('corpse', 'corpse')],
    litter: [{ kind: 'bones', count: 2 }, { kind: 'strange_growth', count: 3 }],
    curios: ['altar_niche', 'ship_bell', 'cairn'],
  },
  drowned_nave: {
    containers: [holds('offering_bowl', 'cult_cache')],
    litter: [{ kind: 'strange_growth', count: 5 }, { kind: 'candles', count: 2 }],
    curios: ['idol', 'altar_niche', 'gravestone'],
  },
  sanctum: {
    devices: ['shrine'],
    containers: [holds('offering_bowl', 'cult_cache')],
    litter: [{ kind: 'candles', count: 4 }, { kind: 'strange_growth', count: 3 }],
    curios: ['idol', 'altar_niche', 'well_head'],
  },
  reed_hut: {
    containers: [holds('barrel', 'fishing'), holds('cupboard', 'kitchen')],
    furniture: [wall('stove')],
    curios: ['loose_boards', 'map_table', 'mirror'], noteTheme: 'villager',
  },

  // The uncle's house ---------------------------------------------------------
  home_hall: {
    containers: [holds('cupboard', 'family_home')],
    furniture: [middle('table'), wall('chair', 2)], rugChance: 1,
    curios: ['grandfather_clock', 'portrait', 'piano'],
  },
  home_study: {
    devices: ['uncle_desk'],
    containers: [holds('chest', 'family_home')],
    furniture: [wall('bookshelf')], rugChance: 1,
    curios: ['bookshelf', 'strongbox', 'map_table'],
  },
  home_cellar: {
    containers: [holds('crate', 'workshop'), holds('barrel', 'kitchen')],
    curios: ['machine', 'lever', 'trapdoor'],
  },

  // Dwellings -----------------------------------------------------------------
  kitchen: {
    containers: [holds('cupboard', 'kitchen'), holds('medicine_cabinet', 'medical', 0.6)],
    furniture: [wall('stove'), wall('chair')],
    curios: ['loose_boards', 'grandfather_clock', 'trapdoor'],
  },
  bedroom: {
    containers: [holds('chest', 'bedroom')], beds: 1, rugChance: 0.5,
    curios: ['mirror', 'portrait', 'loose_boards'],
  },
  study: {
    containers: [holds('desk', 'office')],
    furniture: [wall('chair')],
    curios: ['writing_desk', 'bookshelf', 'strongbox'],
  },

  // Work and worship ----------------------------------------------------------
  office: {
    containers: [holds('desk', 'office'), holds('locker', 'military', 0.6)],
    furniture: [wall('chair')],
    curios: ['map_table', 'strongbox', 'writing_desk'], noteTheme: 'official',
  },
  transmitter_room: {
    devices: ['radio_transmitter'],
    containers: [holds('toolbox_bench', 'workshop')],
    curios: ['machine', 'lever'], noteTheme: 'official',
  },
  robing_room: {
    containers: [holds('locker', 'cult_cache')],
    litter: [{ kind: 'candles', count: 2 }],
    curios: ['mirror', 'idol', 'portrait'], noteTheme: 'cult',
  },
  scriptorium: {
    containers: [holds('desk', 'cult_cache'), holds('cupboard', 'church', 0.5)],
    litter: [{ kind: 'candles', count: 2 }],
    curios: ['bookshelf', 'writing_desk', 'altar_niche'], noteTheme: 'cult',
  },
  schoolroom: {
    containers: [holds('cupboard', 'office')],
    furniture: [middle('table'), middle('chair', 2)],
    curios: ['piano', 'map_table', 'bookshelf'],
  },
  ice_store: {
    containers: [holds('crate', 'fishing'), holds('barrel', 'kitchen')],
    curios: ['trapdoor', 'loose_boards', 'strongbox'],
  },
  workfloor: {
    containers: [holds('crate', 'fishing'), holds('toolbox_bench', 'workshop')],
    furniture: [middle('table')],
    curios: ['machine', 'lever', 'loose_boards'],
  },
  storeroom: {
    containers: [holds('crate', 'junk'), holds('barrel', 'fishing'), holds('locker', 'workshop', 0.5)],
    curios: ['strongbox', 'trapdoor', 'loose_boards'],
  },
  gun_floor: {
    containers: [holds('locker', 'military'), holds('corpse', 'corpse', 0.5)],
    curios: ['machine', 'map_table', 'lever'], noteTheme: 'official',
  },
  magazine: {
    containers: [holds('crate', 'military'), holds('crate', 'workshop', 0.6)],
    curios: ['strongbox', 'trapdoor', 'loose_boards'], noteTheme: 'official',
  },
};

/** Curios that stand out on the floor or lie in it; the rest have their backs to a wall. */
export const CURIOS_IN_THE_MIDDLE: ReadonlySet<CurioLook> = new Set([
  'map_table', 'trapdoor', 'loose_boards', 'ship_wheel', 'well_head', 'cairn', 'gravestone',
]);
