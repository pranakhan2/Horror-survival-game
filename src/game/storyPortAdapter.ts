/** Connects the interface's `StoryPort` to the story system for one game. */
import { findSurvivor } from '../sim/queries';
import {
  assignJob, availableStoryChoices, baseSummary, buildOptions, buildStructure, chooseDialogueOption, chooseStoryChoice,
  currentObjective, getDialogue, jobRefusal, repairStructure, rest,
} from '../sim/story';
import type { StoryPort } from '../ui/storyPort';
import type { Game } from './game';

export function createStoryPort({ context }: Game): StoryPort {
  return {
    getDialogue: (survivorId) => getDialogue(context, survivorId),
    chooseDialogueOption: (survivorId, optionId) => chooseDialogueOption(context, survivorId, optionId),
    buildOptions: () => buildOptions(context),
    buildStructure: (kind, plotId) => buildStructure(context, kind, plotId),
    repairStructure: (kind) => repairStructure(context, kind),
    rest: (hours) => rest(context, hours),
    baseSummary: () => baseSummary(context),
    jobRefusal: (survivorId, job) => {
      const survivor = findSurvivor(context.state, survivorId);
      return survivor ? jobRefusal(context, survivor, job) : 'There is no such person.';
    },
    assignJob: (survivorId, job) => assignJob(context, survivorId, job),
    availableStoryChoices: () => availableStoryChoices(context),
    chooseStoryChoice: (id) => chooseStoryChoice(context, id),
    // The story has no pages of its own yet. When it does, they are handed over here and the journal shows them.
    journalTabs: () => [],
    currentObjective,
  };
}
