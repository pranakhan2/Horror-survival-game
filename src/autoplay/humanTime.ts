/**
 * How long a person takes over the things the simulation does not time: reading,
 * menus, thinking in a fight, looking about, and walking less directly than a machine.
 *
 * Every number here is a judgement, not a measurement. They were chosen before any
 * result was seen and are not tuned to any target. Change them from the command line
 * (`--time name=value`) or with a JSON file (`--time-file`) to see how much they matter.
 */

export interface HumanTimeModel {
  /** Silent reading of atmospheric prose on a tablet. Adults read plain text at 200 to 250. */
  readingWordsPerMinute: number;
  /** To notice a card, note or speech, and to tap it away afterwards. */
  secondsPerCard: number;
  /** The share of journal entries read that were not already shown as a card, note or speech (0..1). */
  shareOfJournalRead: number;
  /** To choose something to say. */
  secondsPerDialogueChoice: number;
  /** To look over an opened container and take things out of it. */
  secondsPerContainer: number;
  /** To dial a combination lock. */
  secondsPerLockCode: number;
  /** Any one thing done in the pack: use, equip, drop, or move a kind of item to or from the stash. */
  secondsPerInventoryAction: number;
  /** To find a recipe and make it once. */
  secondsPerCraft: number;
  /** To compare what can be built and place it. */
  secondsPerBuild: number;
  /** To bar a door, take down a bar, or board windows. */
  secondsPerFortification: number;
  /** To choose how long to sleep, and watch the screen go dark. */
  secondsPerRest: number;
  /** To read three or four perks and choose one. */
  secondsPerPerk: number;
  /** To open the map or the quest list and decide where to go next. */
  secondsPerDestination: number;
  /** To take in a fight as it begins, and to breathe when it is over. */
  secondsPerFight: number;
  /** To look over the field at the start of each of the player's turns. */
  secondsPerCombatTurn: number;
  /** To pick one move or attack, and watch it happen. */
  secondsPerCombatAction: number;
  /** To find an order that is written out somewhere and hold it in mind while entering it: the paper's own, or the one the journal gives in the end. */
  secondsPerPuzzleCopied: number;
  /**
   * To set the two accounts of a puzzle against each other, for each attempt made by thinking. Made up of finding both in the
   * journal again (20 seconds), going over some hundred words of them twice with care (80), and settling the order of four or five
   * things and keeping it (50).
   */
  secondsPerPuzzleReasoned: number;
  /** To set one part of a puzzle and see it move. */
  secondsPerPuzzleMove: number;
  /** To weigh what is offered on a card before deciding, beyond the reading of it. */
  secondsPerStoryChoice: number;
  /** To look an object over, beyond the reading of what is said about it. */
  secondsPerCurio: number;
  /** To look round a place on first coming to it. */
  secondsPerNewSite: number;
  /** To look round a building on first going in. */
  secondsPerNewBuilding: number;
  /** Walking time against the shortest route: 1.25 is a quarter as long again for detours, dead ends and hesitation. */
  walkingInefficiency: number;
}

export const DEFAULT_HUMAN_TIME: Readonly<HumanTimeModel> = {
  readingWordsPerMinute: 200,
  secondsPerCard: 1.5,
  shareOfJournalRead: 1,
  secondsPerDialogueChoice: 2,
  secondsPerContainer: 3,
  secondsPerLockCode: 8,
  secondsPerInventoryAction: 2.5,
  secondsPerCraft: 5,
  secondsPerBuild: 12,
  secondsPerFortification: 4,
  secondsPerRest: 6,
  secondsPerPerk: 20,
  secondsPerDestination: 6,
  secondsPerFight: 6,
  secondsPerCombatTurn: 4,
  secondsPerCombatAction: 2.5,
  secondsPerPuzzleCopied: 45,
  secondsPerPuzzleReasoned: 150,
  secondsPerPuzzleMove: 2,
  secondsPerStoryChoice: 8,
  secondsPerCurio: 2,
  secondsPerNewSite: 25,
  secondsPerNewBuilding: 6,
  walkingInefficiency: 1.25,
};

