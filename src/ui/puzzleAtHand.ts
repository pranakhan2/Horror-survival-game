/**
 * The puzzle under the player's hand, gathered into one piece: its scene, what he has to go on,
 * the hints he has reached and what came of his last try. Entering a whole answer is done here too,
 * since the story itself takes it a piece at a time.
 *
 * Whatever a wrong try brings to light is a clue, so it is written on the same page of the journal
 * as the story's own hints about that puzzle.
 */
import type { Puzzle } from '../content/story/chapters/variantTypes';
import { NUDGE_TITLE } from '../content/text/chapterText';
import type { SimContext } from '../sim/context';
import { interactWith } from '../sim/gameplay';
import { FLAGS, type IntentResult, availableStoryChoices, chooseStoryChoice } from '../sim/story';
import { openClaim } from '../sim/story/chapters/examine';
import type { CurioClaim } from '../sim/story/chapters/curioClaims';
import { chapterLayouts, radioGround } from '../sim/story/chapters/layout';
import { asTold, reasoningOf } from '../sim/story/chapters/puzzles';
import { chapterSlots } from '../sim/story/chapters/steps';
import { tellingOf } from '../sim/story/chapters/telling';
import { flagNumber, flagText } from '../sim/story/flags';
import { writeJournal } from '../sim/story/journal';
import { capitalise, fill, listInProse, worldSlots } from '../sim/story/phrases';
import { allHold } from '../sim/story/scenes/conditions';
import type { JournalEntry } from '../sim/types';
import { isPuzzle } from './storyDecisions';

/** One of the things that a puzzle is worked out from. */
export interface PuzzleSource {
  heading: string;
  title?: string;
  /** Null while the player has not come by it. */
  text: string | null;
}

export interface PuzzleTry {
  /** What was entered, in words. */
  entered: string;
  response: string;
}

export interface PuzzleAtHand {
  title: string;
  /** What the player saw when he put his hand on it. */
  scene: string;
  options: readonly string[];
  /** How many of them make an answer. */
  length: number;
  mayRepeat: boolean;
  /** Whether a wrong try takes something out of the player, besides his time. */
  costsSanity: boolean;
  /** What had been entered already when a game was saved by an older version, by position among the options. */
  entered: readonly number[];
  /** Side by side: what is written about it, and what was seen or heard. */
  sources: readonly PuzzleSource[];
  /** The hints reached so far, in the order they came: where to look, what to compare, the answer. */
  hints: readonly string[];
  /** The latest wrong try, if there has been one. */
  lastTry: PuzzleTry | null;
}

/** What came of entering a whole answer. */
export type PuzzleReply =
  | { ok: false; reason: string }
  | { ok: true; isSolved: true }
  | { ok: true; isSolved: false; title: string; lastTry: PuzzleTry; newHint: string | null; hintsReached: number; minutesLost: number; sanityLost: number };

type PuzzleClaim = CurioClaim & { step: { puzzle: Puzzle } };

const TRIED = 'I tried this: ';
const NOTHING_THERE = 'There is nothing here to work out.';

/** The puzzle whose choices are open to the player now, or null. */
export function puzzleAtHand(context: SimContext): PuzzleAtHand | null {
  const claim = claimAtHand(context);
  if (!claim) return null;
  const { step } = claim;
  const { puzzle } = step;
  const { journal } = context.state;
  const tell = teller(context, claim);
  const telling = tellingOf(context, claim.ground);
  const { written, seen, heard, hints } = reasoningOf(context.island.seed, telling.id, step);
  const further = (step.also ?? []).filter(({ when }) => allHold(context, when)).map(({ text }) => text);
  const paper = newestWith(journal, tell(written));
  const told = heard && newestWith(journal, tell(heard.text));
  const notes = notesOn(context, claim)?.text ?? '';
  return {
    title: capitalise(tell(step.scene.title)),
    scene: tell([step.scene.text, ...further, ...(seen ? [seen] : [])].join('\n\n')),
    options: puzzle.options, length: puzzle.length, mayRepeat: puzzle.repeats === true,
    costsSanity: puzzle.penalty?.some(({ does }) => does === 'sanity') === true, entered: enteredSoFar(context, claim),
    sources: [
      { heading: 'What is written', title: paper?.title, text: paper?.text ?? null },
      seen ? { heading: 'What I can see here', text: tell(seen) } : { heading: 'What I was told', title: told?.title, text: told?.text ?? null },
    ],
    hints: [...hints, puzzle.nudge].map(tell).filter((hint) => notes.includes(hint)),
    lastTry: lastTryIn(notes),
  };
}

