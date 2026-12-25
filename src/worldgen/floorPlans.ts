/**
 * Floor plans for buildings with more than one room, drawn as text so that each can be
 * judged by eye. Every place the story leads to has several, and each may also be
 * mirrored, so no two islands need share a layout.
 *
 * The last row is the front wall, with the way in at `D`. The other marks:
 *
 *   #   wall            +   inner door            k   inner door that needs the plan's key
 *   x   inner door only the story opens           j   bulkhead that may or may not have jammed
 *   A   altar table     PP  pew, two tiles wide
 *
 * Any other small letter is floor; the letter says which room it belongs to.
 */
import type { ItemId } from '../content/ids';
import type { BuildingKind } from '../world/types';

/** What a room was used for, which decides everything put in it. A building with one room is simply its own kind. */
export type RoomRole =
  | BuildingKind
  // The chapel and what lies beneath it
  | 'nave' | 'vestry' | 'bell_tower' | 'sacristy' | 'antechamber' | 'ossuary' | 'vault'
  // The light
  | 'watch_room' | 'lamp_room' | 'oil_store' | 'generator_room'
  // The wreck
  | 'hold' | 'crew_quarters' | 'galley' | 'engine_room' | 'captains_cabin'
  // The marsh
  | 'drowned_porch' | 'drowned_nave' | 'sanctum' | 'reed_hut'
  // Dwellings
  | 'home_hall' | 'home_study' | 'home_cellar' | 'kitchen' | 'bedroom' | 'study'
  // Places of work and worship
  | 'office' | 'transmitter_room' | 'robing_room' | 'scriptorium' | 'schoolroom' | 'ice_store' | 'workfloor' | 'storeroom'
  | 'gun_floor' | 'magazine';

export interface FloorPlan {
  /** Back wall first, front wall last; all of one length. */
  rows: readonly string[];
  /** The role of each floor letter. */
  roles: Readonly<Record<string, RoomRole>>;
  /** What opens the doors marked `k`. */
  keyItem?: ItemId;
}

export const WALL_MARK = '#';
export const ENTRANCE_MARK = 'D';
export const ALTAR_MARK = 'A';
export const PEW_MARK = 'P';
export const ORDINARY_DOOR_MARK = '+';
export const KEYED_DOOR_MARK = 'k';
export const STORY_DOOR_MARK = 'x';
export const JAMMED_DOOR_MARK = 'j';
export const INNER_DOOR_MARKS = [ORDINARY_DOOR_MARK, KEYED_DOOR_MARK, STORY_DOOR_MARK, JAMMED_DOOR_MARK] as const;

/** A drawing whose rooms have no particular use yet. */
type Shape = readonly string[];

function furnishShapes(shapes: readonly Shape[], roles: FloorPlan['roles']): FloorPlan[] {
  return shapes.map((rows) => ({ rows, roles }));
}

// ---------------------------------------------------------------------------
// The chapel
// ---------------------------------------------------------------------------

/** What opens the crypt. The same smith fitted the lock on the uncle's cellar. */
export const CRYPT_KEY: ItemId = 'cellar_key';

const CHAPEL_ROLES: FloorPlan['roles'] = {
  n: 'nave', v: 'vestry', t: 'bell_tower', s: 'sacristy', a: 'antechamber', o: 'ossuary', w: 'vault',
};

