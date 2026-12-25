/**
 * The puzzle under the player's hand, gathered into one piece for the interface: its scene, what he has to go on,
 * the hints he has reached and what came of his last try. A whole answer can be entered here at once.
 */
import { SOURCE_HEADINGS } from '../../content/text/chapterText';
import type { SimContext } from '../context';
import type { JournalEntry } from '../types';
import { availableStoryChoices } from './choices';
import { PuzzleClaim, enteredSoFar, hintsReached, lastTryAt, openClaim, slotsFor, tryAnswer } from './chapters/examine';
import type { CurioClaim } from './chapters/curioClaims';
import { reasoningOf } from './chapters/puzzles';
import { tellingOf } from './chapters/telling';
import { FLAGS, flagNumber } from './flags';
import { capitalise, fill } from './phrases';
import { allHold } from './scenes/conditions';

/** One of the things that a puzzle is worked out from. */
export interface PuzzleSource {
  kind: keyof typeof SOURCE_HEADINGS;
  heading: string;
  /** The page of the journal that it's on, if it is on one. */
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
  /** What has been entered a piece at a time, by position among the options. */
  entered: readonly number[];
  /** What is written about it, and then what was seen or heard. */
  sources: readonly PuzzleSource[];
  /** The hints reached so far, in the order they came: where to look, what to compare, the answer. Their number is the stage reached. */
  hints: readonly string[];
  /** The latest wrong try, if there has been one. */
  lastTry: PuzzleTry | null;
}

/** What came of entering a whole answer. */
export type PuzzleReply =
  | { ok: false; reason: string }
  | { ok: true; isSolved: true }
  | { ok: true; isSolved: false; title: string; lastTry: PuzzleTry; newHint: string | null; hintsReached: number; minutesLost: number; sanityLost: number };

const NOTHING_THERE = 'There is nothing here to work out.';

/** The puzzle whose choices are open to the player now, or null. Changes nothing. */
export function puzzleAtHand(ctx: SimContext): PuzzleAtHand | null {
  const claim = claimAtHand(ctx);
  if (!claim) return null;
  const { step } = claim;
  const { puzzle } = step;
  const { written, seen, heard } = reasoningOf(ctx.island.seed, tellingOf(ctx, claim.ground).id, step);
  const tell = (text: string): string => fill(text, slotsFor(ctx, claim));
  const further = (step.also ?? []).filter(({ when }) => allHold(ctx, when)).map(({ text }) => text);
  const fromJournal = (kind: 'written' | 'heard', words: string): PuzzleSource => {
    const page = newestWith(ctx.state.journal, tell(words));
    return { kind, heading: SOURCE_HEADINGS[kind], title: page?.title, text: page?.text ?? null };
  };
  return {
    title: capitalise(tell(step.scene.title)),
    scene: tell([step.scene.text, ...further, ...(seen ? [seen] : [])].join('\n\n')),
    options: puzzle.options, length: puzzle.length, mayRepeat: puzzle.repeats === true,
    costsSanity: puzzle.penalty?.some(({ does }) => does === 'sanity') === true, entered: enteredSoFar(ctx, claim),
    sources: [
      fromJournal('written', written),
      ...(seen ? [{ kind: 'seen', heading: SOURCE_HEADINGS.seen, text: tell(seen) } as const] : []),
      ...(heard ? [fromJournal('heard', heard.text)] : []),
    ],
    hints: hintsReached(ctx, claim), lastTry: lastTryAt(ctx, claim),
  };
}

/** Enters a whole answer, by position among the options, and says what came of it. Anything begun a piece at a time is forgotten. The journal is seen to. */
export function enterAnswer(ctx: SimContext, answer: readonly number[]): PuzzleReply {
  const claim = claimAtHand(ctx);
  const { puzzle, scene } = claim?.step ?? {};
  if (!claim || !puzzle || !scene || answer.length !== puzzle.length || answer.some((option) => puzzle.options[option] === undefined)) {
    return { ok: false, reason: NOTHING_THERE };
  }
  const { clockMinutes, player } = ctx.state;
  const { sanity } = player;
  const stageBefore = hintsReached(ctx, claim).length;
  if (tryAnswer(ctx, claim, answer)) return { ok: true, isSolved: true };
  const hints = hintsReached(ctx, claim);
  return {
    ok: true, isSolved: false, title: capitalise(fill(scene.title, slotsFor(ctx, claim))), lastTry: lastTryAt(ctx, claim)!,
    newHint: hints.length > stageBefore ? hints.at(-1)! : null, hintsReached: hints.length,
    minutesLost: Math.round(ctx.state.clockMinutes - clockMinutes), sanityLost: Math.max(0, sanity - ctx.state.player.sanity),
  };
}

function claimAtHand(ctx: SimContext): PuzzleClaim | null {
  if (!availableStoryChoices(ctx).some(({ id }) => id.startsWith('puzzle:'))) return null;
  const device = ctx.island.interactables[flagNumber(ctx.state, FLAGS.activeDevice, -1)];
  const claim = device?.type === 'device' ? openClaim(ctx, device) : null;
  return claim && hasPuzzle(claim) ? claim : null;
}

function hasPuzzle(claim: CurioClaim): claim is PuzzleClaim {
  return claim.step.puzzle !== undefined;
}

function newestWith(journal: readonly JournalEntry[], words: string): JournalEntry | undefined {
  // The same words may open a sentence in one place and not in the other.
  const wanted = words.toLowerCase();
  return [...journal].reverse().find(({ text }) => text.toLowerCase().includes(wanted));
}
