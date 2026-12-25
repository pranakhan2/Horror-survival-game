/**
 * The complete, saveable state of a game in progress.
 *
 * `GameState` holds everything that changes during play. It is plain data (no
 * classes, no functions, no Three.js objects) so it can be saved as JSON and so
 * the simulation can be tested without a browser. The only non-JSON field is
 * `explored`, a byte array that the save code encodes specially.
 *
 * Systems in src/sim read and mutate this state through a `SimContext`
 * (see context.ts) and announce what happened on the event bus (see events.ts).
 */
import type { GridPoint } from '../core/grid';
import type { ItemStack } from '../content/defs';
import type { BackgroundId, ItemId, MonsterKind, PerkId, StructureKind } from '../content/ids';
import type { DifficultyLevel } from './difficulty';

// ---------------------------------------------------------------------------
// Tuning constants shared by every system
// ---------------------------------------------------------------------------

/** Game minutes that pass per real second while exploring. A full day lasts 48 real minutes. See docs/PACING.md. */
export const GAME_MINUTES_PER_SECOND = 0.5;
/** The ferry lands in the grey late afternoon. */
export const START_MINUTE_OF_DAY = 16 * 60;
export const DAWN_MINUTE = 6 * 60;
export const DUSK_MINUTE = 20 * 60;
export const MINUTES_PER_DAY = 24 * 60;

export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_MAX_SANITY = 100;
export const PLAYER_ACTION_POINTS = 6;
export const PLAYER_INVENTORY_SLOTS = 20;
/** Tiles per second on a road while exploring, at an unhurried walk; terrain cost divides this. */
export const PLAYER_WALK_SPEED = 2;
/** Tiles per second on a road when running from something that has noticed the player. */
export const PLAYER_RUN_SPEED = 3.2;
/** Tiles around the player that become "explored" on the map. */
export const EXPLORE_RADIUS = 9;

// ---------------------------------------------------------------------------
// Movement shared by everything that walks
// ---------------------------------------------------------------------------

/**
 * Anything that moves across the grid. An entity logically occupies `tile`.
 * While walking it is `progress` (0..1) of the way from `tile` to `path[0]`;
 * on arrival `tile` becomes `path[0]`, which is removed from the path.
 * The renderer interpolates between the two for smooth motion.
 */
export interface Mover {
  tile: GridPoint;
  path: GridPoint[];
  progress: number;
  /** Radians; 0 faces south (+y). See `facingAngle` in core/grid. */
  facing: number;
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

export interface PlayerState extends Mover {
  health: number;
  maxHealth: number;
  /** 100 is calm. Low sanity distorts the view and summons hallucinations; at 0 the player collapses. */
  sanity: number;
  maxSanity: number;
  /** One entry per occupied slot; at most `PLAYER_INVENTORY_SLOTS` entries. */
  inventory: ItemStack[];
  equippedWeapon: ItemId | null;
  equippedLight: ItemId | null;
  /** Whether the equipped light is switched on (it burns fuel while on). */
  lightOn: boolean;
  /** Game minutes of fuel left in the equipped light's current unit of fuel. */
  lightFuelMinutes: number;
  /** Survivor currently walking with the player, if any. */
  followerId: number | null;
  /** Interactable the player is walking towards and will use on arrival, if any. */
  pendingInteractableId: number | null;

