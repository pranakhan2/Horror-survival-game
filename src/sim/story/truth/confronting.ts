/**
 * Asking somebody to their face whether they told the chapel. It can be asked of whoever the
 * player has come to suspect, who may be innocent; and once it is out, it has to be judged.
 */
import {
  ACCUSATION_JOURNAL, ACCUSE_OPENING, CONFESSIONS, DENIALS, JUDGEMENTS, JUDGE_OPENING, WRONGED_ANSWERS,
} from '../../../content/story/confrontation';
import type { Answer } from '../../../content/story/sceneTypes';
import type { SimContext } from '../../context';
import type { DialogueOption, SurvivorState } from '../../types';
import { dealOf } from '../deal';
import { changeTrust } from '../effects';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { answersOnOffer, carryOut, isOpen } from '../scenes/effects';
import { hasMark, outcomeOf, setMark } from '../scenes/marks';
import { sceneSlots } from '../scenes/sceneSlots';
import { WRONGLY_ACCUSED_TRUST } from '../tuning';
import { beliefOn } from './beliefs';
import { evidenceById, noteEvidence } from './evidence';

/** The question, if this is the person it would be put to; or the matter still to be judged. */
export function accuseOption(ctx: SimContext, person: SurvivorState): DialogueOption | null {
  const { betrayerId, suspectId } = dealOf(ctx).truth;
  const slots = sceneSlots(ctx, person);
  if (person.id === betrayerId && hasMark(ctx, 'betrayer_confronted')) {
    return outcomeOf(ctx, 'betrayer') === null ? { id: 'accuse', label: fill(JUDGE_OPENING, slots) } : null;
  }
  const belief = beliefOn(ctx, 'betrayer');
  const isSuspected = (belief === 'betrayer' && person.id === betrayerId) || (belief === 'suspect' && person.id === suspectId && !hasMark(ctx, 'accused_wrongly'));
  return isSuspected ? { id: 'accuse', label: fill(ACCUSE_OPENING, slots) } : null;
}

/** What they say when it is put to them. */
export function accuse(ctx: SimContext, person: SurvivorState): { text: string; options: DialogueOption[] } | null {
  if (!accuseOption(ctx, person)) return null;
  const { truth } = dealOf(ctx);
  const slots = sceneSlots(ctx, person);
  const isRight = person.id === truth.betrayerId;
  const answers = isRight ? JUDGEMENTS : WRONGED_ANSWERS;
  const text = fill(isRight ? CONFESSIONS[truth.motive] : DENIALS[truth.herring], slots);
  if (isRight && !hasMark(ctx, 'betrayer_confronted')) {
    setMark(ctx, 'betrayer_confronted');
    const { title, text: entry } = ACCUSATION_JOURNAL.right;
    writeJournal(ctx, 'person', fill(title, slots), fill(entry, { ...slots, confession: text }));
  }
  if (!isRight) {
    setMark(ctx, 'accused_wrongly');
    changeTrust(person, WRONGLY_ACCUSED_TRUST);
    writeJournal(ctx, 'person', fill(ACCUSATION_JOURNAL.wrong.title, slots), fill(ACCUSATION_JOURNAL.wrong.text, slots));
    // What looked so bad has been explained, by the one who knows.
    noteEvidence(ctx, evidenceById(`${truth.herring}_clear`));
  }
  return { text, options: answersOnOffer(ctx, answers).map((answer) => ({ id: `judge:${answer.id}`, label: fill(answer.label, slots) })) };
}

/** What the player has decided to do about it. Returns what is said to that. */
export function judge(ctx: SimContext, person: SurvivorState, answerId: string): string | null {
  const isBetrayer = person.id === dealOf(ctx).truth.betrayerId;
  if (isBetrayer ? !hasMark(ctx, 'betrayer_confronted') || outcomeOf(ctx, 'betrayer') !== null : !hasMark(ctx, 'accused_wrongly')) return null;
  const answers: readonly Answer[] = isBetrayer ? JUDGEMENTS : WRONGED_ANSWERS;
  const answer = answers.find(({ id }) => id === answerId);
  if (!answer || !isOpen(ctx, answer)) return null;
  const spoken = fill(answer.then, sceneSlots(ctx, person));
  carryOut(ctx, answer.effects, person);
  return spoken;
}
