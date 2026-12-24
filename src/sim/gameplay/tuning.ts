/**
 * Every number that shapes how the gameplay systems feel, in one place.
 * Item and monster stats live with their definitions in src/content.
 */
import type { ItemId, MonsterKind } from '../../content/ids';
import type { ItemStack } from '../../content/defs';
import type { MonsterMood } from '../types';

// -- New game ---------------------------------------------------------------

/** What the player carries off the ferry, beyond what is already loaded in the flashlight. */
export const STARTING_KIT: readonly ItemStack[] = [
  { item: 'family_home_key', quantity: 1 },
  { item: 'tire_iron', quantity: 1 },
  { item: 'flashlight', quantity: 1 },
  { item: 'batteries', quantity: 2 },
  { item: 'family_photo', quantity: 1 },
  { item: 'bandage', quantity: 2 },
  { item: 'canned_food', quantity: 1 },
  { item: 'matches', quantity: 1 },
];
export const STARTING_WEAPON: ItemId = 'tire_iron';
export const STARTING_LIGHT: ItemId = 'flashlight';

// -- Time stepping ----------------------------------------------------------

/** Long frames are simulated in slices no longer than this many seconds, so nothing tunnels past anything. */
export const MAX_STEP_SECONDS = 0.25;

// -- Collapse ---------------------------------------------------------------

/** Game hours lost between blacking out and coming to. */
export const COLLAPSE_HOURS = 6;
export const COLLAPSE_WAKING_HEALTH_SHARE = 0.5;
export const COLLAPSE_MIN_SANITY = 40;
/** Seconds after waking during which nothing closes in. */
export const WAKING_GRACE_SECONDS = 15;

// -- Doors and locks --------------------------------------------------------

export const FORCE_LOCK_MINUTES = 8;
export const PICK_LOCK_MINUTES = 5;
/** Tiles over which a crowbar at work is heard. */
export const FORCE_LOCK_NOISE = 14;

// -- Stash and crafting -----------------------------------------------------

export const STASH_BASE_SLOTS = 30;
export const STASH_STORAGE_BONUS_SLOTS = 30;
/** The player counts as "at" a base structure within this many tiles of the house. */
export const STATION_RANGE_TILES = 10;

// -- Reusable items ---------------------------------------------------------

/** Items that are not used up, and the game minutes before they help again. */
export const REUSABLE_ITEM_COOLDOWN_MINUTES: Partial<Record<ItemId, number>> = { family_photo: 12 * 60 };

// -- Sanity (all rates are per game minute) ---------------------------------

/** Outdoors at night with no light. A whole night of it costs about 50. */
export const DARKNESS_DRAIN = 0.085;
/** Extra while standing in the ritual site, day or night. */
export const RITUAL_SITE_DRAIN = 0.25;
/** Tiles within which an aware monster frays the nerves. */
export const DREAD_RANGE_TILES = 6;
/** However many monsters are near, dread never exceeds this. */
export const MAX_DREAD = 3;
export const DAYLIGHT_REGAIN = 0.03;
/** Inside the established family home, at any hour. */
export const HOME_REGAIN = 0.16;

export const LOW_SANITY_THRESHOLD = 35;
/** Chance per game minute of a whisper line when sanity is low. */
export const WHISPER_CHANCE_PER_MINUTE = 0.045;
/** Chance per game minute of a hallucination when sanity is low. */
export const HALLUCINATION_CHANCE_PER_MINUTE = 0.03;
export const MAX_HALLUCINATIONS = 2;
export const HALLUCINATION_MIN_DISTANCE = 7;
export const HALLUCINATION_MAX_DISTANCE = 11;
export const HALLUCINATION_LIFETIME_SECONDS = 28;
/** A figment reaching the player vanishes and takes this much sanity with it. */
export const HALLUCINATION_TOUCH_SANITY = 4;

// -- Monsters while exploring -----------------------------------------------

