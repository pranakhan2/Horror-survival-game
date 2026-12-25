/** Talking to someone. What is said, and what may be said back, comes entirely from the story. */
import type { DialogueOption, DialogueView } from '../../sim/types';
import { findSurvivor } from '../../sim/queries';
import { element, fillWith, paragraphs } from '../dom';
import type { UiContext } from '../uiContext';
import type { Sheet } from '../widgets/panelHost';
import { speakerProfession } from '../wording';
import { confirmCard } from './storyCards';

export function createDialogueSheet(ui: UiContext, survivorId: number): Sheet {
  const body = element('div', { class: 'sheet__body dialogue' });

  const choose = (optionId: string): void => {
    const next = ui.story.chooseDialogueOption(survivorId, optionId);
    if (next) draw(next);
    else if (ui.panels.openSheetId === 'dialogue') ui.panels.closeSheet();
  };

  /** Says it, once he is sure, if it is something that cannot be unsaid. */
  const press = (option: DialogueOption): void => {
    const asked = ui.story.confirmationFor(survivorId, option);
    if (asked) ui.panels.showCardNext(confirmCard(asked.question, asked.detail, asked.confirmLabel, () => choose(option.id)));
    else choose(option.id);
  };

  const draw = (view: DialogueView): void => {
    fillWith(body,
      element('div', { class: 'dialogue__speech scroll' }, paragraphs(view.text, 'prose prose--spoken')),
      element('div', { class: 'dialogue__options scroll' }, ...view.options.map((option) => {
        const node = element('button', { class: 'dialogue__option', attributes: { type: 'button' }, onClick: () => press(option) },
          element('span', { text: option.label }),
          option.disabledReason && element('span', { class: 'dialogue__reason', text: option.disabledReason }));
        node.disabled = option.disabledReason !== undefined;
        return node;
      })));
  };

  const opening = ui.story.getDialogue(survivorId);
  draw(opening);
  const survivor = findSurvivor(ui.game.state, survivorId);
  return {
    id: 'dialogue', title: opening.speakerName, className: 'sheet--dialogue',
    toolbar: element('span', { class: 'sheet__subtitle', text: speakerProfession(survivor) }), body,
  };
}
