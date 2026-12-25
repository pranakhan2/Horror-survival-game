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
import type { DialogueView, QuestObjective, QuestState, SurvivorJob } from '../sim/types';

/** A page of the journal that the story keeps, beside the usual ones: what the player believes, say. Written to be shown as it is. */
export interface StoryJournalTab {
  id: string;
  label: string;
  /** Shown when there are no entries. */
  emptyText: string;
  groups: readonly { heading?: string; entries: readonly StoryJournalEntry[] }[];
}

export interface StoryJournalEntry {
  /** Changes whenever the entry should count as new again. */
  key: string;
  title: string;
  subtitle?: string;
  text: string;
  /** Settled, or no longer of use. */
  isFaded?: boolean;
}

export interface StoryPort {
  /** Opens a conversation. This changes state, so call it once and keep the view it returns. */
  getDialogue(survivorId: number): DialogueView;
  /** Says something; null means the conversation is over. */
  chooseDialogueOption(survivorId: number, optionId: string): DialogueView | null;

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

  /** Decisions open to the player beside the device they last used; usually empty. */
  availableStoryChoices(): StoryChoice[];
  chooseStoryChoice(id: string): IntentResult;

  /** Further tabs for the journal, in order; none when the story has nothing of the kind. */
  journalTabs(): readonly StoryJournalTab[];

  /** The step of a quest the player is on. */
  currentObjective(quest: QuestState): QuestObjective | undefined;
}
