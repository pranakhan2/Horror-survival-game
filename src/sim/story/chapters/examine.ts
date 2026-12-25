/**
 * What happens at the curios a chapter has a use for: the scene is shown, and then there is
 * something to work out, or to decide, before the chapter goes on.
 */
import type { ExamineStep, Puzzle } from '../../../content/story/chapters/variantTypes';
import { NUDGE_TITLE, PUZZLE_SO_FAR } from '../../../content/text/chapterText';
import type { DeviceSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { showCard } from '../cards';
import { activate, isActivated } from '../deviceState';
import { IntentResult, OK, refuse } from '../effects';
import { flagNumber, flagText } from '../flags';
import { writeJournal } from '../journal';
import { Slots, capitalise, fill, listInProse, numberWord } from '../phrases';
import { currentObjective, currentStepId, questTrack, setStepProgress } from '../quests/engine';
import { StoryChoice, answerChoices, giveAnswer } from '../scenes/choosing';
import { allHold } from '../scenes/conditions';
import { carryOut } from '../scenes/effects';
import { setMark } from '../scenes/marks';
import { WRONG_TRIES_BEFORE_NUDGE } from '../tuning';
import { CurioClaim, chapterClaims } from './curioClaims';
import { openEarnedDoors } from './doors';
import { Ground, chapterLayouts, radioGround } from './layout';
import { chapterQuest } from './progress';
import { answerTo, asTold } from './puzzles';
import { chapterSlots } from './steps';
import { tellingOf } from './telling';

const flagsOf = ({ ground, step }: CurioClaim) => ({
  /** The options set so far, by number, joined with dots. */
  entered: `puzzle:${ground}:${step.id}`,
  wrongTries: `puzzleTries:${ground}:${step.id}`,
});

/** The claim on this curio, if its chapter has come to it and it is still to be done. */
export function openClaim(ctx: SimContext, curio: DeviceSpot): CurioClaim | null {
  if (isActivated(ctx, curio)) return null;
  const claim = chapterClaims(ctx).find(({ ground, step }) => {
    const quest = chapterQuest(ctx, ground);
    // What the journal says is what counts: a chapter begun in an older version may have settled on another curio.
    return quest?.status === 'active' && currentStepId(ctx, quest) === step.id && currentObjective(quest)?.targetId === curio.id;
  });
  return claim ? { ...claim, curio } : null;
}

/** The player has put his hand on a curio that his chapter was waiting for. */
export function examineForChapter(ctx: SimContext, claim: CurioClaim): void {
  const { step } = claim;
  const slots = slotsFor(ctx, claim);
  delete ctx.state.flags[flagsOf(claim).entered];
  if (!allHold(ctx, step.when)) {
    ctx.events.emit('log', { text: fill(step.notYet ?? '', slots), tone: 'neutral' });
    return;
  }
  const further = (step.also ?? []).filter(({ when }) => allHold(ctx, when)).map(({ text }) => text);
  showCard(ctx, `examine:${claim.ground}:${step.id}`, { title: step.scene.title, text: [step.scene.text, ...further].join('\n\n') }, slots);
  if (!step.puzzle && !step.answers) finish(ctx, claim);
}

/** What can be done at it now. Each stage of a puzzle has ids of its own, so that it is put to the player anew. */
export function examineChoices(ctx: SimContext, curio: DeviceSpot): StoryChoice[] {
  const claim = openClaim(ctx, curio);
  if (!claim || !allHold(ctx, claim.step.when)) return [];
  const { step } = claim;
  if (step.answers) return answerChoices(ctx, `examine:${step.id}`, step.answers, slotsFor(ctx, claim));
  if (!step.puzzle) return [];
  const { puzzle } = step;
  const entered = enteredSoFar(ctx, claim);
  const tries = flagNumber(ctx.state, flagsOf(claim).wrongTries);
  return puzzle.options.map((label, option) => ({
    id: `puzzle:${step.id}:${tries}.${entered.length}:${option}`, label,
    description: `${capitalise(ORDER_WORDS[entered.length]!)} of ${numberWord(puzzle.length)}.`,
  }));
}
const ORDER_WORDS = ['first', 'second', 'third', 'fourth', 'fifth'] as const;

/** Acts on one of the choices above. */
export function chooseAtCurio(ctx: SimContext, curio: DeviceSpot, choiceId: string): IntentResult {
  const claim = openClaim(ctx, curio);
  if (!claim || !examineChoices(ctx, curio).some(({ id }) => id === choiceId)) return refuse('There is nothing like that to be done here.');
  const [kind, , ...rest] = choiceId.split(':');
  if (kind === 'puzzle') return enter(ctx, claim, claim.step.puzzle!, Number(rest[1]));
  return giveAnswer(ctx, claim.step.answers!, rest[0]!, (then) => {
    showCard(ctx, `examined:${claim.step.id}`, { title: claim.step.scene.title, text: then }, slotsFor(ctx, claim));
    finish(ctx, claim);
  });
}

function enteredSoFar(ctx: SimContext, claim: CurioClaim): number[] {
  const text = flagText(ctx.state, flagsOf(claim).entered);
  return text ? text.split('.').map(Number) : [];
}

function enter(ctx: SimContext, claim: CurioClaim, puzzle: Puzzle, option: number): IntentResult {
  const { step } = claim;
  const flags = flagsOf(claim);
  const slots = slotsFor(ctx, claim);
  const entered = [...enteredSoFar(ctx, claim), option];
  if (entered.length < puzzle.length) {
    ctx.state.flags[flags.entered] = entered.join('.');
    const soFar = capitalise(listInProse(entered.map((chosen) => asTold(puzzle, chosen))));
    showCard(ctx, 'puzzle_step', { title: step.scene.title, text: PUZZLE_SO_FAR }, { ...slots, soFar });
    return OK;
  }
  delete ctx.state.flags[flags.entered];
  const answer = answerTo(ctx.island.seed, tellingOf(ctx, claim.ground).id, step.id, puzzle);
  if (entered.every((chosen, position) => chosen === answer[position])) {
    setMark(ctx, `solved:${step.id}`);
    finish(ctx, claim);
    return OK;
  }
  const tries = flagNumber(ctx.state, flags.wrongTries) + 1;
  ctx.state.flags[flags.wrongTries] = tries;
  carryOut(ctx, puzzle.penalty);
  const patience = Math.max(1, Math.round(WRONG_TRIES_BEFORE_NUDGE * difficultyOf(ctx.state).threatPressure));
  const nudge = tries === patience ? fill(puzzle.nudge, slots) : null;
  if (nudge) writeJournal(ctx, 'lore', fill(NUDGE_TITLE, { title: step.scene.title }), nudge);
  showCard(ctx, 'puzzle_wrong', { title: step.scene.title, text: nudge ? `${puzzle.wrong}\n\n${nudge}` : puzzle.wrong }, slots);
  return OK;
}

function finish(ctx: SimContext, claim: CurioClaim): void {
  const { step, curio } = claim;
  const slots = slotsFor(ctx, claim);
  if (step.done) {
    showCard(ctx, `done:${step.id}`, step.done, slots);
    writeJournal(ctx, 'event', fill(step.done.title, slots), fill(step.done.text, slots));
  }
  carryOut(ctx, step.effects);
  const quest = chapterQuest(ctx, claim.ground);
  // Where another step waits for the same thing, it has not done its work yet.
  const isWantedAgain = chapterClaims(ctx).some((other) => !(other.ground === claim.ground && other.step.id === step.id) && other.curio.id === curio.id && !isDone(ctx, other));
  if (!isWantedAgain) activate(ctx, curio);
  else if (quest) setStepProgress(ctx, quest, step.id, 1);
  if (quest?.status === 'active') openEarnedDoors(ctx, groundOf(ctx, claim), quest);
}

function isDone(ctx: SimContext, { ground, step }: CurioClaim): boolean {
  const quest = chapterQuest(ctx, ground);
  if (!quest) return false;
  const index = questTrack(ctx, quest).findIndex(({ id }) => id === step.id);
  return quest.status !== 'active' || quest.objectives[index]?.done === true;
}

function slotsFor(ctx: SimContext, claim: CurioClaim): Slots {
  return chapterSlots(ctx, groundOf(ctx, claim));
}

function groundOf(ctx: SimContext, claim: CurioClaim): Ground {
  return chapterLayouts(ctx.island).find((layout) => layout.id === claim.ground) ?? radioGround(ctx.island);
}

/** For the debug tools: the thing is taken as looked at, worked out and decided. */
export function settleClaim(ctx: SimContext, claim: CurioClaim): void {
  if (claim.step.puzzle) setMark(ctx, `solved:${claim.step.id}`);
  const [answer] = claim.step.answers?.filter(({ effects }) => !effects?.some(({ does }) => does === 'attack')) ?? [];
  if (answer) carryOut(ctx, answer.effects);
  finish(ctx, claim);
}

/** For the tests and the debug tools: the choices that solve the puzzle at a step, in order. */
export function solutionOf(ctx: SimContext, claim: { ground: CurioClaim['ground']; step: ExamineStep }): number[] {
  return claim.step.puzzle ? answerTo(ctx.island.seed, tellingOf(ctx, claim.ground).id, claim.step.id, claim.step.puzzle) : [];
}