  // Light role-playing progression. Experience comes mostly from discovery, not killing.
  background: BackgroundId;
  level: number;
  experience: number;
  /** Perks earned by levelling but not yet chosen. */
  unspentPerkPoints: number;
  perks: PerkId[];
}

// ---------------------------------------------------------------------------
// Monsters
// ---------------------------------------------------------------------------

export type MonsterMood =
  | 'dormant'   // motionless until the player comes near (ambushers, things asleep by day)
  | 'roaming'   // drifting around its home
  | 'stalking'  // has noticed the player and is closing in; combat begins when it gets close
  | 'fleeing'
  | 'dead';

export interface MonsterState extends Mover {
  id: number;
  kind: MonsterKind;
  health: number;
  mood: MonsterMood;
  /** Where it returns to and wanders around. */
  home: GridPoint;
  /** Site it haunts, or null. */
  siteId: number | null;
  /** A figment of low sanity: looks real, vanishes when attacked or approached, deals only sanity damage. */
  isHallucination: boolean;
  /** Seconds until it next reconsiders what to do while roaming. */
  thinkTimer: number;
}

// ---------------------------------------------------------------------------
// Survivors
// ---------------------------------------------------------------------------

export type SurvivorProfession =
  | 'fisher' | 'doctor' | 'mechanic' | 'priest' | 'farmer' | 'shopkeeper' | 'teacher'
  | 'constable' | 'lighthouse_keeper' | 'publican' | 'drifter' | 'ex_cultist';

export type SurvivorStatus =
  | 'stranger'   // not yet spoken to
  | 'met'        // spoken to; stays where they are
  | 'resident'   // has joined the base and lives at the family home
  | 'follower'   // walking with the player
  | 'missing'    // taken or wandered off; may be found by a quest
  | 'dead';

/** Jobs a resident can do at the base. */
export type SurvivorJob = 'idle' | 'guard' | 'scavenge' | 'garden' | 'tinker' | 'nurse';

export interface SurvivorState extends Mover {
  id: number;
  name: string;
  profession: SurvivorProfession;
  /** Two or three words that colour dialogue, e.g. ["stubborn", "devout"]. */
  traits: string[];
  /** A couple of sentences of generated history. */
  backstory: string;
  /** Seed for the character model's look (build, clothes, hair). */
  appearanceSeed: number;
  status: SurvivorStatus;
  job: SurvivorJob;
  health: number;
  maxHealth: number;
  /** 0..100. Rises with help and gifts; needed to recruit and to learn secrets. */
  trust: number;
  /** 0..100. Residents with low morale may leave. */
  morale: number;
  weapon: ItemId | null;
  /** Site where they were found. */
  homeSiteId: number;
  /** Dialogue topics already used, so conversations do not repeat. */
  toldTopics: string[];
}

// ---------------------------------------------------------------------------
// Quests and story
// ---------------------------------------------------------------------------

export type ObjectiveKind =
  | 'reach_site'       // targetId = site id
  | 'acquire_item'     // item + count
  | 'deliver_item'     // item + count, to survivor targetId
  | 'kill_monsters'    // count, optionally at site targetId or of monsterKind
  | 'talk_to'          // targetId = survivor id
  | 'use_device'       // targetId = interactable id
  | 'search_container' // targetId = interactable id
  | 'build_structure'  // structure
  | 'recruit'          // count of residents
  | 'survive_until';   // targetId = absolute game minute

export interface QuestObjective {
  kind: ObjectiveKind;
  /** Player-facing line, e.g. "Find the lighthouse". */
  description: string;
  targetId?: number;
  item?: ItemId;
  monsterKind?: MonsterKind;
  structure?: StructureKind;
  /** How many are needed (1 for single-step objectives). */
  count: number;
  progress: number;
  done: boolean;
  /** Hidden objectives are revealed when the ones before them are done. */
  hidden: boolean;
}

export interface QuestState {
  id: number;
  /** Which template or story beat produced this quest. */
  templateId: string;
  title: string;
  /** The situation, in the voice of the journal. */
  description: string;
  /** Main-story quests are shown first and never expire. */
  isMainStory: boolean;
  giverSurvivorId: number | null;
  objectives: QuestObjective[];
  status: 'active' | 'completed' | 'failed';
  reward: { items: ItemStack[]; trust: number; sanity: number };
  /** Absolute game minute after which the quest fails, or null. */
  deadlineMinute: number | null;
  /** Site to mark on the map for this quest, or null. */
  markerSiteId: number | null;
}

/**
 * The storyteller is the game's director. It watches how tense things have been
 * and decides when to offer a quest, send a threat, or grant a quiet stretch.
 */
export interface StorytellerState {
  /** 0 (calm) .. 100 (overwhelmed). Rises with fights and scares, decays over time. */
  tension: number;
  /** Absolute game minute of the last incident it started. */
  lastIncidentMinute: number;
  /** Ids of incidents and one-off beats that have already happened. */
  history: string[];
  /** How far the main mystery has advanced. */
  mainStoryStage:
    | 'arrival'        // on the dock; go to the family home
    | 'homecoming'     // reached the house; find the uncle's study
    | 'the_study'      // read the uncle's notes; learn what the cult did
    | 'gathering'      // collect the ritual fragments from across the island
    | 'the_choice'     // all fragments found: undo the ritual, or flee on the ferry
    | 'ended';
  nextQuestId: number;
}

export interface JournalEntry {
  id: number;
  /** Absolute game minute when written. */
  minute: number;
  kind: 'lore' | 'quest' | 'event' | 'person' | 'bestiary';
  title: string;
  text: string;
}

// ---------------------------------------------------------------------------
// Base
// ---------------------------------------------------------------------------

export interface StructureState {
  kind: StructureKind;
  /** Which `BuildPlot` it stands on. */
  plotId: number;
  /** 0..100; night attacks damage structures, residents repair them. */
  condition: number;
}

export interface BaseState {
  /** Becomes true when the player first enters the family home. */
  established: boolean;
  structures: StructureState[];
  /** Shared storage at the house; unlimited kinds, capacity grows with the `storage` structure. */
  stash: ItemStack[];
}

// ---------------------------------------------------------------------------
// Combat
// ---------------------------------------------------------------------------

export type CombatantRef =
  | { type: 'player' }
  | { type: 'monster'; id: number }
  | { type: 'survivor'; id: number };

/**
 * Present only while a turn-based fight is under way. Exploration pauses; each
 * combatant acts in `order`, spending action points on moves, attacks and items.
 */
export interface CombatState {
  round: number;
  order: CombatantRef[];
  /** Index into `order` of whoever is acting now. */
  turnIndex: number;
  /** Action points the acting combatant has left this turn. */
  actionPointsLeft: number;
  /** Stances taken with leftover action points; each lasts until that combatant's next turn. */
  stances: { who: CombatantRef; stance: CombatStance }[];
  /** Lingering conditions on combatants. */
  conditions: { who: CombatantRef; condition: CombatCondition; roundsLeft: number }[];
  /** Tiles on fire (from a molotov or flare): they hurt and deter whatever enters. */
  burningTiles: { tile: GridPoint; roundsLeft: number }[];
}

/**
 *  guarding – watching an approach: a free attack on the first enemy to come within reach.
 *  braced   – set to receive: takes less damage and cannot be knocked off balance.
 */
export type CombatStance = 'guarding' | 'braced';

/**
 *  bleeding  – loses a little health each round.
 *  burning   – loses health each round until it leaves the fire or it burns out.
 *  staggered – fewer action points next turn.
 *  afraid    – will not approach; tries to get away (monsters facing fire or the Elder Sign).
 */
export type CombatCondition = 'bleeding' | 'burning' | 'staggered' | 'afraid';

// ---------------------------------------------------------------------------
// Fortifications: boarding up a building from the inside
// ---------------------------------------------------------------------------

/**
 * Any building can be turned into a shelter. A barred door keeps everything out
 * (and the player in, until he unbars it); boarded windows stop things outside
 * from seeing in, and the light from showing. Monsters that know the player is
 * inside batter the door until it gives. At the family home these also count
 * towards the base's defence.
 */
export interface BuildingFortification {
  /** 0 = no barricade; otherwise how much battering the door barricade can still take (up to 100, more for a carpenter). */
  doorStrength: number;
  windowsBoarded: boolean;
}

// ---------------------------------------------------------------------------
// Interactables and puzzles
// ---------------------------------------------------------------------------

/** What has happened to one interactable. Absent from the record means untouched. */
export interface InteractableState {
  /** Containers: remaining contents once opened (rolled on first opening). */
  contents?: ItemStack[];
  opened?: boolean;
  unlocked?: boolean;
  /** Notes: already read. */
  read?: boolean;
  /** Devices: generator running, lamp lit, shrine cleansed, rune touched... */
  activated?: boolean;
  /** Generators: which parts have been fitted so far. */
  fitted?: ItemId[];
}

// ---------------------------------------------------------------------------
// The whole game
// ---------------------------------------------------------------------------

export interface GameState {
  /** Version of this save format; bump when the shape changes. */
  version: 4;
  seed: string;
  /** Chosen by the player; may be changed mid-game. Read its effects with `difficultyOf` (difficulty.ts). */
  difficulty: DifficultyLevel;
  /** State of the gameplay random generator, so reloading does not re-roll fate. */
  rngState: number;
  /** Real seconds of active play so far (not counting time paused or in menus). Shown on saves and at the ending. */
  playSeconds: number;
  /** Game minutes since midnight before arrival. Minute of day = `clockMinutes % MINUTES_PER_DAY`. */
  clockMinutes: number;

