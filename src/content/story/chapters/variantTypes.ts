/**
 * How a telling of a chapter is written down. Each chapter has three: the same place and the
 * same piece of the seal, but another premise, another way in, other rooms and puzzles,
 * another way past what guards it, and another turn. One is dealt per game.
 *
 * The rules that play them are in src/sim/story/chapters/. Slots: the scene slots;
 * {place} {pieceSite}; {person} {personSite} for whoever is asked; {keySite}, {noteSite}, {next} in
 * tasks; {ordinal} {glyph} {Glyph} {side} in papers; {order} for the shrines; and for a puzzle in
 * the step called `bells`, {bells} (the whole answer in prose) and {bells1}, {bells2}..., each
 * also with a capital: {Bells}, {Bells1}...
 */
import type { ItemId, MonsterKind, StructureKind } from '../../ids';
import type { ChapterId } from '../../text/chapterText';
import type { StoryCard } from '../../text/storyText';
import type { CurioLook } from '../../../world/types';
import type { Answer, Condition, Effect, RoleId } from '../sceneTypes';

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
  /** Shown when the answer comes out wrong, and it has to be begun again. */
  wrong: string;
  /** What it costs to be wrong. */
  penalty?: readonly Effect[];
  /** Written in the journal after a few failures. Gives the answer. */
  nudge: string;
}

interface StepParts {
  /** Names the step; puzzles are known by it in the texts. */
  id: string;
  /** What the journal tells the player to do. */
  task: string;
}

/** Something to be examined, worked or decided upon at one of the island's curios. */
export interface ExamineStep extends StepParts {
  do: 'examine';
  /** What will serve, best first. If the place has none of them, anything else unclaimed there will do. */
  looks: readonly CurioLook[];
  /** The house instead of the chapter's own place. */
  at?: 'house';
  /** What is seen on first reaching it. */
  scene: StoryCard;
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
  | { do: 'ask' }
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
  /** The journal when the chapter begins: the situation, and what to do about it. */
  description: string;
  /** Parts whose holder is the one to ask, best first; failing them, somebody of a fitting trade. */
  asks: readonly RoleId[];
  /** What they say, and what they say again if they come along to the place. */
  spoken: string;
  company?: StoryCard;
  steps: readonly VariantStep[];
  /** Papers found there, in order. The second always carries the sign for the stone circle. */
  papers: readonly StoryCard[];
  /** Why the piece cannot be had before a certain step is done. */
  barred?: { until: string; text: string };
  guardian?: Guardian;
  /** The journal when the piece is in hand. */
  done: string;
  /** What has changed on the island by it. */
  aftermath: readonly Effect[];
}
