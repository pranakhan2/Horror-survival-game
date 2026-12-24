/** Talking to someone. What is said, and what may be said back, comes entirely from the story. */
import type { DialogueView } from '../../sim/types';
import { findSurvivor } from '../../sim/queries';
import { element, fillWith, paragraphs } from '../dom';
import type { UiContext } from '../uiContext';
import type { Sheet } from '../widgets/panelHost';
import { speakerProfession } from '../wording';

export function createDialogueSheet(ui: UiContext, survivorId: number): Sheet {
  const body = element('div', { class: 'sheet__body dialogue' });

  const choose = (optionId: string): void => {
    const next = ui.story.chooseDialogueOption(survivorId, optionId);
    if (next) draw(next);
    else if (ui.panels.openSheetId === 'dialogue') ui.panels.closeSheet();
  };

  const draw = (view: DialogueView): void => {
    fillWith(body,
      element('div', { class: 'dialogue__speech scroll' }, paragraphs(view.text, 'prose prose--spoken')),
      element('div', { class: 'dialogue__options scroll' }, ...view.options.map((option) => {
        const node = element('button', { class: 'dialogue__option', attributes: { type: 'button' }, onClick: () => choose(option.id) },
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
