/**
 * Every number that shapes how the gameplay systems feel, in one place.
 * Item and monster stats live with their definitions in src/content.
 */
import type { ItemId, MonsterKind } from '../../content/ids';
import type { ItemStack } from '../../content/defs';
import type { CombatCondition, MonsterMood } from '../types';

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
export const WAKING_GRACE_SECONDS = 24;

// -- Running ----------------------------------------------------------------

/** Tiles over which running feet are heard; about as far as the Changed see by day, but through walls, fog and dark. */
export const RUN_NOISE = 7;
/** Seconds he keeps running after the last of them gives up, so that he does not falter in the middle of a chase. */
export const RUN_LINGER_SECONDS = 4;
/** Seconds he can run at a stretch: more than enough to lose anything slower than he is. Got back at the same rate. */
export const RUN_BREATH_SECONDS = 14;
/** Seconds he must then walk. Both are scaled by `recovery` for the difficulty. */
export const WINDED_SECONDS = 4;

// -- Doors and locks --------------------------------------------------------

export const FORCE_LOCK_MINUTES = 8;
export const PICK_LOCK_MINUTES = 5;
/** Tiles over which a crowbar at work is heard. */
export const FORCE_LOCK_NOISE = 14;
/** An ordinary door between rooms: a moment, and a creak. */
export const OPEN_DOOR_MINUTES = 0.5;
export const OPEN_DOOR_NOISE = 3;
/** How many tiles further the player would walk to save himself opening an inner door by each means. */
export const OPEN_DOOR_COST = { key: 2, picks: 20, crowbar: 60 } as const;
/** So that a door he cannot open is only ever the last way to somewhere. */
export const SHUT_DOOR_COST = 1000;

// -- Stash and crafting -----------------------------------------------------

export const STASH_BASE_SLOTS = 30;
export const STASH_STORAGE_BONUS_SLOTS = 30;
/** The player counts as "at" a base structure within this many tiles of the house. */
export const STATION_RANGE_TILES = 10;

// -- Reusable items ---------------------------------------------------------

/** Items that are not used up, and the game minutes before they help again. */
export const REUSABLE_ITEM_COOLDOWN_MINUTES: Partial<Record<ItemId, number>> = { family_photo: 12 * 60 };

// -- Sanity (all rates are per game minute; 30 of them pass in a real minute) ---------------------------------
// Those met with on the road are set by the journey: a walk of 100 tiles takes 25 minutes of the clock.

/** Outdoors at night with no light. A whole night of it (18 real minutes) costs about 38. */
export const DARKNESS_DRAIN = 0.07;
/** Extra while standing in the ritual site, day or night. */
export const RITUAL_SITE_DRAIN = 0.31;
/** Tiles within which an aware monster frays the nerves. */
export const DREAD_RANGE_TILES = 6;
/** However many monsters are near, dread never exceeds this. */
export const MAX_DREAD = 6;
export const DAYLIGHT_REGAIN = 0.028;
/** Inside the established family home, at any hour. */
export const HOME_REGAIN = 0.32;

export const LOW_SANITY_THRESHOLD = 35;
/** Chance per game minute of a whisper line when sanity is low. */
export const WHISPER_CHANCE_PER_MINUTE = 0.056;
/** Chance per game minute of a hallucination when sanity is low. */
export const HALLUCINATION_CHANCE_PER_MINUTE = 0.038;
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
/**
 * On `MonsterDef.roamSpeed`. Against a walk of 2 and a run of 3.2, the Changed, the spawn, the
 * Colour and the Unravelled can be walked away from; Acolytes and Deep Ones must be run from;
 * ghouls keep up with a runner until he is out of breath.
 */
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
/** How far from the front door something driven out of the house goes to ground. Well beyond where it would keep a sleeper awake. */
export const DEN_DISTANCE_TILES = 20;
/** After giving up, a monster walks home and ignores the player for this long. */
export const WITHDRAW_SECONDS = 24;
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

// -- Combat: position ---------------------------------------------------------

/** Attacked from opposite sides: easier to hit, and hit harder. */
export const FLANKING_ACCURACY_BONUS = 0.15;
export const FLANKING_DAMAGE_MULTIPLIER = 1.25;
/** Shooting at someone with a low wall, a cart or a window frame in the way. */
export const COVER_ACCURACY_PENALTY = 0.2;

// -- Combat: luck ---------------------------------------------------------------

export const CRITICAL_CHANCE = 0.1;
export const CRITICAL_DAMAGE_MULTIPLIER = 1.5;
export const GLANCING_CHANCE = 0.1;
export const GLANCING_DAMAGE_MULTIPLIER = 0.5;

// -- Combat: player actions -------------------------------------------------------

