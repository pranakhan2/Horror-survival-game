/**
 * Difficulty levels.
 *
 * The game is meant to be a casual wander through a strange place, so the default
 * level is forgiving and collapsing is a setback, never the end of the story.
 * The player may change level at any time from the settings menu; systems read the
 * current settings through `difficultyOf(state)` every time they need a number,
 * so a change takes effect at once.
 *
 * Every value is a multiplier on the normal tuning (1 = unchanged) unless noted.
 */
import type { GameState } from './types';

export const DIFFICULTY_LEVELS = ['wanderer', 'islander', 'harrowed'] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

/** New games start here unless the player picks otherwise. */
export const DEFAULT_DIFFICULTY: DifficultyLevel = 'wanderer';

export interface DifficultySettings {
  level: DifficultyLevel;
  /** Name and one-line pitch for the menu. */
  name: string;
  summary: string;

  /** Health the player loses from attacks. */
  damageTaken: number;
  /** Health the player's attacks remove. */
  damageDealt: number;
  /** All sanity losses (dread, darkness, sanity attacks). */
  sanityLoss: number;
  /** All health and sanity recovery (items, resting, daylight). */
  recovery: number;
  /** Fraction of the island's monster spawn points that are populated at the start (0..1). */
  monsterPopulation: number;
  /** How far monsters notice the player, and how readily bystanders join a fight. */
  monsterAwareness: number;
  /** Number of items found when searching containers. */
  lootAbundance: number;
  /** Strength and frequency of the storyteller's threats (wanderers, night attacks). */
  threatPressure: number;
  /** Health of a creature guarding one of the story's places when there is only one of its kind, and so no fewer of it to send. */
  singleGuardianHealth: number;
  /** Length of quest deadlines. */
  deadlineLength: number;
  /** Bonus added to the chance of fleeing a fight (0..1, additive). */
  fleeBonus: number;
  /**
   * What happens when health or sanity reaches zero.
   *  'rescued' – the player blacks out and comes to at the family home (or the dock,
   *              before the home is reached), some hours later, shaken but alive.
   *              Nothing carried is lost.
   *  'final'   – the game ends ('died' or 'lost_mind').
   */
  collapse: 'rescued' | 'final';
}

export const DIFFICULTY_SETTINGS: Record<DifficultyLevel, DifficultySettings> = {
  wanderer: {
    level: 'wanderer',
    name: 'Wanderer',
    summary: 'For exploring and uncovering the story. Danger is real but forgiving, and collapse is never the end.',
    damageTaken: 0.6,
    damageDealt: 1.25,
    sanityLoss: 0.6,
    recovery: 1.4,
    monsterPopulation: 0.6,
    monsterAwareness: 0.75,
    lootAbundance: 1.3,
    threatPressure: 0.5,
    singleGuardianHealth: 0.4,
    deadlineLength: 2,
    fleeBonus: 0.25,
    collapse: 'rescued',
  },
  islander: {
    level: 'islander',
    name: 'Islander',
    summary: 'A balanced survival game. Fights cost you, supplies matter, but collapse is still only a setback.',
    damageTaken: 1,
    damageDealt: 1,
    sanityLoss: 1,
    recovery: 1,
    monsterPopulation: 0.85,
    monsterAwareness: 1,
    lootAbundance: 1,
    threatPressure: 1,
    singleGuardianHealth: 0.4,
    deadlineLength: 1,
    fleeBonus: 0,
    collapse: 'rescued',
  },
  harrowed: {
    level: 'harrowed',
    name: 'Harrowed',
    summary: 'The island as the Order left it. Scarce supplies, watchful things in the fog, and death is final.',
    damageTaken: 1.3,
    damageDealt: 0.9,
    sanityLoss: 1.3,
    recovery: 0.8,
    monsterPopulation: 1,
    monsterAwareness: 1.2,
    lootAbundance: 0.8,
    threatPressure: 1.4,
    singleGuardianHealth: 1,
    deadlineLength: 0.8,
    fleeBonus: -0.1,
    collapse: 'final',
  },
};

/** The settings in force for this game right now. */
export function difficultyOf(state: GameState): DifficultySettings {
  return DIFFICULTY_SETTINGS[state.difficulty];
}