/** Chapels with the crypt built on behind the chancel, reached from inside. */
export const CHAPELS_WITH_CRYPT: readonly FloorPlan[] = [
  { // Behind the altar, down into the antechamber, and round through the ossuary to the vault.
    roles: CHAPEL_ROLES, keyItem: CRYPT_KEY,
    rows: [
      '#############',
      '#wwwww#ooooo#',
      '#wwwww#ooooo#',
      '#wwwwwxooooo#',
      '#wwwww#ooooo#',
      '#######ooooo#',
      '#aaaaa+ooooo#',
      '#aaaaa#ooooo#',
      '#aaaaa#######',
      '#####k#######',
      '#vvv#nnn#ttt#',
      '#vvv#nAn#ttt#',
      '#vvv#nnn#ttt#',
      '#vvv+nnn#ttt#',
      '#####nnn##+##',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '######D######',
    ],
  },
  { // A vault that the processions walked round, entered by the vestry.
    roles: CHAPEL_ROLES, keyItem: CRYPT_KEY,
    rows: [
      '#############',
      '#ooooooooooo#',
      '#ooooooooooo#',
      '#oo#######oo#',
      '#oo#wwwww#oo#',
      '#oo#wwwww#oo#',
      '#oo#wwwww#oo#',
      '#oo###x###oo#',
      '#ooooooooooo#',
      '#ooooooooooo#',
      '###+#########',
      '#aaaaa#ttttt#',
      '#aaaaa#ttttt#',
      '#aaaaa#ttttt#',
      '##k######+###',
      '#vvv#nnnnnnn#',
      '#vvv+nAnnnnn#',
      '#vvv#nnnnnnn#',
      '#####nnnnnnn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '######D######',
    ],
  },
  { // A long gallery of the dead, with the vault at its far end.
    roles: CHAPEL_ROLES, keyItem: CRYPT_KEY,
    rows: [
      '#############',
      '#wwwwwwwwwww#',
      '#wwwwwwwwwww#',
      '#wwwwwwwwwww#',
      '######x######',
      '#ooooooooooo#',
      '#oo##ooo##oo#',
      '#ooooooooooo#',
      '#oo##ooo##oo#',
      '#ooooooooooo#',
      '#########+###',
      '#sss#aaaaaaa#',
      '#sss#aaaaaaa#',
      '#sss#aaaaaaa#',
      '##+#######k##',
      '#nnnnnnn#vvv#',
      '#nnnnnAn+vvv#',
      '#nnnnnnn#vvv#',
      '#nnnnnnn#####',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '##+##nnPPPPn#',
      '#ttt#nnnnnnn#',
      '#ttt#nnPPPPn#',
      '#ttt#nnnnnnn#',
      '######D######',
    ],
  },
];

/** Chapels whose dead lie in a mausoleum of their own across the burying ground. */
export const CHAPELS_WITHOUT_CRYPT: readonly FloorPlan[] = [
  {
    roles: CHAPEL_ROLES,
    rows: [
      '#############',
      '#vvv#nnn#sss#',
      '#vvv#nAn#sss#',
      '#vvv+nnn+sss#',
      '#####nnn#####',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '#nPPPPnPPPPn#',
      '#nnnnnnnnnnn#',
      '##+##nnnnnnn#',
      '#ttt#nnnnnnn#',
      '#ttt#nnnnnnn#',
      '#ttt#nnnnnnn#',
      '######D######',
    ],
  },
];

/** Its outer door takes the crypt key. */
export const MAUSOLEUMS: readonly FloorPlan[] = [
  {
    roles: CHAPEL_ROLES,
    rows: [
      '###########',
      '#wwww#oooo#',
      '#wwww#oooo#',
      '#wwwwxoooo#',
      '#wwww#oooo#',
      '######oooo#',
      '#ooooooooo#',
      '#ooooooooo#',
      '#####+#####',
      '#aaaaaaaaa#',
      '#aaaaaaaaa#',
      '#####D#####',
    ],
  },
  {
    roles: CHAPEL_ROLES,
    rows: [
      '#########',
      '#wwwwwww#',
      '#wwwwwww#',
      '#wwwwwww#',
      '####x####',
      '#ooooooo#',
      '#oo###oo#',
      '#ooooooo#',
      '#oo###oo#',
      '#ooooooo#',
      '##+######',
      '#aaaaaaa#',
      '#aaaaaaa#',
      '####D####',
    ],
  },
];

// ---------------------------------------------------------------------------
// The light
// ---------------------------------------------------------------------------

const LIGHT_ROLES: FloorPlan['roles'] = { h: 'watch_room', l: 'lamp_room', o: 'oil_store', g: 'generator_room' };

/** The base of the tower. Where a plan lacks an engine or an oil store, those stand in sheds of their own. */
export const LIGHTHOUSES: readonly FloorPlan[] = [
  {
    roles: LIGHT_ROLES,
    rows: [
      '#############',
      '#ooo#lll#ggg#',
      '#ooo#lll#ggg#',
      '#ooo#lll#ggg#',
      '##+###+###+##',
      '#hhhhhhhhhhh#',
      '#hhhhhhhhhhh#',
      '######D######',
    ],
  },
  {
    roles: LIGHT_ROLES,
    rows: [
      '#########',
      '#lllllll#',
      '#lllllll#',
      '#lllllll#',
      '#####+###',
      '#ooo#hhh#',
      '#ooo+hhh#',
      '#ooo#hhh#',
      '#####hhh#',
      '#hhhhhhh#',
      '####D####',
    ],
  },
  { // The stair in the middle, with a passage all the way round it.
    roles: LIGHT_ROLES,
    rows: [
      '###########',
      '#hhhhhhhhh#',
      '#hh#####hh#',
      '#hh#lll#hh#',
      '#hh#lll#hh#',
      '#hh#lll+hh#',
      '#hh#####hh#',
      '#hhhhhhhhh#',
      '#####D#####',
    ],
  },
];