export const AIM_EXTRA_ACTION_COST = 1;
export const AIM_ACCURACY_BONUS = 0.2;
export const AIM_CRITICAL_BONUS = 0.2;
export const GUARD_MIN_ACTION_COST = 2;
export const GUARD_ACCURACY_BONUS = 0.1;
/** With a firearm, guarding covers anything stepping into view within this many tiles. */
export const GUARD_FIREARM_RANGE_TILES = 5;
export const BRACE_MIN_ACTION_COST = 1;
export const BRACED_DAMAGE_MULTIPLIER = 0.5;
export const SHOVE_ACTION_COST = 2;
/** Chance to push each kind back a tile. The Colour has nothing to push. */
export const SHOVE_CHANCE: Record<MonsterKind, number> = {
  fogwalker: 0.85, thrall: 0.75, gaunt_hound: 0.9, mire_lurker: 0.45, whisperer: 0, tide_horror: 0.2, unraveled: 0.2,
};
/** Throwing at the ground rather than at something: it always lands, but nothing takes the full force. */
export const GROUND_THROW_DAMAGE_SHARE = 0.6;
/** A flare struck and thrown by hand. */
export const HAND_FLARE = { range: 5, actionCost: 2, noise: 4 } as const;

// -- Combat: conditions -------------------------------------------------------------

export const CONDITION_ROUNDS: Record<CombatCondition, number> = { bleeding: 3, burning: 2, staggered: 2, afraid: 2 };
export const BLEEDING_DAMAGE = 3;
export const BURNING_DAMAGE = 6;
export const STAGGERED_ACTION_POINT_LOSS = 2;
/** What a weapon may do besides harm. */
export const WEAPON_CONDITIONS: Partial<Record<ItemId, { condition: CombatCondition; chance: number }>> = {
  kitchen_knife: { condition: 'bleeding', chance: 0.4 },
  hatchet: { condition: 'bleeding', chance: 0.3 },
  tire_iron: { condition: 'staggered', chance: 0.12 },
  crowbar: { condition: 'staggered', chance: 0.15 },
  fire_axe: { condition: 'staggered', chance: 0.3 },
};
/** What a monster's attack may do besides harm, by attack name. `shoved` pushes the victim back a tile. */
export const ATTACK_CONDITIONS: Record<string, { condition: CombatCondition | 'shoved'; chance: number }> = {
  'Engulfing limb': { condition: 'staggered', chance: 0.2 },
  'Raking claws': { condition: 'shoved', chance: 0.35 },
  'Ghoul\'s bite': { condition: 'bleeding', chance: 0.12 },
};
/** These stand where they are, whoever comes, until the player chooses to face them; there may be other things to say to them. */
export const KINDS_THAT_WAIT_TO_BE_FACED: readonly MonsterKind[] = ['unraveled'];
/** Too large, or too little here, to be knocked off balance. */
export const KINDS_NEVER_STAGGERED: readonly MonsterKind[] = ['tide_horror', 'unraveled', 'whisperer'];
/** Nothing in them that runs. */
export const KINDS_NEVER_BLEEDING: readonly MonsterKind[] = ['mire_lurker', 'whisperer', 'unraveled'];

// -- Combat: fire ---------------------------------------------------------------------

export const MOLOTOV_FIRE_ROUNDS = 3;
export const FLARE_FIRE_ROUNDS = 2;
/** These lose their nerve beside a fire. */
export const KINDS_AFRAID_OF_FIRE: readonly MonsterKind[] = ['fogwalker', 'gaunt_hound'];
/** These walk through it. The rest go round, or wait. */
export const KINDS_THAT_CROSS_FIRE: readonly MonsterKind[] = ['whisperer', 'tide_horror', 'unraveled'];

// -- Combat: monster temperament ---------------------------------------------------------

/** A ghoul with no packmate left in the fight runs sooner. */
export const LONE_GHOUL_FLEE_HEALTH_SHARE = 0.6;
/** An acolyte this badly hurt may set itself to take a blow instead of wasting the end of its turn. */
export const ACOLYTE_BRACE_HEALTH_SHARE = 0.5;
export const ACOLYTE_BRACE_CHANCE = 0.25;

// -- Fortifications ---------------------------------------------------------------------------

export const DOOR_BARRICADE_COST: readonly ItemStack[] = [{ item: 'scrap_wood', quantity: 4 }, { item: 'nails', quantity: 4 }];
export const WINDOW_BOARDS_COST: readonly ItemStack[] = [{ item: 'scrap_wood', quantity: 5 }, { item: 'nails', quantity: 6 }];
export const DOOR_BARRICADE_STRENGTH = 100;
export const BAR_DOOR_MINUTES = 6;
export const UNBAR_DOOR_MINUTES = 1;
export const BOARD_WINDOWS_MINUTES = 12;
export const REMOVE_BOARDS_MINUTES = 3;
export const HAMMERING_NOISE = 10;
/** Share of the wood that comes back when a barricade is taken down. */
export const BARRICADE_WOOD_RECOVERED = 0.5;
/** Seconds between one monster's blows on a barred door. */
export const BATTER_INTERVAL_SECONDS = 4;
/** A monster at work on a door forgets why it came this much more slowly than usual. */
export const BATTERING_MEMORY_DRAIN = 0.4;
/** Someone indoors is seen through a window from this share of the usual distance. */
export const WINDOW_SIGHT_MULTIPLIER = 0.6;
/** Extra sanity per game minute behind a barred door and boarded windows. */
export const SHELTER_REGAIN = 0.12;

