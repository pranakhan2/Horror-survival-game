/** The automated player reasons puzzles out from what he has read, seen and been told, and from nothing else. */
import { describe, expect, it } from 'vitest';
import { hintsRead, reasonFrom } from '../src/autoplay/clues';
import { VARIANTS } from '../src/content/story/chapters/index';
import type { ExamineStep, Puzzle, PuzzleVersion } from '../src/content/story/chapters/variantTypes';
import { answerTo, asWritten, isSame, puzzleSlots, puzzlesOf, reasoningOf, versionOf } from '../src/sim/story/chapters/puzzles';

/** Islands on which each version is tried. */
const ISLANDS_EACH = 3;
const MOST_SEEDS = 200;

const VERSIONS = VARIANTS.flatMap((variant) => puzzlesOf(variant).flatMap((step) => step.puzzle.versions.map((version, index) => ({
  name: `${variant.id}: ${step.id}, version ${index + 1} (${version.flaw})`, variant, step, version,
}))));

/** Any gap that is not the puzzle's own is somebody's name, or a place's. */
const withNames = (text: string, slots: Record<string, string> = {}): string => text.replace(/\{(\w+)\}/g, (_, slot: string) => slots[slot] ?? 'Mrs. Such, or another');

function seedsDealing(variantId: string, step: ExamineStep & { puzzle: Puzzle }, version: PuzzleVersion): string[] {
  const seeds = Array.from({ length: MOST_SEEDS }, (_, index) => `clues-${index}`).filter((seed) => versionOf(seed, variantId, step.id, step.puzzle) === version);
  expect(seeds.length).toBeGreaterThanOrEqual(ISLANDS_EACH);
  return seeds.slice(0, ISLANDS_EACH);
}

describe.each(VERSIONS)('$name', ({ variant, step, version }) => {
  const { puzzle } = step;
  const islands = seedsDealing(variant.id, step, version).map((seed) => {
    const { seen, heard, hints } = reasoningOf(seed, variant.id, step);
    const slots = puzzleSlots(seed, variant);
    return {
      answer: answerTo(seed, variant.id, step.id, puzzle),
      papers: variant.papers.filter(({ text }) => text.includes(`{${step.id}Written}`)).map(({ text }) => withNames(text, slots)),
      others: [seen, heard?.text].flatMap((text) => (text ? [`Something first.\n\n${withNames(text)}`] : [])),
      hints: hints.map((hint) => withNames(hint)), nudge: withNames(puzzle.nudge, slots),
    };
  });

  it('comes out one way only, and the right one, once both accounts have been read', () => {
    for (const { answer, papers, others } of islands) {
      expect(papers).toHaveLength(1);
      expect(others.length).toBeGreaterThan(0);
      expect(reasonFrom(puzzle.options, [...papers, ...others])).toMatchObject({ type: 'reasoned', orders: [answer], flaw: version.flaw });
    }
  });

  it('leaves someone who has read only the paper with the paper\'s mistake', () => {
    for (const { answer, papers } of islands) {
      const written = asWritten(puzzle, version, answer);
      expect(isSame(written, answer)).toBe(false);
      expect(reasonFrom(puzzle.options, papers)).toEqual({ type: 'taken_on_trust', written });
    }
  });

  it('cannot be worked out without the paper', () => {
    for (const { others } of islands) {
      expect(reasonFrom(puzzle.options, ['The fog came in at four.'])).toEqual({ type: 'nothing' });
      expect(reasonFrom(puzzle.options, others)).toEqual({ type: 'nothing' });
    }
  });

  it('is given away by the last of the hints and by neither of the others', () => {
    for (const { answer, hints, nudge } of islands) {
      expect(reasonFrom(puzzle.options, hints)).toEqual({ type: 'nothing' });
      expect(reasonFrom(puzzle.options, [nudge])).toEqual({ type: 'told', order: answer });
      expect([[], hints.slice(0, 1), hints, [...hints, nudge]].map((read) => hintsRead(puzzle.options, read))).toEqual([0, 1, 2, 3]);
    }
  });
});
