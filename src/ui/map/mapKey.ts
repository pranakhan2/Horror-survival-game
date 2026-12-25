/** The key in the corner of the map: what each mark stands for. */
import { element } from '../dom';

/** The same marks that mapMarks.ts draws, small. */
const MARKS: readonly { mark: string; meaning: string }[] = [
  { mark: '<path d="M10 2l6 15-6-3.5-6 3.5z" fill="#b8651f" stroke="#fdf3dc"/>', meaning: 'You' },
  { mark: '<circle cx="10" cy="10" r="7" fill="none" stroke="#8c3a24" stroke-width="2"/><path d="M7 7l6 6M13 7l-6 6" stroke="#8c3a24" stroke-width="2"/>', meaning: 'Where to go next' },
  { mark: '<path d="M2 10l8-8 8 8h-3v7H5v-7z" fill="#2f281e"/>', meaning: 'Your uncle\'s house' },
  { mark: '<circle cx="10" cy="10" r="4.5" fill="#3f6a63" stroke="#efe6cd"/>', meaning: 'Someone you know' },
  { mark: '<path d="M4 17l1.5-5A7.5 5.5 0 1 1 9 13.5z" fill="#fdf3dc" stroke="#3f6a63" stroke-width="2"/>', meaning: 'Wants a word with you' },
  { mark: '<path d="M1 10h18" stroke="#4a3b2a" stroke-width="5"/>', meaning: 'Road' },
];

export function mapKey(): HTMLElement {
  return element('ul', { class: 'map__key', attributes: { 'aria-label': 'Key to the map' } }, ...MARKS.map(({ mark, meaning }) => {
    const row = element('li');
    row.innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true">${mark}</svg>`;
    row.append(meaning);
    return row;
  }));
}
