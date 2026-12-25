/**
 * Every number that shapes the pace, difficulty and generosity of the story systems.
 */
import { MINUTES_PER_DAY } from '../types';

export const MINUTES_PER_HOUR = 60;

// --- People ---------------------------------------------------------------
export const INITIAL_TRUST = { min: 10, max: 35 };
export const INITIAL_MORALE = 55;
export const SURVIVOR_MAX_HEALTH = { min: 45, max: 70 };
/** Chance that someone whose trade does not imply a weapon has one anyway. */
export const ARMED_CHANCE = 0.35;
/** Chance that one of the starting survivors is a former congregant. */
export const EX_CULTIST_CHANCE = 0.65;
export const ORDER_SURNAME_CHANCE = 0.2;
export const KNEW_UNCLE_CHANCE = 0.45;
export const TRUST_PER_NEW_TOPIC = 3;
/** Below this, someone walks with the player only once he has done them a favour. */
export const TRUST_TO_FOLLOW = 40;
export const TRUST_TO_INVITE = 50;
export const TRUST_TO_CONFESS_NOTICE = 45;
export const TRUST_FOR_HYMN_ORDER = 40;
export const TRUST_FOR_FRAGMENT_LEAD = 40;
/** At or above this a survivor greets you warmly. */
export const WARM_TRUST = 40;
/** A missing person comes into sight when the player is this close. */
export const MISSING_REVEAL_DISTANCE = 9;

// --- Survivor movement (tiles, tiles per second, seconds) -------------------
export const SURVIVOR_WALK_SPEED = 2.2;
/** What a follower manages while the player runs for his life; a little over his own pace, so as not to be left behind. */
export const FOLLOWER_RUN_SPEED = 3.4;
export const SURVIVOR_IDLE_SPEED = 1.1;
export const FOLLOW_DISTANCE = 2;
export const FOLLOWER_CATCH_UP_DISTANCE = 25;
export const REPATH_SECONDS = 0.6;
export const IDLE_SHUFFLE_SECONDS = { min: 5, max: 16 };
/** Residents further than this from the house are on their way home. */
export const YARD_RADIUS = 11;
/** Beyond this the fog hides people, so they may be moved unseen. */
export const OUT_OF_SIGHT_DISTANCE = 18;

// --- Gifts and trade --------------------------------------------------------
export const GIFT_TRUST = { loved: 14, accepted: 6, uneasy: -4 };
export const TRADE_OFFERS_PER_DAY = 3;
/** Survivors ask for goods worth this much of what they give. */
export const TRADE_MARGIN = { distrustful: 1.35, friendly: 1.0 };
export const TRUST_PER_TRADE = 2;

// --- Quests -------------------------------------------------------------------
export const MAX_ACTIVE_FAVOURS = 5;
export const OFFER_COOLDOWN_MINUTES = 4 * MINUTES_PER_HOUR;
export const MEDICINE_DEADLINE_MINUTES = 48 * MINUTES_PER_HOUR;
export const FAILED_QUEST_TRUST = -10;
export const FAILED_QUEST_MORALE = -4;
export const COMPLETED_QUEST_MORALE = 4;
export const FRAGMENTS_NEEDED = 4;

// --- Storyteller ------------------------------------------------------------
/*
 * A game day is 48 real minutes, so an hour here is two minutes of play.
 */
export const TENSION_DECAY_PER_MINUTE = 0.14;
export const TENSION = {
  combatStarted: 10, noticedByMonster: 3, perPointOfDamage: 0.6, perPointOfSanityLost: 0.5,
  frighteningIncident: 8, nightAttack: 25,
};
export const INCIDENT_GAP_MINUTES = { min: 220, max: 360 };
/** No incident ever follows another sooner than this. */
export const MINIMUM_INCIDENT_GAP = 150;
/** The first hours on the island belong to the island. */
export const FIRST_INCIDENT_MINUTES = 110;
export const HIGH_TENSION = 60;
export const LOW_TENSION = 20;
/** Gaps stretch by this when nerves are already raw. */
export const HIGH_TENSION_GAP_FACTOR = 1.4;
export const LIGHTHOUSE_GAP_FACTOR = 1.2;
/** Relative weight of deliberately letting nothing happen. */
export const STILLNESS_WEIGHT = 3;
/** An incident's weight is multiplied by this for each time it has already happened. */
export const REPEAT_PENALTY = 0.5;
export const FOG_SURGE_MINUTES = { min: 120, max: 300 };
export const WANDERER_DISTANCE = { min: 16, max: 28 };
/** Wanderers are not loosed this near the house; night attacks do that properly. */
export const WANDERER_BASE_CLEARANCE = 14;
/** The director adds no more wanderers while this many homeless monsters are abroad (scaled by difficulty). */
export const MAX_WANDERERS = 8;
export const SHRINE_PROTECTION_RADIUS = 34;
export const WHISPER_SANITY = -3;
export const FOOTPRINT_SANITY = -2;
export const FIRESIDE_SANITY = 6;
export const MAX_SURVIVORS_ALIVE = 14;