/** Enters a whole answer, by position among the options, and says what came of it. */
export function enterAnswer(context: SimContext, answer: readonly number[]): PuzzleReply {
  const claim = claimAtHand(context);
  const before = puzzleAtHand(context);
  if (!claim || !before) return { ok: false, reason: NOTHING_THERE };
  // An older save may hold the beginning of some other answer. Looking at the thing again clears it.
  const isBegunOtherwise = before.entered.some((option, position) => option !== answer[position]);
  if (isBegunOtherwise) interactWith(context, claim.curio.id);
  const { clockMinutes } = context.state;
  const { sanity } = context.state.player;

  let story: string | null = null;
  const stopListening = context.events.on('incident', ({ id, text }) => { if (id === 'puzzle_wrong') story = text; });
  const result = enterEach(context, answer.slice(isBegunOtherwise ? 0 : before.entered.length));
  stopListening();
  if (!result.ok) return { ok: false, reason: result.reason };
  if (story === null) return { ok: true, isSolved: true };

  const { puzzle } = claim.step;
  const hints = hintsOn(context, claim);
  const newHint = hints.length > before.hints.length ? hints.at(-1)! : null;
  const lastTry = { entered: listInProse(answer.map((option) => asTold(puzzle, option))), response: withoutHint(story, newHint) };
  noteTry(context, claim, lastTry);
  return {
    ok: true, isSolved: false, title: before.title, lastTry, newHint, hintsReached: hints.length,
    minutesLost: Math.round(context.state.clockMinutes - clockMinutes), sanityLost: Math.max(0, sanity - context.state.player.sanity),
  };
}

function enterEach(context: SimContext, options: readonly number[]): IntentResult {
  let result: IntentResult = { ok: false, reason: NOTHING_THERE };
  for (const option of options) {
    const choice = availableStoryChoices(context).filter(({ id }) => id.startsWith('puzzle:'))[option];
    if (!choice) return { ok: false, reason: NOTHING_THERE };
    result = chooseStoryChoice(context, choice.id);
    if (!result.ok) return result;
  }
  return result;
}

function claimAtHand(context: SimContext): PuzzleClaim | null {
  if (!isPuzzle(availableStoryChoices(context))) return null;
  const device = context.island.interactables[flagNumber(context.state, FLAGS.activeDevice, -1)];
  const claim = device?.type === 'device' ? openClaim(context, device) : null;
  return claim && hasPuzzle(claim) ? claim : null;
}

function hasPuzzle(claim: CurioClaim): claim is PuzzleClaim {
  return claim.step.puzzle !== undefined;
}

/** Fills in the names of people and places as the claim's own chapter has them. */
function teller(context: SimContext, { ground }: CurioClaim): (text: string) => string {
  const layout = chapterLayouts(context.island).find(({ id }) => id === ground) ?? radioGround(context.island);
  const slots = { ...worldSlots(context), ...chapterSlots(context, layout) };
  return (text) => fill(text, slots);
}

function enteredSoFar({ state }: SimContext, { ground, step }: CurioClaim): number[] {
  const entered = flagText(state, `puzzle:${ground}:${step.id}`);
  return entered ? entered.split('.').map(Number) : [];
}

function newestWith(journal: readonly JournalEntry[], words: string): JournalEntry | undefined {
  // The same words may open a sentence in one place and not in the other.
  const wanted = words.toLowerCase();
  return [...journal].reverse().find(({ text }) => text.toLowerCase().includes(wanted));
}

// ---------------------------------------------------------------------------
// The page of the journal
// ---------------------------------------------------------------------------

function titleOfNotes({ step }: PuzzleClaim): string {
  return fill(NUDGE_TITLE, { title: step.scene.title });
}

function notesOn({ state }: SimContext, claim: PuzzleClaim): JournalEntry | undefined {
  const title = titleOfNotes(claim);
  return state.journal.find((entry) => entry.title === title);
}

function hintsOn(context: SimContext, claim: PuzzleClaim): string[] {
  const notes = notesOn(context, claim)?.text ?? '';
  const { hints } = reasoningOf(context.island.seed, tellingOf(context, claim.ground).id, claim.step);
  return [...hints, claim.step.puzzle.nudge].map(teller(context, claim)).filter((hint) => notes.includes(hint));
}

/** The story tells the reply and the hint in one breath; they are shown apart. */
function withoutHint(text: string, hint: string | null): string {
  return hint !== null && text.endsWith(hint) ? text.slice(0, -hint.length).trimEnd() : text;
}

/** Puts a try at the head of the page, in place of any earlier mention of the same one. */
function noteTry(context: SimContext, claim: PuzzleClaim, { entered, response }: PuzzleTry): void {
  const note = `${TRIED}${entered}.\n\n${response}`;
  const page = notesOn(context, claim);
  if (!page) {
    writeJournal(context, 'lore', titleOfNotes(claim), note);
    return;
  }
  page.text = [note, page.text.replace(note, '')].join('\n\n').replace(/\n{3,}/g, '\n\n').trimEnd();
  page.minute = Math.floor(context.state.clockMinutes);
}

function lastTryIn(notes: string): PuzzleTry | null {
  const parts = notes.split('\n\n');
  const at = parts.findIndex((part) => part.startsWith(TRIED));
  const response = parts[at + 1];
  return at < 0 || response === undefined ? null : { entered: parts[at]!.slice(TRIED.length, -1), response };
}
