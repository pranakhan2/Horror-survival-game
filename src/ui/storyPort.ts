/**
 * Everything the interface asks of the story system, in one place: conversations,
 * the household, building, resting, and the great decisions. The real
 * implementation is supplied by src/game/storyPortAdapter.ts. Quests, journal,
 * survivors and structures are plain state and are read straight from `game.state`.
 */
import type { ItemStack, StructureDef } from '../content/defs';
import type { StructureKind } from '../content/ids';
import type { ActionResult } from '../sim/gameplay';
import type { DialogueView, SurvivorJob } from '../sim/types';

/** One line of the build menu. */
export interface BuildChoice {
  def: StructureDef;
  canBuild: boolean;
  /** What is still short, counting pack and stash together. */
  missing: ItemStack[];
  unmetRequirements: StructureKind[];
  alreadyBuilt: boolean;
}

/** The state of the household, for the base panel. */
export interface HouseholdSummary {
  defence: number;
  beds: number;
  residents: { survivorId: number; name: string; job: SurvivorJob }[];
  /** Short sentences worth knowing: what the day's work brings, who is ill. */
  notes: string[];
}

/** A weighty decision offered where the player stands. */
export interface StoryChoiceView {
  id: string;
  label: string;
  description: string;
}

export interface StoryPort {
  /** Opens a conversation. */
  getDialogue(survivorId: number): DialogueView;
  /** Says something; null means the conversation is over. */
  chooseDialogueOption(survivorId: number, optionId: string): DialogueView | null;

  buildOptions(): BuildChoice[];
  buildStructure(kind: StructureKind, plotId: number): ActionResult;
  /** Mends a damaged structure, at a cost in wood and nails. */
  repairStructure(kind: StructureKind): ActionResult;

  /** Sleeps for some hours, at home or in any secure shelter. */
  rest(hours: number): ActionResult;
  baseSummary(): HouseholdSummary;
  assignJob(survivorId: number, job: SurvivorJob): ActionResult;

  /** Decisions open to the player right now; empty when there are none. */
  availableStoryChoices(): StoryChoiceView[];
  chooseStoryChoice(id: string): ActionResult;
}

const NOT_YET: ActionResult = { ok: false, reason: 'Not available yet.' };

/** Harmless stand-in that lets the interface run without a story system. */
export function createPlaceholderStoryPort(): StoryPort {
  return {
    getDialogue: (survivorId) => ({
      survivorId, speakerName: 'Someone', text: 'They look at you, and seem about to speak.', options: [{ id: 'bye', label: 'Goodbye.' }],
    }),
    chooseDialogueOption: () => null,
    buildOptions: () => [],
    buildStructure: () => NOT_YET,
    repairStructure: () => NOT_YET,
    rest: () => NOT_YET,
    baseSummary: () => ({ defence: 0, beds: 0, residents: [], notes: [] }),
    assignJob: () => NOT_YET,
    availableStoryChoices: () => [],
    chooseStoryChoice: () => NOT_YET,
  };
}