/** Someone quick: a fast reader who knows games of this kind and does not dawdle. The low end of the estimate. */
export const BRISK_HUMAN_TIME: Readonly<HumanTimeModel> = {
  readingWordsPerMinute: 280, secondsPerCard: 1, shareOfJournalRead: 0.25, secondsPerDialogueChoice: 1.2, secondsPerContainer: 1.5, secondsPerLockCode: 5,
  secondsPerInventoryAction: 1.5, secondsPerCraft: 3, secondsPerBuild: 6, secondsPerFortification: 2.5, secondsPerRest: 4, secondsPerPerk: 8,
  secondsPerDestination: 3, secondsPerFight: 3, secondsPerCombatTurn: 2, secondsPerCombatAction: 1.5, secondsPerPuzzleCopied: 20, secondsPerPuzzleReasoned: 75,
  secondsPerPuzzleMove: 1.5, secondsPerStoryChoice: 3, secondsPerCurio: 1, secondsPerNewSite: 10, secondsPerNewBuilding: 3,
  walkingInefficiency: 1.1,
};

/** Someone in no hurry, new to games like this, who stops to look at things and gets lost. The high end of the estimate. */
export const UNHURRIED_HUMAN_TIME: Readonly<HumanTimeModel> = {
  readingWordsPerMinute: 150, secondsPerCard: 3, shareOfJournalRead: 1, secondsPerDialogueChoice: 4, secondsPerContainer: 6, secondsPerLockCode: 20,
  secondsPerInventoryAction: 5, secondsPerCraft: 12, secondsPerBuild: 30, secondsPerFortification: 8, secondsPerRest: 10, secondsPerPerk: 45,
  secondsPerDestination: 15, secondsPerFight: 12, secondsPerCombatTurn: 8, secondsPerCombatAction: 5, secondsPerPuzzleCopied: 120, secondsPerPuzzleReasoned: 300,
  secondsPerPuzzleMove: 4, secondsPerStoryChoice: 20, secondsPerCurio: 5, secondsPerNewSite: 60, secondsPerNewBuilding: 15,
  walkingInefficiency: 2,
};

export const OVERHEAD_CATEGORIES = ['reading', 'thinking', 'menus', 'fighting', 'looking', 'walking'] as const;
/** What kind of thing the extra time goes on. */
export type OverheadCategory = (typeof OVERHEAD_CATEGORIES)[number];
/** Extra seconds by category. */
export type OverheadTally = Record<OverheadCategory, number>;

export function emptyOverhead(): OverheadTally {
  return { reading: 0, thinking: 0, menus: 0, fighting: 0, looking: 0, walking: 0 };
}

export function totalOverhead(tally: OverheadTally): number {
  return OVERHEAD_CATEGORIES.reduce((sum, category) => sum + tally[category], 0);
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** Seconds to read a text and dismiss it. */
export function readingSeconds(text: string, model: HumanTimeModel): number {
  return (countWords(text) / model.readingWordsPerMinute) * 60 + model.secondsPerCard;
}

/** Seconds a person walks beyond what the shortest route took. */
export function extraWalkingSeconds(walkedSeconds: number, model: HumanTimeModel): number {
  return walkedSeconds * (model.walkingInefficiency - 1);
}

/** The usual model with some numbers replaced. Throws on a name it does not know or a value that is no sensible number. */
export function humanTimeWith(changes: Readonly<Record<string, unknown>>): HumanTimeModel {
  const model: HumanTimeModel = { ...DEFAULT_HUMAN_TIME };
  for (const [name, value] of Object.entries(changes)) {
    if (!isModelKey(name)) throw new Error(`The time model has no "${name}". It has: ${Object.keys(DEFAULT_HUMAN_TIME).join(', ')}`);
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) throw new Error(`"${name}" needs a number that is not negative`);
    model[name] = value;
  }
  if (model.readingWordsPerMinute === 0) throw new Error('"readingWordsPerMinute" cannot be 0');
  return model;
}

function isModelKey(name: string): name is keyof HumanTimeModel {
  return Object.hasOwn(DEFAULT_HUMAN_TIME, name);
}