// ---------------------------------------------------------------------------
// The wreck
// ---------------------------------------------------------------------------

const SHIP_ROLES: FloorPlan['roles'] = {
  f: 'hold', q: 'crew_quarters', g: 'galley', e: 'engine_room', c: 'captains_cabin',
};

/** Hulls in one piece, lying along the beach and entered through a hole in the side. */
export const WHOLE_HULLS: readonly FloorPlan[] = [
  {
    roles: SHIP_ROLES,
    rows: [
      '#######################',
      '#cccc#eee#ggg#qqqq#fff#',
      '#cccc#eee#ggg+qqqq#fff#',
      '#ccccxeee#ggg#qqqqjfff#',
      '#cccc#eee+ggg#qqqq#fff#',
      '#cccc#eee#ggg#qqqq#fff#',
      '###########D###########',
    ],
  },
  { // Cabins off a passage that runs the length of the ship.
    roles: SHIP_ROLES,
    rows: [
      '#####################',
      '#cccc#eeee#qqqq#ffff#',
      '#cccc#eeee#qqqq#ffff#',
      '#cccc#eeee#qqqq#ffff#',
      '##x####+#####+####j##',
      '#ggggggggggggggggggg#',
      '#ggggggggggggggggggg#',
      '##########D##########',
    ],
  },
];

/** The two halves of a ship that broke her back, each open where she parted. */
export const BROKEN_STERNS: readonly FloorPlan[] = [
  {
    roles: SHIP_ROLES,
    rows: ['#######', '#ccccc#', '#ccccc#', '#ccccc#', '####x##', '#eeeee#', '#eeeee#', '#eeeee#', '##+####', '#ggggg#', '#ggggg#', '###D###'],
  },
];
export const BROKEN_BOWS: readonly FloorPlan[] = [
  {
    roles: SHIP_ROLES,
    rows: ['#######', '#fffff#', '#fffff#', '#fffff#', '##j####', '#qqqqq#', '#qqqqq#', '#qqqqq#', '###D###'],
  },
];

// ---------------------------------------------------------------------------
// The marsh
// ---------------------------------------------------------------------------

const MARSH_ROLES: FloorPlan['roles'] = { p: 'drowned_porch', s: 'drowned_nave', i: 'sanctum' };

/** Roofless walls about the inmost shrine, whose gate waits for the outer two. */
export const DROWNED_CHAPELS: readonly FloorPlan[] = [
  {
    roles: MARSH_ROLES,
    rows: [
      '###########',
      '#iiii#ssss#',
      '#iiii#ssss#',
      '#iiiixssss#',
      '#iiii#ssss#',
      '######ssss#',
      '#sssssssss#',
      '#sssssssss#',
      '#####+#####',
      '#ppppppppp#',
      '#ppppppppp#',
      '#####D#####',
    ],
  },
  { // One ring of walls inside another: in by the front, all the way round, and in again.
    roles: MARSH_ROLES,
    rows: [
      '#############',
      '#ppppp#sssss#',
      '#ppppp+sssss#',
      '#pp#######ss#',
      '#pp#iiiii#ss#',
      '#pp#iiiii#ss#',
      '#pp#iiiiixss#',
      '#pp#iiiii#ss#',
      '#pp#iiiii#ss#',
      '#pp#######ss#',
      '#pppppp#ssss#',
      '#pppppp#ssss#',
      '######D######',
    ],
  },
  {
    roles: MARSH_ROLES,
    rows: [
      '#########',
      '#iiiiiii#',
      '#iiiiiii#',
      '#iiiiiii#',
      '####x####',
      '#sssssss#',
      '#sssssss#',
      '#ss###ss#',
      '#sssssss#',
      '#sssssss#',
      '##+######',
      '#ppppppp#',
      '#ppppppp#',
      '####D####',
    ],
  },
];

// ---------------------------------------------------------------------------
// The family home
// ---------------------------------------------------------------------------

const HOME_ROLES: FloorPlan['roles'] = { h: 'home_hall', t: 'kitchen', b: 'bedroom', s: 'home_study', z: 'home_cellar' };

