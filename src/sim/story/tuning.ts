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
export const TRUST_TO_FOLLOW = 30;
export const TRUST_TO_INVITE = 50;
export const TRUST_TO_CONFESS_NOTICE = 45;
export const TRUST_FOR_HYMN_ORDER = 40;
export const TRUST_FOR_RING_ORDER = 60;
export const TRUST_FOR_FRAGMENT_LEAD = 40;
/** At or above this a survivor greets you warmly. */
export const WARM_TRUST = 40;
/** A missing person comes into sight when the player is this close. */
export const MISSING_REVEAL_DISTANCE = 9;

// --- Survivor movement (tiles, tiles per second, seconds) -------------------
export const SURVIVOR_WALK_SPEED = 3.4;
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
export const OFFER_COOLDOWN_MINUTES = 6 * MINUTES_PER_HOUR;
export const MEDICINE_DEADLINE_MINUTES = 36 * MINUTES_PER_HOUR;
export const FAILED_QUEST_TRUST = -10;
export const FAILED_QUEST_MORALE = -4;
export const COMPLETED_QUEST_MORALE = 4;
export const FRAGMENTS_NEEDED = 4;

// --- Storyteller ------------------------------------------------------------
export const TENSION_DECAY_PER_MINUTE = 0.14;
export const TENSION = {
  combatStarted: 10, noticedByMonster: 3, perPointOfDamage: 0.6, perPointOfSanityLost: 0.5,
  frighteningIncident: 8, nightAttack: 25,
};
export const INCIDENT_GAP_MINUTES = { min: 70, max: 120 };
/** No incident ever follows another sooner than this. */
export const MINIMUM_INCIDENT_GAP = 60;
/** The first hours on the island belong to the island. */
export const FIRST_INCIDENT_MINUTES = 110;
export const HIGH_TENSION = 60;
export const LOW_TENSION = 20;
/** Gaps stretch by this when nerves are already raw. */
export const HIGH_TENSION_GAP_FACTOR = 1.6;
export const LIGHTHOUSE_GAP_FACTOR = 1.2;
/** Relative weight of deliberately letting nothing happen. */
export const STILLNESS_WEIGHT = 6;
/** An incident's weight is multiplied by this for each time it has already happened. */
export const REPEAT_PENALTY = 0.6;
export const FOG_SURGE_MINUTES = { min: 120, max: 300 };
export const WANDERER_DISTANCE = { min: 16, max: 28 };
/** Wanderers are not loosed this near the house; night attacks do that properly. */
export const WANDERER_BASE_CLEARANCE = 14;
/** The director adds no more wanderers while this many homeless monsters are abroad. */
export const MAX_WANDERERS = 8;
export const SHRINE_PROTECTION_RADIUS = 26;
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
/** Must agree with the stash rules in src/sim/gameplay/tuning.ts. */
export const STASH_SLOTS = 30;
export const STASH_SLOTS_WITH_STORAGE = 60;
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
/** Attacks begin after this day. */
export const QUIET_DAYS = 2;
export const ATTACK_CHANCE = { base: 0.45, perDay: 0.05, afterAttack: -0.35, watchLamp: -0.12, lighthouse: -0.12, max: 0.85 };
export const ATTACK_STRENGTH = { base: 5, perDay: 2.2, spread: 5, lighthouseFactor: 0.75 };
/** Attack begins this many minutes after nightfall. */
export const ATTACK_DELAY_MINUTES = { min: 90, max: 420 };
export const ATTACKERS = { min: 2, max: 5 };
export const ATTACKER_SPAWN_DISTANCE = { min: 7, max: 13 };
/** The player counts as home within this many tiles of the house. */
export const AT_BASE_RADIUS = 14;

// --- Main story ---------------------------------------------------------------
export const FERRY_WAIT_MINUTES = 2 * MINUTES_PER_DAY;
export const RADIO_SET_FERRY_HASTE_MINUTES = 12 * MINUTES_PER_HOUR;
/** Sanity at or below which the third ending can be chosen. */
export const JOIN_THE_FOG_SANITY = 25;
/** Below this the journal begins to say "we". */
export const WE_VOICE_SANITY = 30;
export const SANITY = {
  study: -6, runeRight: 20, runeWrong: -12, grave: 25, lampLit: 12, radio: 10, shrineCleansed: 8,
  offeringTaken: -14, loreHeard: -1, page: -2, homecoming: 5, lightInWindow: -7, doorTried: -4,
};
/** How near the player must stand to a device to be offered its choices. */
export const DEVICE_REACH = 2;

// --- Incidents ------------------------------------------------------------------
export const MISSING_DEADLINE_MINUTES = 2 * MINUTES_PER_DAY;
/** Extra trust from someone who has come to the door of their own accord. */
export const STRANGER_AT_DOOR_TRUST = 15;
/** From this day wandering parties are one stronger. */
export const LARGER_PARTIES_FROM_DAY = 6;
/** How long nothing at all happens after the player has blacked out and been brought home. */
export const QUIET_AFTER_COLLAPSE_MINUTES = 4 * MINUTES_PER_HOUR;

// --- Barricades and shelters -----------------------------------------------------
/** Must agree with the strength gameplay gives a sound door barricade. */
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
