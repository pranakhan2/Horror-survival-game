/** The automated player works puzzles out from what he has read, and from nothing else. */
import { describe, expect, it } from 'vitest';
import { answerFromTexts } from '../src/autoplay/clues';
import { VARIANTS } from '../src/content/story/chapters/index';
import { answerTo, puzzleSlots } from '../src/sim/story/chapters/puzzles';

const PUZZLES = VARIANTS.flatMap((variant) => variant.steps.flatMap((step) => (step.do === 'examine' && step.puzzle ? [{ variant, step, puzzle: step.puzzle }] : [])));
const SEEDS = ['one', 'two', 'three', 'four', 'five'];

/** A paper as the player sees it: the puzzle's gaps with this island's answer, and any other gap with something or other. */
const written = (text: string, slots: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (_, slot: string) => slots[slot] ?? 'something, or other');

describe.each(PUZZLES.map((entry) => ({ name: `${entry.variant.id}: ${entry.step.id}`, ...entry })))('$name', ({ variant, step, puzzle }) => {
  it('can be worked out from the papers the chapter sends the player to', () => {
    const wanted = new Set(variant.steps.flatMap((other) => (other.do === 'read' ? [other.paper] : [])));
    for (const seed of SEEDS) {
      const papers = variant.papers.filter((_, index) => wanted.has(index)).map(({ text }) => written(text, puzzleSlots(seed, variant)));
      expect(answerFromTexts(puzzle.options, papers)).toEqual(answerTo(seed, variant.id, step.id, puzzle));
    }
  });

  it('can be worked out from the journal once it has given the answer away', () => {
    const nudge = written(puzzle.nudge, puzzleSlots('one', variant));
    expect(answerFromTexts(puzzle.options, [nudge])).toEqual(answerTo('one', variant.id, step.id, puzzle));
  });

  it('cannot be worked out by someone who has read nothing', () => {
    expect(answerFromTexts(puzzle.options, ['The fog came in at four.'])).toBeNull();
  });
});
