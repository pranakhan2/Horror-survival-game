/** Shown while the island is being made: lines of the crossing, and how far the work has come. */
import { element, setText } from '../dom';

const LINES = [
  'The ferry leaves Kingsport…',
  'Past the breakwater, and the bell buoy…',
  'The lights of the mainland go, one at a time…',
  'Devil Reef to starboard. No one remarks on it…',
];

/** The two long pieces of work, in order. The page can be painted between them but not during either. */
export const LOADING_STEPS = ['Making the island', 'Building the houses and the rooms'] as const;

export interface LoadingScreen {
  element: HTMLElement;
  /** `step` is an index into `LOADING_STEPS`. Allow a paint afterwards, or it will not be seen. */
  showStep(step: number): void;
}

/** The lines follow one another by CSS alone, since the page is too busy to do it. */
export function createLoadingScreen(): LoadingScreen {
  const progress = element('p', { class: 'hint' });
  const marks = LOADING_STEPS.map(() => element('span', { class: 'loading__step' }));
  const showStep = (step: number): void => {
    setText(progress, `${LOADING_STEPS[step]} (${step + 1} of ${LOADING_STEPS.length}). This can take several seconds.`);
    marks.forEach((mark, index) => {
      mark.classList.toggle('is-done', index < step);
      mark.classList.toggle('is-current', index === step);
    });
  };
  showStep(0);
  return {
    showStep,
    element: element('div', { class: 'loading', attributes: { role: 'status' } },
      element('div', { class: 'loading__lamp' }),
      element('div', { class: 'loading__lines' }, ...LINES.map((text, index) => element('p', { text, variables: { '--order': index } }))),
      element('div', { class: 'loading__progress' }, element('div', { class: 'loading__steps', attributes: { 'aria-hidden': 'true' } }, ...marks), progress)),
  };
}
