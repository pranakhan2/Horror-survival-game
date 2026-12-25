/**
 * The three kinds of person the automated player can be. A profile says how much of
 * what is on offer he takes up; how he does it is the same for all of them.
 */
import type { PerkId, StructureKind } from '../content/ids';

export const PROFILE_NAMES = ['direct', 'typical', 'thorough'] as const;
export type ProfileName = (typeof PROFILE_NAMES)[number];

export interface Profile {
  name: ProfileName;
  /** Containers this near (tiles) are searched in passing. */
  passingReach: number;
  /** Whether every container and paper at a place is gone through before moving on. */
  searchesPlaces: boolean;
  /** Whether people are asked about everything they will talk of, or only spoken to. */
  talksAtLength: boolean;
  /** Someone not yet spoken to is worth this much of a walk (tiles). */
  walkToMeet: number;
  /** Favours are asked for and done while their next step is within this walk (tiles). 0: never, unless trust is needed. */
  walkForFavours: number;
  /** Favours in hand at once. */
  mostFavours: number;
  /** Time given to looking for a thing somebody has asked for, before he only keeps an eye out for it (estimated minutes). */
  patienceForFavours: number;
  /** Someone whose own story is not finished, or an errand in it, is worth this much of a walk (tiles). 0: their stories are let be. */
  walkForStories: number;
  /** Whether he asks a suspect to his face, once his journal says who it must have been. */
  accuses: boolean;
  /** Whether he looks for another way than fighting past what guards a piece. */
  triesWords: boolean;
  /**
   * The chance that he enters a puzzle as the paper has it before he has thought about anything else (0..1). Most papers own to being
   * unsure of themselves, so someone who reads with care is warned; someone in a hurry tries the obvious thing, as it costs little.
   */
  chanceOfTrustingThePaper: number;
  /** Built as soon as the materials happen to be in the house. */
  comforts: readonly StructureKind[];
  /** Whether materials are gone out for, until everything in `comforts` stands. */
  huntsForMaterials: boolean;
  /** Whether every place is to be found before the end, and the radio mended. */
  leavesNothingUndone: boolean;
  /** Whether he goes home, or indoors, when it gets dark. */
  sleepsAtNight: boolean;
}

export const PROFILES: Record<ProfileName, Profile> = {
  direct: {
    name: 'direct', passingReach: 4, searchesPlaces: false, talksAtLength: false, walkToMeet: 0, walkForFavours: 0, mostFavours: 0, patienceForFavours: 0,
    walkForStories: 0, accuses: false, triesWords: false, chanceOfTrustingThePaper: 0.7,
    comforts: [], huntsForMaterials: false, leavesNothingUndone: false, sleepsAtNight: false,
  },
  typical: {
    name: 'typical', passingReach: 8, searchesPlaces: true, talksAtLength: true, walkToMeet: 45, walkForFavours: 60, mostFavours: 2, patienceForFavours: 15,
    walkForStories: 100, accuses: true, triesWords: true, chanceOfTrustingThePaper: 0.45,
    comforts: ['workbench', 'storage', 'bunks', 'barricades'], huntsForMaterials: false, leavesNothingUndone: false, sleepsAtNight: true,
  },
  thorough: {
    name: 'thorough', passingReach: 10, searchesPlaces: true, talksAtLength: true, walkToMeet: Infinity, walkForFavours: Infinity, mostFavours: 4, patienceForFavours: Infinity,
    walkForStories: Infinity, accuses: true, triesWords: true, chanceOfTrustingThePaper: 0.2,
    comforts: [
      'workbench', 'storage', 'bunks', 'barricades', 'rain_collector', 'garden', 'watch_lamp', 'infirmary', 'ward_circle', 'radio_set',
    ],
    huntsForMaterials: true, leavesNothingUndone: true, sleepsAtNight: true,
  },
};

/** What is chosen at each new level, best first. */
export const PERK_PRIORITY: readonly PerkId[] = [
  'hardy', 'pack_mule', 'locksmith', 'brawler', 'steady_nerves', 'keen_eye', 'field_medicine', 'carpenter', 'scholar', 'second_wind',
  'light_sleeper', 'fleet_footed', 'tinkerer', 'quiet_step', 'elder_lore', 'marksman',
];