// --- Base ---------------------------------------------------------------------
/** The player must be this near the house to build or repair. */
export const BUILD_REACH = 12;
export const BEDS_WITHOUT_BUNKS = 2;
export const BEDS_WITH_BUNKS = 6;
export const HOUSE_DEFENCE = 4;
export const GUARD_DEFENCE = 4;
export const ARMED_GUARD_BONUS = 2;
export const LIGHTHOUSE_DEFENCE = 4;
export const REPAIR_COST_CONDITION_PER_WOOD = 25;
export const TINKER_REPAIR = 30;
export const SCAVENGE_HURT_CHANCE = 0.1;
export const SCAVENGE_NOTHING_CHANCE = 0.15;
export const TINKER_CRAFT_CHANCE = 0.35;
export const MORALE = {
  fed: 3, unfed: -9, safeNight: 1, attackSurvived: -4, attackBad: -10, death: -18,
  idleRest: 2, low: 14, leaveChance: 0.5, structureBuilt: 3, quarrel: -5, tale: 6,
};
export const DAILY_HEALING = { alone: 3, nurse: 10, infirmary: 8 };
export const ILLNESS_DAILY_DAMAGE = 14;
export const NURSE_CURE_CHANCE = { alone: 0.12, withInfirmary: 0.35 };

// --- Rest ---------------------------------------------------------------------
export const REST_HOURS = { min: 1, max: 12 };
export const REST_HEAL_PER_HOUR = { base: 3, infirmary: 3, nurse: 1 };
export const REST_SANITY_PER_HOUR = { base: 2, campfire: 1.5, infirmary: 1, watchLamp: 0.5 };
/** No sleeping with something this close (tiles). */
export const REST_DANGER_RADIUS = 10;

// --- Night attacks --------------------------------------------------------------
/** No attack comes on this many nights after the house is reached, that night included. */
export const QUIET_DAYS = 2;
export const ATTACK_CHANCE = { base: 0.35, perDay: 0.02, afterAttack: -0.35, watchLamp: -0.12, lighthouse: -0.12, max: 0.75 };
export const ATTACK_STRENGTH = { base: 6, perDay: 1.3, spread: 5, lighthouseFactor: 0.75 };
/** Attack begins this many minutes after nightfall. */
export const ATTACK_DELAY_MINUTES = { min: 90, max: 420 };
export const ATTACKERS = { min: 2, max: 5 };
export const ATTACKER_SPAWN_DISTANCE = { min: 7, max: 13 };
/** The player counts as home within this many tiles of the house. */
export const AT_BASE_RADIUS = 14;

// --- Main story ---------------------------------------------------------------
/** How long the ferry feels her way through the fog once called, before waiting for daylight. */
export const FERRY_WAIT_MINUTES = 30 * MINUTES_PER_HOUR;
/** The uncle's loose pages, and the true line they spell between them. */
export const PAGES_NEEDED = 3;
/** Wards the last quest advises carrying to the altar. */
export const WARDS_FOR_THE_GATE = 2;
/** Acolytes who come out to stop the seal reaching the altar (scaled by difficulty). */
export const APPROACH_GUARDS = 4;
/** Trust earned by hearing out someone's whole story. */
export const PERSONAL_STORY_TRUST = 15;

// --- The four chapters ----------------------------------------------------------
export const PLANK_WOOD = 8;
/** People who should be living at the house before the darker chapters. */
export const CHAPTER_HOUSEHOLD = 2;
/** Where a guardian appears, in tiles from the player. */
export const GUARDIAN_DISTANCE = { min: 6, max: 11 };

