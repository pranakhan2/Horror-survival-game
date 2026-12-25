/** Connects the interface's `StoryPort` to the story system for one game. */
import { findSurvivor } from '../sim/queries';
import {
  assignJob, availableStoryChoices, baseSummary, buildOptions, buildStructure, chooseDialogueOption, chooseStoryChoice,
  currentObjective, getDialogue, jobRefusal, repairStructure, rest,
} from '../sim/story';
import { hasMark } from '../sim/story/scenes/marks';
import { createBeliefsTab } from '../ui/beliefsTab';
import { openStepsOf } from '../ui/openSteps';
import { enterAnswer, puzzleAtHand } from '../ui/puzzleAtHand';
import { waitingToSay } from '../ui/waiting';
import type { Confirmation, StoryPort } from '../ui/storyPort';
import type { SimContext } from '../sim/context';
import type { DialogueOption } from '../sim/types';
import type { Game } from './game';

export function createStoryPort({ context }: Game): StoryPort {
  const beliefsTab = createBeliefsTab(context);
  return {
    getDialogue: (survivorId) => getDialogue(context, survivorId),
    chooseDialogueOption: (survivorId, optionId) => chooseDialogueOption(context, survivorId, optionId),
    confirmationFor: (survivorId, option) => confirmationFor(context, survivorId, option),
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
    puzzleAtHand: () => puzzleAtHand(context),
    enterAnswer: (answer) => enterAnswer(context, answer),
    journalTabs: () => [beliefsTab()],
    currentObjective,
    openSteps: (quest) => openStepsOf(context, quest),
    waitingToSay: (survivorId) => waitingToSay(context, survivorId),
  };
}

/** An accusation cannot be unsaid, whoever it is made to; and what is done about a true one is settled for good. */
function confirmationFor(context: SimContext, survivorId: number, { id, label }: DialogueOption): Confirmation | null {
  const name = findSurvivor(context.state, survivorId)?.name;
  const isAdmitted = hasMark(context, 'betrayer_confronted');
  if (id === 'accuse' && !isAdmitted) {
    return {
      question: `Accuse ${name}?`, confirmLabel: 'Ask',
      detail: `You are about to ask whether ${name} told the chapel about your uncle. If you are wrong, you will lose some of their trust.`,
    };
  }
  if (id.startsWith('judge:') && isAdmitted) {
    return { question: `"${label}"`, detail: `This decides what becomes of ${name}. You cannot change your mind later.`, confirmLabel: 'Say it' };
  }
  return null;
}
