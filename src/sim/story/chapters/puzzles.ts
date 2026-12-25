/** The answers to the chapters' puzzles, dealt afresh for each island, and how the papers word them. */
import type { ChapterVariant, ExamineStep, Puzzle } from '../../../content/story/chapters/variantTypes';
import { Rng } from '../../../core/rng';
import { Slots, capitalise, listInProse } from '../phrases';

/** The options that make the answer, by position in the puzzle's list. */
export function answerTo(seed: string, variantId: string, stepId: string, puzzle: Puzzle): number[] {
  const rng = new Rng(`${seed}:puzzle:${variantId}:${stepId}`);
  const usable = puzzle.options.map((_, index) => index).slice(0, puzzle.lastIsNever ? -1 : undefined);
  if (!puzzle.repeats) return rng.shuffled(usable).slice(0, puzzle.length);
  // One option over and over would hardly be a message: every answer uses at least three different ones.
  const varied = rng.shuffled(usable).slice(0, Math.min(3, usable.length));
  const rest = Array.from({ length: puzzle.length - varied.length }, () => rng.pick(usable));
  return rng.shuffled([...varied, ...rest]);
}

/** An option as a paper would put it. */
export function asTold(puzzle: Puzzle, option: number): string {
  const plain = puzzle.options[option]!;
  return puzzle.told?.[option] ?? plain.charAt(0).toLowerCase() + plain.slice(1);
}

/** For a puzzle in the step `bells`: {bells}, {bells1}, {bells2}... and each with a capital. */
export function puzzleSlots(seed: string, variant: ChapterVariant): Slots {
  const slots: Slots = {};
  const put = (name: string, words: string): void => {
    slots[name] = words;
    slots[capitalise(name)] = capitalise(words);
  };
  for (const step of variant.steps) {
    if (step.do !== 'examine' || !step.puzzle) continue;
    const { puzzle } = step as ExamineStep & { puzzle: Puzzle };
    const words = answerTo(seed, variant.id, step.id, puzzle).map((option) => asTold(puzzle, option));
    put(step.id, listInProse(words));
    words.forEach((word, position) => put(`${step.id}${position + 1}`, word));
  }
  return slots;
}
