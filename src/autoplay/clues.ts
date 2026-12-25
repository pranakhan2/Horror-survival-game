/**
 * Working out a puzzle from what has been read. Every puzzle's answer is written in some paper
 * of its chapter, in the paper's own words. This finds the passage among the texts the player
 * has been shown and turns the words back into the options on the buttons.
 *
 * It looks only at the content files, which say how each paper is worded, and at texts already
 * read. It never asks the game for the answer: what has not been read cannot be worked out.
 */
import type { ExamineStep, Puzzle } from '../content/story/chapters/variantTypes';
import { VARIANTS } from '../content/story/chapters/index';

type PuzzleStep = ExamineStep & { puzzle: Puzzle };

/** One passage that gives the answer or part of it, with its gaps still open. */
interface Passage {
  template: string;
  step: PuzzleStep;
}

/** The options that make the answer, by position, or null while the texts do not say. `labels` are the buttons, in order. */
export function answerFromTexts(labels: readonly string[], texts: readonly string[]): number[] | null {
  for (const passage of passagesFor(labels)) {
    const words = wordings(passage.step.puzzle);
    const pattern = patternOf(passage, words);
    for (const text of texts) {
      const found = pattern.exec(text);
      if (found) return found.slice(1).flatMap((part) => optionsNamedIn(part, words));
    }
  }
  return null;
}

/** Every passage in the game that speaks of a puzzle with these buttons. */
function passagesFor(labels: readonly string[]): Passage[] {
  const isShown = (puzzle: Puzzle): boolean => puzzle.options.length === labels.length && puzzle.options.every((option, index) => option === labels[index]);
  return VARIANTS.flatMap((variant) => variant.steps.flatMap((step) => {
    if (step.do !== 'examine' || !step.puzzle || !isShown(step.puzzle)) return [];
    const puzzleStep = step as PuzzleStep;
    return [...variant.papers.map((paper) => paper.text), step.puzzle.nudge]
      .filter((template) => gapsOf(step.id).test(template)).map((template) => ({ template, step: puzzleStep }));
  }));
}

/** The gaps in which a paper names the puzzle's options: {bells}, or {bells1} and so on. */
function gapsOf(stepId: string): RegExp {
  return new RegExp(`\\{${stepId}\\d?\\}`, 'i');
}

/** How the papers name each option. */
function wordings(puzzle: Puzzle): string[] {
  return puzzle.options.map((option, index) => puzzle.told?.[index] ?? option.charAt(0).toLowerCase() + option.slice(1));
}

/** The passage as a pattern: the puzzle's gaps are caught, and any other gap may hold anything. */
function patternOf({ template, step }: Passage, words: readonly string[]): RegExp {
  const anyOption = `(?:${[...words].sort((a, b) => b.length - a.length).map(escaped).join('|')})`;
  const source = template.split(/(\{\w+\})/).map((part) => {
    if (!/^\{\w+\}$/.test(part)) return escaped(part);
    if (!gapsOf(step.id).test(part)) return '[\\s\\S]*?';
    return /\d\}$/.test(part) ? `(${anyOption})` : `(${anyOption}(?:(?:, and |, | and )${anyOption})*)`;
  }).join('');
  return new RegExp(source, 'i');
}

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The options a caught passage names, in the order it names them. */
function optionsNamedIn(part: string, words: readonly string[]): number[] {
  const named: number[] = [];
  let rest = part.toLowerCase();
  while (rest.length > 0) {
    const option = words.map((word, index) => ({ index, word: word.toLowerCase() }))
      .filter(({ word }) => rest.startsWith(word)).sort((a, b) => b.word.length - a.word.length)[0];
    if (option) named.push(option.index);
    rest = rest.slice(option?.word.length ?? 1);
  }
  return named;
}
