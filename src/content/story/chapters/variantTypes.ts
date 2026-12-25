/**
 * How a telling of a chapter is written down. Each chapter has three: the same place and the
 * same piece of the seal, but another premise, another way in, other rooms and puzzles,
 * another way past what guards it, and another turn. One is dealt per game.
 *
 * Each is told in three movements: finding out elsewhere on the island what is wrong at the place;
 * the place itself; and, once the piece is in hand, what comes of it for the house and its people.
 *
 * The rules that play them are in src/sim/story/chapters/. Slots: the scene slots;
 * {place} {pieceSite}; {person} {personSite} for whoever is asked; {keySite}, {noteSite}, {next}, {at} in
 * tasks; {bearer} {bearerSite} for whoever is asked in a step called `bearer`; {ordinal} {glyph} {Glyph} {side} in papers; {order} for the shrines; and for a puzzle in
 * the step called `bells`, {bells} (the whole answer in prose) and {bells1}, {bells2}..., each
 * also with a capital: {Bells}, {Bells1}...
 */
import type { ItemId, MonsterKind, StructureKind } from '../../ids';
import type { ChapterId } from '../../text/chapterText';
import type { StoryCard } from '../../text/storyText';
import type { CurioLook, SiteKind } from '../../../world/types';
import type { Answer, Condition, Effect, RoleId } from '../sceneTypes';

/** How the written account of an answer goes wrong. Each calls for another way of putting it right. */
export type Flaw =
  /** Two that follow one another have changed places. */
  | 'swapped'
  /** Told from the last to the first. */
  | 'backwards'
  /** It goes round, and the teller begins in the wrong place. */
  | 'late'
  /** One of them doesn't belong, and has pushed out one that does. */
  | 'stranger'
  /** Every one is named, but in no order; the order has to be pieced together from what is said about them. */
  | 'scattered';

/**
 * One way of coming at a puzzle's answer; which one is dealt with the island. A paper gives an account
 * that is wrong in one respect, and something of another kind (the thing itself, or somebody who was there) shows
 * what is the matter with it. Neither will do alone. To take the paper at its word is the obvious mistake, and
 * making it tells the player something.
 *
 * Slots, in these texts only: {said1}, {said2}... the account as the paper has it, {said} the whole of it; {true1}, {true2}...
 * the answer; {used} everything in the answer, in the order of the buttons, which gives nothing away; and for a `stranger`,
 * {odd} what doesn't belong and {right} what it pushed out. Each also with a capital.
 */
export interface PuzzleVersion {
  flaw: Flaw;
  /** Counting from one: the first of the two that are swapped, where a late account begins, or whose place the stranger has. */
  at?: number;
  /** For a scattered account: the places in the answer of those it names, in the order it names them. */
  names?: readonly number[];
  /** For a scattered account: what the two sources say of the order, as pairs of places, the earlier first. */
  rules?: { written: readonly (readonly [number, number])[]; other: readonly (readonly [number, number])[] };
  /** Put into the paper that has the slot {bellsWritten}, for a puzzle in the step `bells`. */
  written: string;
  /** Added to the scene at the curio itself. */
  seen?: string;
  /** Said by whoever is asked at another step, after what they have to say already. */
  heard?: { from: string; text: string };
  /** What comes of taking the paper at its word. A clue, never a bare refusal. */
  trap: string;
  /** What the player writes in his journal as he goes on failing: first where to look, then which two things to lay side by side. The puzzle's own nudge comes last. */
  hints: readonly [string, string];
}

/** A thing to be set, struck or chosen in the right order. The order is dealt afresh in every game. */
export interface Puzzle {
  /** What can be chosen; between three and six. */
  options: readonly string[];
  /** The same, as the papers put them; otherwise simply without the capital. */
  told?: readonly string[];
  /** How many choices make the answer. */
  length: number;
  /** Whether the same option may come twice. */
  repeats?: true;
  /** The last option is a trap: it is never part of the answer. */
  lastIsNever?: true;
  /** The ways of coming at the answer; at least two in a telling's own puzzles. */
  versions: readonly PuzzleVersion[];
  /** Shown when the answer comes out wrong in any way but the obvious one, and it has to be begun again. */
  wrong: string;
  /** What it costs to be wrong. The same for all, and put in by index.ts. */
  penalty?: readonly Effect[];
  /** The last thing written in the journal after a good many failures. Gives the answer, so that nobody is ever stuck. */
  nudge: string;
}