export const FAMILY_HOMES: readonly FloorPlan[] = [
  {
    roles: HOME_ROLES, keyItem: 'cellar_key',
    rows: [
      '###############',
      '#ssss#bbbb#zzz#',
      '#ssss#bbbb#zzz#',
      '#ssss#bbbb#zzz#',
      '##+####+####k##',
      '#hhhhhhhhh#ttt#',
      '#hhhhhhhhh+ttt#',
      '#hhhhhhhhh#ttt#',
      '#hhhhhhhhh#ttt#',
      '#######D#######',
    ],
  },
  { // A hall from front to back with the rooms off it.
    roles: HOME_ROLES, keyItem: 'cellar_key',
    rows: [
      '#############',
      '#sss#hhh#zzz#',
      '#sss+hhh#zzz#',
      '#sss#hhhkzzz#',
      '#sss#hhh#zzz#',
      '#####hhh#####',
      '#bbb#hhh#ttt#',
      '#bbb+hhh#ttt#',
      '#bbb#hhh+ttt#',
      '#bbb#hhh#ttt#',
      '######D######',
    ],
  },
  {
    roles: HOME_ROLES, keyItem: 'cellar_key',
    rows: [
      '###############',
      '#zzz#ssss#bbbb#',
      '#zzz#ssss#bbbb#',
      '#zzz#ssss#bbbb#',
      '##k#####+###+##',
      '#tttt#hhhhhhhh#',
      '#tttt#hhhhhhhh#',
      '#tttt+hhhhhhhh#',
      '#tttt#hhhhhhhh#',
      '#######D#######',
    ],
  },
];

// ---------------------------------------------------------------------------
// Shapes shared by lesser buildings
// ---------------------------------------------------------------------------

/** `a` is always the room with the way in. */
const TWO_ROOM_SHAPES: readonly Shape[] = [
  ['#######', '#bbbbb#', '#bbbbb#', '#bbbbb#', '##+####', '#aaaaa#', '#aaaaa#', '###D###'],
  ['#########', '#aaa#bbb#', '#aaa+bbb#', '#aaa#bbb#', '##D######'],
  ['#########', '#bbb#aaa#', '#bbb+aaa#', '#bbb#aaa#', '#####aaa#', '#aaaaaaa#', '####D####'],
];

const THREE_ROOM_SHAPES: readonly Shape[] = [
  ['#########', '#bbb#ccc#', '#bbb#ccc#', '#bbb#ccc#', '##+###+##', '#aaaaaaa#', '#aaaaaaa#', '####D####'],
  ['#############', '#bbb#aaa#ccc#', '#bbb+aaa#ccc#', '#bbb#aaa+ccc#', '#bbb#aaa#ccc#', '######D######'],
  ['#########', '#ccccccc#', '#ccccccc#', '##+######', '#aaa#bbb#', '#aaa+bbb#', '#aaa#bbb#', '#aaa#####', '#aaaaaaa#', '####D####'],
  ['###########', '#ccccccccc#', '#ccccccccc#', '##+########', '#aaaa#bbbb#', '#aaaa+bbbb#', '#aaaa#bbbb#', '##D########'],
];

export const KEEPERS_COTTAGES = furnishShapes(THREE_ROOM_SHAPES, { a: 'kitchen', b: 'bedroom', c: 'study' });
export const GENERATOR_SHEDS = furnishShapes([['######', '#aaaa#', '#aaaa#', '#aaaa#', '##D###']], { a: 'generator_room' });
export const ENGINE_HOUSES = furnishShapes(TWO_ROOM_SHAPES, { a: 'generator_room', b: 'oil_store' });
export const RADIO_STATIONS = furnishShapes(THREE_ROOM_SHAPES, { a: 'office', b: 'generator_room', c: 'transmitter_room' });
export const RADIO_STORES = furnishShapes(TWO_ROOM_SHAPES, { a: 'workfloor', b: 'storeroom' });
export const ROBING_HOUSES = furnishShapes(TWO_ROOM_SHAPES, { a: 'robing_room', b: 'scriptorium' });
export const REED_CUTTERS_HUTS = furnishShapes(TWO_ROOM_SHAPES, { a: 'reed_hut', b: 'bedroom' });
export const SCHOOLHOUSES = furnishShapes(TWO_ROOM_SHAPES, { a: 'schoolroom', b: 'study' });
export const ICE_HOUSES = furnishShapes(TWO_ROOM_SHAPES, { a: 'workfloor', b: 'ice_store' });
export const CANNERIES = furnishShapes(THREE_ROOM_SHAPES, { a: 'workfloor', b: 'office', c: 'storeroom' });
export const BATTERIES = furnishShapes(THREE_ROOM_SHAPES, { a: 'gun_floor', b: 'office', c: 'magazine' });
