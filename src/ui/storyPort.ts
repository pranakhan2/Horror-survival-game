/**
 * Everything the interface asks of the story system, in one place: conversations,
 * the household, building, resting, and the great decisions. The implementation is
 * in src/game/storyPortAdapter.ts. Quests, journal, survivors and structures are
 * plain state and are read straight from `game.state`.
 *
 * Refusals carry a `reason` written to be shown to the player.
 */
import type { StructureKind } from '../content/ids';
import type { BaseSummary, BuildOption, IntentResult, RestResult, StoryChoice } from '../sim/story';
import type { DialogueOption, DialogueView, QuestObjective, QuestState, SurvivorJob } from '../sim/types';
import type { OpenStep } from './openSteps';
import type { PuzzleAtHand, PuzzleReply } from './puzzleAtHand';

/** A page of the journal that the story keeps, beside the usual ones: what the player believes, say. Written to be shown as it is. */
export interface StoryJournalTab {
  id: string;
  label: string;
  /** Shown when there are no entries. */
  emptyText: string;
  groups: readonly { heading?: string; entries: readonly StoryJournalEntry[] }[];
  /** An ordinary entry of the journal that says the same less well, and is left out. */
  replacesEntryId?: number;
}

/** How far a thing is to be trusted, in a few words. */
export interface JournalMark {
  label: string;
  tone: 'confirmed' | 'disproved' | 'open';
}

export interface StoryJournalEntry {
  /** Changes whenever the entry should count as new again. */
  key: string;
  title: string;
  subtitle?: string;
  text: string;
  /** Settled, or no longer of use. */
  isFaded?: boolean;
  mark?: JournalMark;
  /** What it rests on. Each is flagged as new until it has been read. */
  evidence?: readonly { key: string; title: string; text: string; mark?: JournalMark }[];
}

/** Something to be asked before an answer is given that cannot be taken back. */
export interface Confirmation {
  question: string;
  detail: string;
  confirmLabel: string;
}

export interface StoryPort {
  /** Opens a conversation. This changes state, so call it once and keep the view it returns. */
  getDialogue(survivorId: number): DialogueView;
  /** Says something; null means the conversation is over. */
  chooseDialogueOption(survivorId: number, optionId: string): DialogueView | null;
  /** What to ask before saying it; null for nearly everything. */
  confirmationFor(survivorId: number, option: DialogueOption): Confirmation | null;

  /** The build menu. Show `option.cost`, which includes what perks save, rather than `option.def.cost`. */
  buildOptions(): BuildOption[];
  buildStructure(kind: StructureKind, plotId: number): IntentResult;
  /** Mends a damaged structure for the cost listed in `baseSummary`. */
  repairStructure(kind: StructureKind): IntentResult;

  /** Sleeps for some hours, at home or behind any barred door. */
  rest(hours: number): RestResult;
  baseSummary(): BaseSummary;
  /** Why a resident cannot take a job, or undefined when they can. */
  jobRefusal(survivorId: number, job: SurvivorJob): string | undefined;
  assignJob(survivorId: number, job: SurvivorJob): IntentResult;

  /** Decisions open to the player: about whoever or whatever he has met, or the device he last used. Usually empty. */
  availableStoryChoices(): StoryChoice[];
  chooseStoryChoice(id: string): IntentResult;
  /** The puzzle at the device last used, with all that the player has to go on; null when there is none. */
  puzzleAtHand(): PuzzleAtHand | null;
  /** Enters a whole answer to it, by position among its options. */
  enterAnswer(answer: readonly number[]): PuzzleReply;

  /** Further tabs for the journal, in order; none when the story has nothing of the kind. */
  journalTabs(): readonly StoryJournalTab[];

  /** The step of a quest the player is on. */
  currentObjective(quest: QuestState): QuestObjective | undefined;
  /** Every step of a quest that can be got on with, the nearest first. */
  openSteps(quest: QuestState): OpenStep[];
  /** What somebody the player knows is waiting to say, in a few words each; usually nothing. */
  waitingToSay(survivorId: number): readonly string[];
}
