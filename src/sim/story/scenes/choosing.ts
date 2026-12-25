/** Puts the answers of a written scene before the player as buttons, and carries out the one he picks. */
import type { Answer } from '../../../content/story/sceneTypes';
import type { SimContext } from '../../context';
import type { SurvivorState } from '../../types';
import { IntentResult, OK, refuse } from '../effects';
import { Slots, fill } from '../phrases';
import { answersOnOffer, carryOut, isOpen } from './effects';
import { sceneSlots } from './sceneSlots';

/** A decision as the interface shows it. */
export interface StoryChoice {
  id: string;
  label: string;
  description: string;
}

/** The answers as buttons. One that cannot be given yet says what it wants instead of what it does. */
export function answerChoices(ctx: SimContext, prefix: string, answers: readonly Answer[], extra: Slots = {}): StoryChoice[] {
  const slots = { ...sceneSlots(ctx), ...extra };
  return answersOnOffer(ctx, answers).map((answer) => ({
    id: `${prefix}:${answer.id}`, label: fill(answer.label, slots),
    description: fill((isOpen(ctx, answer) ? answer.hint : answer.lacking) ?? '', slots),
  }));
}

/** Carries out the answer an id names. `tell` shows what came of it, before anything else follows. */
export function giveAnswer(
  ctx: SimContext, answers: readonly Answer[], answerId: string, tell: (then: string, answer: Answer) => void, self?: SurvivorState,
): IntentResult {
  const answer = answers.find(({ id }) => id === answerId);
  if (!answer) return refuse('There is nothing like that to be done here.');
  if (!isOpen(ctx, answer)) return refuse(fill(answer.lacking ?? 'You cannot do that now.', sceneSlots(ctx, self)));
  tell(answer.then, answer);
  carryOut(ctx, answer.effects, self);
  return OK;
}
