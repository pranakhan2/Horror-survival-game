/** Cards that interrupt play: things read, things that happen, and questions to be sure. Decisions have a card of their own. */
import { element, paragraphs } from '../dom';
import { divider } from '../ornament/ornaments';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';

/** Something written, held up to the light. */
export function noteCard(title: string, text: string): CardFactory {
  return (close) => ({
    label: title, className: 'card--paper card--note', isDismissible: true,
    content: element('div', { class: 'card__content' },
      element('h2', { class: 'card__title', text: title }),
      element('div', { class: 'scroll' }, paragraphs(text)),
      element('footer', { class: 'card__footer' },
        element('span', { class: 'hint', text: 'Kept in your journal.' }),
        button({ label: 'Fold it away', onPress: close }))),
  });
}

/** A beat of the story. */
export function incidentCard(title: string, text: string): CardFactory {
  return (close) => ({
    label: title, className: 'card--paper card--incident', isDismissible: true,
    content: element('div', { class: 'card__content' },
      element('h2', { class: 'card__title', text: title }),
      divider(),
      element('div', { class: 'scroll' }, paragraphs(text)),
      element('footer', { class: 'card__footer' }, button({ label: 'Continue', onPress: close }))),
  });
}

/** Asks before doing something that cannot be taken back. */
export function confirmCard(question: string, detail: string, confirmLabel: string, onConfirm: () => void, onRefuse?: () => void): CardFactory {
  return (close) => ({
    label: question, className: 'card--confirm', ornament: 'signs', isDismissible: true, closesOnOutsideTap: true,
    content: element('div', { class: 'card__content' },
      element('h2', { class: 'card__title', text: question }), element('p', { class: 'prose', text: detail }),
      element('div', { class: 'actions actions--centred' },
        button({ label: 'No', onPress: () => { close(); onRefuse?.(); } }),
        button({ label: confirmLabel, kind: 'danger', onPress: () => { close(); onConfirm(); } }))),
  });
}