  player: PlayerState;
  monsters: MonsterState[];
  survivors: SurvivorState[];
  nextEntityId: number;

  /** Keyed by interactable id. */
  interactables: Record<number, InteractableState>;
  /** Building ids whose locked doors have been opened. */
  unlockedBuildings: number[];
  /** Ids of inner doors (see `IslandData.innerDoors`) that now stand open. */
  openInnerDoors: number[];
  /** Site ids the player has found; they appear by name on the map. */
  discoveredSites: number[];
  /** One byte per tile: 1 once the player has seen it. */
  explored: Uint8Array;
  /** Keyed by building id; absent means the building is as it was found. */
  fortifications: Record<number, BuildingFortification>;
  /** Glyphs touched so far at the standing stones, in order. */
  runeSequence: number[];

  quests: QuestState[];
  storyteller: StorytellerState;
  journal: JournalEntry[];
  base: BaseState;
  /** Null while exploring. */
  combat: CombatState | null;

  /** Free-form story flags, e.g. "lighthouse_lit". */
  flags: Record<string, boolean | number | string>;
  /** Set when the game is over. */
  ending: null | 'died' | 'lost_mind' | 'ritual_undone' | 'escaped' | 'joined_the_fog';
}

// ---------------------------------------------------------------------------
// Conversations (produced by the story system, shown by the UI)
// ---------------------------------------------------------------------------

export interface DialogueOption {
  /** Opaque id passed back to the story system when chosen. */
  id: string;
  label: string;
  /** Greyed-out options show why, e.g. "Needs more trust". */
  disabledReason?: string;
}

export interface DialogueView {
  survivorId: number;
  speakerName: string;
  /** What the survivor says. */
  text: string;
  options: DialogueOption[];
}
