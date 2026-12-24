/** Shown while the island is being made. */
import { element } from '../dom';

const LINES = [
  'The ferry leaves Kingsport…',
  'Past the breakwater, and the bell buoy…',
  'The lights of the mainland go, one at a time…',
  'Devil Reef to starboard. No one remarks on it…',
];

/** The lines follow one another by CSS alone, since the page is too busy to do it. */
export function createLoadingScreen(): HTMLElement {
  return element('div', { class: 'loading', attributes: { role: 'status' } },
    element('div', { class: 'loading__lamp' }),
    element('div', { class: 'loading__lines' }, ...LINES.map((text, index) => element('p', { text, variables: { '--order': index } }))),
    element('p', { class: 'hint', text: 'Making the island. This can take several seconds.' }));
}