// --- The first fight --------------------------------------------------------------
/** Quiet given after the desk is read before someone comes to the gate. */
export const FIRST_FIGHT_QUIET_MINUTES = 30;
/** The same after the first dusk at the house. */
export const FIRST_FIGHT_AFTER_DUSK_MINUTES = 10;
export const FIRST_FIGHT_HEALTH_SHARE = 0.5;
/** The one who comes must come alone: anything else this near slips away. */
export const FIRST_FIGHT_CLEARANCE = 26;

/** Sanity at or below which the third ending can be chosen. */
export const JOIN_THE_FOG_SANITY = 25;
/** Below this the journal begins to say "we". */
export const WE_VOICE_SANITY = 30;
export const SANITY = {
  study: -6, runeRight: 20, runeWrong: -12, grave: 25, lampLit: 12, radio: 10, shrineCleansed: 8,
  offeringTaken: -14, loreHeard: -1, page: -2, homecoming: 5, lightInWindow: -7, doorTried: -4, riteForeseen: 8,
};
/** How near the player must stand to a device to be offered its choices. */
export const DEVICE_REACH = 2;

// --- Incidents ------------------------------------------------------------------
export const MISSING_DEADLINE_MINUTES = 2 * MINUTES_PER_DAY;
/** Extra trust from someone who has come to the door of their own accord. */
export const STRANGER_AT_DOOR_TRUST = 15;
/** From this day wandering parties are one stronger. */
export const LARGER_PARTIES_FROM_DAY = 9;
/** How long nothing at all happens after the player has blacked out and been brought home. */
export const QUIET_AFTER_COLLAPSE_MINUTES = 5 * MINUTES_PER_HOUR;

// --- Barricades and shelters -----------------------------------------------------
/** The strength of an ordinary sound door barricade, against which defence is reckoned. */
export const FULL_DOOR_STRENGTH = 100;
/** Defence from a door barricade at full strength (a carpenter's stronger one adds in proportion). */
export const BARRED_DOOR_DEFENCE = 6;
export const BOARDED_WINDOWS_DEFENCE = 4;
/** Barricade strength lost for each point by which attackers outmatch the house. */
export const DOOR_DAMAGE_PER_POINT = 6;
export const HOME_DOOR_REPAIR = 40;
/** A night on the floor of a strange house, against one in a bed. */
export const SHELTER_RECOVERY = 0.6;
/** Chance, for a rest that takes in some of the night, that something tries the door. */
export const DOOR_TRIED_CHANCE = { showingLight: 0.5, boarded: 0.25 };
export const DOOR_TRIED_DAMAGE = { min: 15, max: 45 };
/** Extra trust, once, from someone who finds they have a trade in common with the player. */
export const KINSHIP_TRUST = 8;

// ---------------------------------------------------------------------------
// The tellings, and the scenes between them
// ---------------------------------------------------------------------------

/** Trust gained by being brought along to the place where someone's knowledge counts. */
export const COMPANY_TRUST = 8;
/**
 * Wrong answers to a puzzle, on the middle difficulty, before the player writes down in his journal where he ought
 * to look, then which two things to lay side by side, and in the end the answer.
 */
export const WRONG_TRIES_BEFORE_HINTS = [1, 3, 5] as const;
/** What each wrong answer costs in time, besides whatever the puzzle itself takes. */
export const MINUTES_LOST_BY_A_WRONG_TRY = 10;
/** Pieces of the seal that must be in hand before a voice will carry over the mast. */
export const PIECES_BEFORE_THE_MAST = 2;
/** How long the dock has to be kept once the ferry is due. */
export const DOCK_WATCH_MINUTES = 60;
/** How many come for the dock each time, on the middle difficulty. */
export const DOCK_ATTACKERS = 3;
/** The most of any one tick that counts as time spent keeping watch, in minutes. */
export const LONGEST_TICK_AT_THE_DOCK = 5;
/** Trust a person must have before they will say what they saw of somebody else. */
export const TRUST_FOR_TESTIMONY = 30;
/** Trust lost by accusing somebody of a thing they did not do. */
export const WRONGLY_ACCUSED_TRUST = -15;
/** Least time between two chance encounters, in game minutes. */
export const ENCOUNTER_GAP_MINUTES = 5 * MINUTES_PER_HOUR;
