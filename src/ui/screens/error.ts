/** For when the game cannot run at all. */
import { element } from '../dom';
import { button } from '../widgets/button';

export function createErrorScreen(title: string, explanation: string): HTMLElement {
  return element('div', { class: 'error-screen' },
    element('div', { class: 'error-screen__content' },
      element('h1', { text: title }), element('p', { class: 'prose', text: explanation }),
      button({ label: 'Try again', kind: 'primary', onPress: () => window.location.reload() })));
}