export const STARTING_MOOD: Record<MonsterKind, MonsterMood> = {
  fogwalker: 'roaming',
  thrall: 'roaming',
  gaunt_hound: 'roaming',
  mire_lurker: 'dormant',
  whisperer: 'roaming',
  tide_horror: 'dormant',
  unraveled: 'dormant',
};
/** When thinning monsters for gentler levels: randomness, in tiles, in how near the first walk a spawn counts as being. */
export const POPULATION_JITTER_TILES = 12;
/** Monsters farther from the player than this are left frozen. */
export const SIMULATION_RANGE_TILES = 40;
export const ROAM_RADIUS_TILES = 6;
export const ROAM_THINK_MIN_SECONDS = 3;
export const ROAM_THINK_MAX_SECONDS = 9;
/** How far monsters see by day (through fog), as a share of `MonsterDef.sightRange`. */
export const DAY_SIGHT_MULTIPLIER = 0.8;
/** By night, against a player with no light. */
export const DARK_SIGHT_MULTIPLIER = 0.45;
/** By night, against a player carrying a lit lamp. */
export const LIT_SIGHT_MULTIPLIER = 1.1;
/** Dormant monsters that are not ambushers sleep lightly. */
export const DORMANT_SIGHT_MULTIPLIER = 0.5;
export const AMBUSH_RANGE_TILES = 2.5;
export const STALK_SPEED_MULTIPLIER = 1.7;
/** Combat begins when a stalker with a clear view gets this close. */
export const ENGAGE_RANGE_TILES = 3;
/** Beyond this the player is getting away and the stalker loses interest quickly. */
export const LOSE_INTEREST_RANGE_TILES = 18;
/** Seconds a stalker keeps coming after losing sight of the player. */
export const STALK_MEMORY_SECONDS = 10;
/** Memory drains this many times faster beyond the lose-interest range. */
export const FAR_MEMORY_DRAIN = 4;
/** A noise keeps a monster searching for this long. */
export const NOISE_MEMORY_SECONDS = 26;
/** Seconds knocked off a stalker's memory each time it finds no way to the player. */
export const BLOCKED_MEMORY_PENALTY_SECONDS = 3;
/** After giving up, a monster walks home and ignores the player for this long. */
export const WITHDRAW_SECONDS = 15;
/** Tiles a monster's path search may examine. Keeps many monsters cheap. */
export const MONSTER_PATH_EXPANSIONS = 1500;
/** The player may start a fight with something this many tiles away. */
export const PLAYER_ENGAGE_RANGE_TILES = 12;

// -- Combat -----------------------------------------------------------------

/** Aware or watching monsters within this many tiles are in the fight from the start. */
export const COMBAT_JOIN_RANGE_TILES = 8;
/** No more than this many enemies at once; others wait their turn in the fog. */
export const MAX_COMBAT_ENEMIES = 7;
/** Monsters drawn by noise come from no farther than this. */
export const REINFORCEMENT_RANGE_TILES = 30;
export const MARSH_ACTION_COST = 2;
export const EQUIP_ACTION_COST = 1;
export const FOLLOWER_ACTION_POINTS = 5;
/** Followers fight a little worse than the player with the same weapon. */
export const FOLLOWER_ACCURACY_MULTIPLIER = 0.85;
export const FOLLOWER_RETREAT_HEALTH_SHARE = 0.3;
/** Firearms are at full accuracy within this distance, then lose some per tile. */
export const FIREARM_STEADY_RANGE_TILES = 2;
export const FIREARM_FALLOFF_PER_TILE = 0.035;
export const MIN_HIT_CHANCE = 0.1;
/** Swinging at shapes in the dark. */
export const DARKNESS_ACCURACY_PENALTY = 0.1;
/** Thrown fire this close would catch the thrower. */
export const MIN_SPLASH_THROW_DISTANCE = 2;
/** Ghouls hit more often while a packmate is also at the victim. */
export const PACK_ACCURACY_BONUS = 0.1;
/** Ranged attackers back away from anything closer than this. */
export const RANGED_PREFERRED_DISTANCE = 4;
/** Lesser monsters below this share of health may run. */
export const MONSTER_FLEE_HEALTH_SHARE = 0.3;
export const MONSTER_FLEE_CHANCE = 0.35;
/** A running monster this far from its enemies has left the fight. */
export const MONSTER_ESCAPED_TILES = 6;
/** Chance that something with claws opens its turn with a ranged attack instead of closing in. */
export const OPENING_RANGED_ATTACK_CHANCE = 0.4;

/** With nothing closer than this, running away always works. */
export const SAFE_FLEE_DISTANCE_TILES = 6;
export const FLEE_ACTION_COST = 2;
export const FLEE_BASE_CHANCE = 0.65;
/** Each enemy within the safe distance beyond the first makes escape harder. */
export const FLEE_PENALTY_PER_EXTRA_ENEMY = 0.12;
/** An adjacent enemy has a hand on your coat. */
export const FLEE_PENALTY_WHEN_ADJACENT = 0.2;
export const FLEE_MIN_CHANCE = 0.1;
/** Seconds after an escape during which stalkers cast about and do not close in. */
export const FLEE_HEAD_START_SECONDS = 4;

/** Weapon stats for bare hands. */
export const UNARMED_WEAPON = {
  style: 'melee', minDamage: 3, maxDamage: 6, accuracy: 0.75, range: 1, actionCost: 2, noise: 2,
} as const;
