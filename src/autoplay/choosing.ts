/**
 * Decisions put on a card: reading what is offered, taking one, answering whoever has been met
 * by chance, and settling matters with whatever guards a piece of the seal.
 */
import { availableStoryChoices, chooseStoryChoice } from '../sim/story';
import type { StoryChoice } from '../sim/story';
import type { AutoPlayer } from './hands';
import { findRest, healthShare, setLight } from './survival';

/** Fit enough to start a fight he can put off. */
const READY_HEALTH = 0.7;

/** What is on offer now, by the beginning of its id, to someone who knows the words already. */
export function offered(player: AutoPlayer, prefix = ''): StoryChoice[] {
  return availableStoryChoices(player.ctx).filter(({ id }) => id.startsWith(prefix));
}

/** The same, for the first time: a person has to read it all. */
export function readChoices(player: AutoPlayer, prefix = ''): StoryChoice[] {
  const choices = offered(player, prefix);
  for (const { label, description } of choices) player.recorder.read(`${label}. ${description}`);
  return choices;
}

/** Takes one of the decisions on offer. Returns whether it could be taken. */
export function take(player: AutoPlayer, choiceId: string): boolean {
  const isDone = player.attempt(choiceId.split(':').slice(0, 2).join(':'), chooseStoryChoice(player.ctx, choiceId));
  player.advance();
  return isDone;
}

/** Weighs the decisions on offer and takes this one, if it is there. */
export function choose(player: AutoPlayer, choiceId: string): boolean {
  if (!readChoices(player).some((choice) => choice.id === choiceId)) {
    player.stuck.noteRefusal(choiceId, 'the choice was not offered');
    return false;
  }
  player.recorder.charge('thinking', player.time.secondsPerStoryChoice);
  return take(player, choiceId);
}

/** Decides among these as the fancy takes him, passing over any that prove not to be open to him. Returns the one taken. */
export function takeAny(player: AutoPlayer, choices: readonly StoryChoice[]): string | null {
  if (choices.length === 0) return null;
  player.recorder.charge('thinking', player.time.secondsPerStoryChoice);
  return player.rng.shuffled(choices).find(({ id }) => take(player, id))?.id ?? null;
}

/** Answers whoever or whatever has been met by chance, there and then, as the card stays up until he does. */
export function answerEncounter(player: AutoPlayer): void {
  const choices = readChoices(player, 'encounter:');
  if (choices.length === 0) return;
  const [, id] = choices[0]!.id.split(':');
  player.recorder.during('side:encounters', `encounter:${id}`, () => takeAny(player, choices));
}

/** Whether something stands in front of him and waits to see what he will do. */
export function isFacingGuardian(player: AutoPlayer): boolean {
  return availableStoryChoices(player.ctx).some(({ id }) => id.startsWith('guardian:'));
}

/** Deals with a guardian: by some other way if that is his nature and one is open, otherwise by fighting when he is fit to. */
export function faceGuardian(player: AutoPlayer): boolean {
  const choices = readChoices(player, 'guardian:');
  const fight = choices.find(({ id }) => id.endsWith(':fight'));
  if (!fight) return false;
  const ground = fight.id.split(':')[1]!;
  const { guardians } = player.settings;
  const triesWords = guardians === 'as_he_is' ? player.profile.triesWords : guardians === 'words';
  const others = choices.filter((choice) => choice !== fight);
  if (triesWords && takeOtherWay(player, others)) {
    player.guardiansMet.push({ ground, way: 'words' });
    return true;
  }
  // He can walk away from it to mend: it will be there when he comes back.
  if (healthShare(player) < READY_HEALTH && player.state.clockMinutes >= player.restPostponedUntil) return findRest(player) || true;
  if (!choose(player, fight.id)) return false;
  player.guardiansMet.push({ ground, way: 'fight' });
  return true;
}

/** Several of the other ways want a light in the hand, so he tries again with one. */
function takeOtherWay(player: AutoPlayer, others: Parameters<typeof takeAny>[1]): boolean {
  if (takeAny(player, others) !== null) return true;
  setLight(player, true);
  return player.state.player.lightOn && takeAny(player, others) !== null;
}
