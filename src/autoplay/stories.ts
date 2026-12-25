/**
 * The islanders' own stories: the scenes they will play when they trust him, what he says to
 * them, and asking somebody to his face what the journal has led him to believe.
 */
import type { DialogueView, SurvivorState } from '../sim/types';
import type { AutoPlayer, FinalWay } from './hands';

/** Says something in a conversation and hears the answer; null when that ended it. */
export type Say = (optionId: string) => DialogueView | null;

/** Visits in a row that brought nothing of a person's own story before he stops calling for the sake of it. A new piece of the seal starts the count again. */
const MOST_EMPTY_VISITS = 2;

/** Answers without which one of the harder ways of shutting the gate cannot come about. A person would choose them for their own sake. */
const ANSWERS_WANTED: Partial<Record<FinalWay, readonly string[]>> = {
  two_voices: ['say:gills/line'], betrayer_holds: ['judge:redeem'],
};

/** Plays the next scene of someone's story if they will have it, and has out whatever he has come to believe of them. */
export function hearTheirStory(player: AutoPlayer, person: SurvivorState, view: DialogueView, say: Say): DialogueView {
  let current = view;
  const isOffered = (id: string): boolean => current.options.some((option) => option.id === id && option.disabledReason === undefined);
  const wants = ANSWERS_WANTED[player.settings.final] ?? [];
  let hasHeardAnything = false;
  const playOut = (opening: string): void => {
    const scene = say(opening);
    if (!scene) return;
    current = scene;
    const answers = scene.options.filter(({ id, disabledReason }) => /^(say|judge):/.test(id) && disabledReason === undefined);
    if (answers.length === 0) return;
    hasHeardAnything = true;
    player.recorder.charge('thinking', player.time.secondsPerStoryChoice);
    for (const { label } of answers) player.recorder.read(label);
    const answer = answers.find(({ id }) => wants.includes(id)) ?? player.rng.pick(answers);
    current = say(answer.id) ?? current;
  };
  player.recorder.during('side:stories', `person:${person.id}`, () => {
    if ((player.profile.accuses || player.settings.final === 'betrayer_holds') && isOffered('accuse')) playOut('accuse');
    if (isOffered('scene')) playOut('scene');
  });
  player.emptyVisits.set(person.id, hasHeardAnything ? 0 : (player.emptyVisits.get(person.id) ?? 0) + 1);
  return current;
}

/** Whether someone he knows may have more of their own story to tell. */
export function mayHaveMoreToSay(player: AutoPlayer, person: SurvivorState): boolean {
  if (player.profile.walkForStories === 0 || !player.state.base.established || person.status === 'stranger') return false;
  return (player.emptyVisits.get(person.id) ?? 0) < MOST_EMPTY_VISITS;
}

/** Whether they have something to say that they will not say to him yet. */
export function isHoldingBack(view: DialogueView): boolean {
  return view.options.some((option) => option.id === 'scene' && option.disabledReason !== undefined);
}
