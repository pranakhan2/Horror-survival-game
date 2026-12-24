/** The last page. */
import type { GameState, JournalEntry } from '../../sim/types';
import { element, paragraphs } from '../dom';
import { divider } from '../ornament/ornaments';
import { button } from '../widgets/button';
import { playTime } from '../wording';

type Ending = NonNullable<GameState['ending']>;

/** Set small above the closing page. */
const ENDING_NAMES: Record<Ending, string> = {
  died: 'You died on the island', lost_mind: 'You lost your mind to the fog', ritual_undone: 'The gate is shut',
  escaped: 'You left on the ferry', joined_the_fog: 'You went down to the sea',
};

/** `page` is the closing journal entry, written by the story. */
export function createEpilogue(ending: Ending, page: JournalEntry | undefined, playSeconds: number, onReturn: () => void): HTMLElement {
  return element('div', { class: `epilogue epilogue--${ending}` },
    element('div', { class: 'epilogue__content' },
      element('p', { class: 'epilogue__name', text: ENDING_NAMES[ending] }),
      element('h1', { class: 'epilogue__title', text: page?.title ?? 'The end' }),
      divider(),
      paragraphs(page?.text ?? ''),
      element('p', { class: 'hint epilogue__time', text: `Time played: ${playTime(playSeconds)}` }),
      button({ label: 'Return to title', kind: 'primary', onPress: onReturn })));
}
