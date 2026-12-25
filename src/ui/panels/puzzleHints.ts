/** The hints about a puzzle, which come in three stages as the player goes wrong, and always say which stage has been reached. */
import { element, paragraphs } from '../dom';

/** What each stage tells, in order. */
const STAGES = ['Where to look', 'What to compare', 'The answer'] as const;

/** The newest hint under its heading, or nothing before there is one. */
export function hintBox(hint: string | null, reached: number): HTMLElement | null {
  if (hint === null || reached === 0) return null;
  return element('div', { class: 'puzzle__hint' },
    element('h3', { text: STAGES[reached - 1]! }),
    element('span', { class: 'puzzle__stage', text: `Hint ${reached} of ${STAGES.length}` }),
    paragraphs(hint));
}