// -- Experience ------------------------------------------------------------------------------------

/**
 * Total experience at which each level begins, from level 1. Planned for a thorough
 * game of about 20 hours, which offers some 4500 to 5000 in all: level 3 as Act I
 * ends, then roughly a level every 90 minutes, and the last near the end of Act II.
 */
export const LEVEL_EXPERIENCE = [0, 120, 330, 600, 900, 1230, 1580, 1950, 2340, 2750, 3180, 3640] as const;
export const MAX_LEVEL = LEVEL_EXPERIENCE.length;
/** What each discovery is worth, once. */
export const EXPERIENCE = {
  siteDiscovered: 40, noteRead: 15, containerOpened: 3, monsterSeen: 12, questCompleted: 60,
  survivorJoined: 40, deviceActivated: 30, curioExamined: 4, structureBuilt: 25, monsterKilled: 4,
} as const;
export const LEVEL_SANITY = 5;

// -- Backgrounds and perks (quoted in src/content/backgrounds.ts and perks.ts) ------------------------

export const SEAMAN_EXTRA_HEALTH = 10;
export const HARDY_EXTRA_HEALTH = 20;
export const PACK_MULE_EXTRA_SLOTS = 6;
export const MEDIC_HEALING_MULTIPLIER = 1.25;
export const FIELD_MEDICINE_MULTIPLIER = 1.3;
export const FLEET_FOOTED_FLEE_BONUS = 0.2;
export const FLEET_FOOTED_BREATH_MULTIPLIER = 1.5;
export const SECOND_WIND = { belowHealthShare: 0.25, recovers: 20 } as const;
export const LIBRARIAN_SANITY_LOSS_MULTIPLIER = 0.85;
export const STEADY_NERVES_MULTIPLIER = 0.8;
export const LIBRARIAN_READING_MULTIPLIER = 1.5;
export const SCHOLAR_READING_MULTIPLIER = 1.5;
export const ELDER_LORE_DAMAGE_MULTIPLIER = 1.5;
export const ELDER_LORE_WARDS_PER_CRAFT = 2;
export const REPORTER_LOOT_MULTIPLIER = 1.15;
export const REPORTER_EXTRA_SIGHT_TILES = 2;
export const KEEN_EYE_LOOT_MULTIPLIER = 1.25;
export const LIGHT_SLEEPER_REST_MULTIPLIER = 1.5;
export const BRAWLER_DAMAGE_MULTIPLIER = 1.2;
export const BRAWLER_SHOVE_BONUS = 0.15;
export const MARKSMAN_ACCURACY_BONUS = 0.1;
export const DRIFTER_NOTICE_MULTIPLIER = 0.85;
export const QUIET_STEP_NOTICE_MULTIPLIER = 0.8;
export const MECHANIC_WOOD_MULTIPLIER = 0.85;
export const CARPENTER_WOOD_MULTIPLIER = 0.6;
export const CARPENTER_STRENGTH_MULTIPLIER = 1.5;
export const MECHANIC_EXTRA_YIELD_CHANCE = 0.2;
export const TINKERER_EXTRA_YIELD_CHANCE = 0.35;

// -- Pacing: before the family home is found, and the day after ---------------------------------------

/** Until the home is found, monsters draw back when the player comes this near... */
export const SHY_KEEP_AWAY_TILES = 11;
/** ...to about this far off... */
export const SHY_RETREAT_DISTANCE_TILES = 16;
/** ...never passing closer than this on the way... */
export const SHY_BERTH_TILES = 8;
/** ...and one with nowhere to go is simply gone once he is this close. */
export const SHY_VANISH_TILES = 8;
/** Comfortably faster than the player walks. */
export const SHY_RETREAT_SPEED = 3;
export const SHY_RETRY_SECONDS = 1;
/** Least time between one glimpse worth mentioning and the next: three real minutes. */
export const GLIMPSE_COOLDOWN_MINUTES = 90;
/** On everything that wears at the mind before the home is found. */
export const GRACE_STRAIN_MULTIPLIER = 0.5;
/** On monsters' senses during the first day after. */
export const SETTLING_IN_AWARENESS = 0.6;
/** How many others may join a fight during that day. */
export const SETTLING_IN_MAX_BYSTANDERS = 1;
