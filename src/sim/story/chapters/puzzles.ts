/**
 * The answers to the chapters' puzzles, dealt afresh for each island, and with each the way of coming at it:
 * what the papers have wrong, and what there is to put it right by.
 */
import type { ChapterVariant, ExamineStep, Puzzle, PuzzleVersion } from '../../../content/story/chapters/variantTypes';
import { Rng } from '../../../core/rng';
import { Slots, capitalise, fill, listInProse } from '../phrases';

type PuzzleStep = ExamineStep & { puzzle: Puzzle };

/** The options that make the answer, by position in the puzzle's list. */
export function answerTo(seed: string, variantId: string, stepId: string, puzzle: Puzzle): number[] {
  const rng = new Rng(`${seed}:puzzle:${variantId}:${stepId}`);
  const usable = usableIn(puzzle);
  if (!puzzle.repeats) return rng.shuffled(usable).slice(0, puzzle.length);
  for (;;) {
    const answer = answerWithRepeats(rng, puzzle, usable);
    // It must be plain where it begins, and wrong if it's taken as any of the papers might have it.
    const beginsOnlyOnce = answer.lastIndexOf(answer[0]!) === 0;
    if (beginsOnlyOnce && puzzle.versions.every((version) => !isSame(asWritten(puzzle, version, answer), answer))) return answer;
  }
}

/** One option over and over would hardly be a message: every answer uses at least three different ones. */
function answerWithRepeats(rng: Rng, puzzle: Puzzle, usable: readonly number[]): number[] {
  const varied = rng.shuffled(usable).slice(0, Math.min(3, usable.length));
  const rest = Array.from({ length: puzzle.length - varied.length }, () => rng.pick(usable));
  return rng.shuffled([...varied, ...rest]);
}

/** The options that may come into an answer. */
function usableIn(puzzle: Puzzle): number[] {
  return puzzle.options.map((_, index) => index).slice(0, puzzle.lastIsNever ? -1 : undefined);
}

export function isSame(one: readonly number[], other: readonly number[]): boolean {
  return one.length === other.length && one.every((option, position) => option === other[position]);
}

/** Which way of coming at a puzzle's answer this island was dealt. */
export function versionOf(seed: string, variantId: string, stepId: string, puzzle: Puzzle): PuzzleVersion {
  return new Rng(`${seed}:reasoning:${variantId}:${stepId}`).pick(puzzle.versions);
}

/** The option that has no business in the answer, for an account with a stranger in it. */
function strangerIn(puzzle: Puzzle, answer: readonly number[]): number {
  return puzzle.lastIsNever ? puzzle.options.length - 1 : puzzle.options.findIndex((_, option) => !answer.includes(option));
}

/** The answer as the paper gives it, which is to say wrong. Entering this is the obvious mistake. */
export function asWritten(puzzle: Puzzle, { flaw, at = 1, names = [] }: PuzzleVersion, answer: readonly number[]): number[] {
  const position = at - 1;
  switch (flaw) {
    case 'swapped': return answer.map((option, index) => (index === position ? answer[index + 1]! : index === position + 1 ? answer[position]! : option));
    case 'backwards': return [...answer].reverse();
    case 'late': return [...answer.slice(position), ...answer.slice(0, position)];
    case 'stranger': return answer.map((option, index) => (index === position ? strangerIn(puzzle, answer) : option));
    case 'scattered': return names.map((place) => answer[place - 1]!);
  }
}

/** An option as a paper would put it. */
export function asTold(puzzle: Puzzle, option: number): string {
  const plain = puzzle.options[option]!;
  return puzzle.told?.[option] ?? plain.charAt(0).toLowerCase() + plain.slice(1);
}

/** The words a puzzle's own texts may use: the account as it's written, and what is true. */
function reasoningSlots(puzzle: Puzzle, version: PuzzleVersion, answer: readonly number[]): Slots {
  const slots: Slots = {};
  const put = (name: string, words: string): void => {
    slots[name] = words;
    slots[capitalise(name)] = capitalise(words);
  };
  const told = (options: readonly number[]): string[] => options.map((option) => asTold(puzzle, option));
  const written = told(asWritten(puzzle, version, answer));
  put('said', listInProse(written));
  written.forEach((word, position) => put(`said${position + 1}`, word));
  told(answer).forEach((word, position) => put(`true${position + 1}`, word));
  put('used', listInProse(told(puzzle.options.map((_, option) => option).filter((option) => answer.includes(option)))));
  if (version.flaw === 'stranger') {
    put('odd', asTold(puzzle, strangerIn(puzzle, answer)));
    put('right', asTold(puzzle, answer[(version.at ?? 1) - 1]!));
  }
  return slots;
}

function namesLeftOpen(text: string): Slots {
  return Object.fromEntries([...text.matchAll(/\{(\w+)\}/g)].map(([slot, name]) => [name!, slot]));
}

/** A puzzle's texts as this island tells them, but for the names of people. */
export function reasoningOf(seed: string, variantId: string, { id, puzzle }: PuzzleStep): PuzzleVersion {
  const version = versionOf(seed, variantId, id, puzzle);
  const slots = reasoningSlots(puzzle, version, answerTo(seed, variantId, id, puzzle));
  // The people's names are left to be filled in by whoever shows the text.
  const tell = (text: string): string => fill(text, { ...namesLeftOpen(text), ...slots });
  return {
    ...version, written: tell(version.written), seen: version.seen && tell(version.seen), trap: tell(version.trap),
    heard: version.heard && { from: version.heard.from, text: tell(version.heard.text) },
    hints: [tell(version.hints[0]), tell(version.hints[1])],
  };
}

/** The puzzles of a telling, step by step. */
export function puzzlesOf(variant: ChapterVariant): PuzzleStep[] {
  return variant.steps.filter((step): step is PuzzleStep => step.do === 'examine' && step.puzzle !== undefined);
}

/** For a puzzle in the step `bells`: {bellsWritten} for the paper that tells of it; {bells}, the answer, and {bells1}, {bells2}..., each with a capital too. */
export function puzzleSlots(seed: string, variant: ChapterVariant): Slots {
  const slots: Slots = {};
  const put = (name: string, words: string): void => {
    slots[name] = words;
    slots[capitalise(name)] = capitalise(words);
  };
  for (const step of puzzlesOf(variant)) {
    const words = answerTo(seed, variant.id, step.id, step.puzzle).map((option) => asTold(step.puzzle, option));
    put(step.id, listInProse(words));
    words.forEach((word, position) => put(`${step.id}${position + 1}`, word));
    slots[`${step.id}Written`] = reasoningOf(seed, variant.id, step).written;
  }
  return slots;
}

/** What somebody has to add, at the step where they're asked, that bears on a puzzle. */
export function heardAt(seed: string, variant: ChapterVariant, stepId: string): string[] {
  return puzzlesOf(variant).flatMap((step) => {
    const { heard } = reasoningOf(seed, variant.id, step);
    return heard?.from === stepId ? [heard.text] : [];
  });
}