interface StepParts {
  /** Names the step; puzzles are known by it in the texts. */
  id: string;
  /** What the journal tells the player to do. */
  task: string;
  /** The strand it belongs to, if it isn't the telling's own. Once the piece is in hand each thread is followed by itself. */
  thread?: string;
  /** A paper that changes hands here, or turns up with the thing, so that nobody has to be sent for it. */
  hands?: number;
}

/** What else is noticed in a scene by a player who has already learned something elsewhere. */
export interface FurtherReading {
  when: readonly Condition[];
  text: string;
}

/** Something to be examined, worked or decided upon at one of the island's curios. */
export interface ExamineStep extends StepParts {
  do: 'examine';
  /** What will serve, best first. If the place has none of them, anything else unclaimed there will do. */
  looks: readonly CurioLook[];
  /** The house, or the nearest place of one of these kinds, instead of the chapter's own. */
  at?: 'house' | readonly SiteKind[];
  /** What is seen on first reaching it. */
  scene: StoryCard;
  /** Added to the scene, each where it applies. */
  also?: readonly FurtherReading[];
  /** What must be so before it can be worked, and what is said when it is not. */
  when?: readonly Condition[];
  notYet?: string;
  puzzle?: Puzzle;
  /** Instead of a puzzle: a decision, any of which finishes the step. */
  answers?: readonly Answer[];
  /** Shown when it is done; left out where the answers speak for themselves. */
  done?: StoryCard;
  effects?: readonly Effect[];
  /** Opens the next of the place's sealed rooms. */
  opens?: true;
}

export type VariantStep = ExamineStep | (StepParts & (
  /** With no more said, the person the chapter belongs to; otherwise somebody else, the holder of one of these parts if possible, and what they have to say. */
  | { do: 'ask'; of?: readonly RoleId[]; spoken?: string }
  | { do: 'read'; paper: number }
  /** The key to a locked building of the chapter's. */
  | { do: 'key'; to: 'place' | 'pieceSite' }
  | { do: 'bring'; item: ItemId; count: number }
  | { do: 'build'; structure: StructureKind }
  | { do: 'company'; count: number }
  | { do: 'part'; item: 'fuse' | 'fuel_can' }
  | { do: 'power' }
  | { do: 'lamp' }
  | { do: 'transmitter' }
  | { do: 'plank' }
  | { do: 'board' }
  | { do: 'shrines' }
  | { do: 'guardian' }
  | { do: 'piece' }
));

export interface Guardian {
  card: StoryCard;
  monsters: readonly { kind: MonsterKind; count: number }[];
  /** The label and first moment of fighting it. */
  fight: { label: string; then: string };
  /** Other ways past it. */
  answers: readonly Answer[];
}

export interface ChapterVariant {
  id: string;
  chapter: ChapterId | 'radio';
  title: string;
  /** What else is going on there, where something has been woven in. */
  strand?: string;
  /** The journal when the chapter begins: the situation, and what to do about it. */
  description: string;
  /** Parts whose holder is the one to ask, best first; failing them, somebody of a fitting trade. */
  asks: readonly RoleId[];
  /** What they say, and what they say again if they come along to the place. */
  spoken: string;
  company?: StoryCard;
  steps: readonly VariantStep[];
  /**
   * Papers, in order. The first few are found at the place (see `papersAtThePlace`), and the second always carries the sign
   * for the stone circle; the rest lie elsewhere on the island, or are handed over by whoever has them.
   */
  papers: readonly StoryCard[];
  /** Why the piece cannot be had before a certain step is done. */
  barred?: { until: string; text: string };
  guardian?: Guardian;
  /** The journal when the piece is in hand; for the mast, when somebody has answered. */
  done: string;
  /** The journal when all that came of it is over too. */
  closed: string;
  /** What has changed on the island by it. */
  aftermath: readonly Effect[];
}
