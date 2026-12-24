/** Cards that interrupt play: things read, things that happen, and things to decide. */
import { element, paragraphs } from '../dom';
import type { UiContext } from '../uiContext';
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
      element('div', { class: 'ornament' }),
      element('div', { class: 'scroll' }, paragraphs(text)),
      element('footer', { class: 'card__footer' }, button({ label: 'Continue', onPress: close }))),
  });
}

/** Decisions at an altar, a ramp or a shrine. `onOffered` is told which were shown. */
export function storyChoiceCard(ui: UiContext, onOffered: (choiceIds: string[]) => void): CardFactory {
  return (close) => {
    const choices = ui.story.availableStoryChoices();
    if (choices.length === 0) return null;
    onOffered(choices.map((choice) => choice.id));
    return {
      label: 'A decision', className: 'card--choice', isDismissible: true,
      content: element('div', { class: 'card__content' },
        element('h2', { class: 'card__title', text: 'What will you do?' }),
        element('div', { class: 'choices scroll' }, ...choices.map((choice) => element('button', {
          class: 'choice', attributes: { type: 'button' },
          onClick: () => { close(); ui.attempt(ui.story.chooseStoryChoice(choice.id)); },
        }, element('span', { class: 'choice__label', text: choice.label }), element('span', { class: 'choice__description', text: choice.description })))),
        button({ label: 'Not now', kind: 'quiet', onPress: close })),
    };
  };
}

/** Asks before doing something that cannot be taken back. */
export function confirmCard(question: string, detail: string, confirmLabel: string, onConfirm: () => void): CardFactory {
  return (close) => ({
    label: question, className: 'card--confirm', isDismissible: true,
    content: element('div', { class: 'card__content' },
      element('h2', { class: 'card__title', text: question }), element('p', { class: 'prose', text: detail }),
      element('div', { class: 'actions actions--centred' },
        button({ label: 'No', onPress: close }),
        button({ label: confirmLabel, kind: 'danger', onPress: () => { close(); onConfirm(); } }))),
  });
}
