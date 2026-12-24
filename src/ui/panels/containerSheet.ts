/** Searching something: what is inside it, beside what the player is carrying. */
import { inventoryCapacity } from '../../app/gameplayExtras';
import { putIntoContainer, takeAllFromContainer, takeFromContainer } from '../../sim/gameplay';
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import { button, sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { interactableName } from '../wording';
import { itemRow } from './itemSlots';

export function createContainerSheet(ui: UiContext, interactableId: number): Sheet {
  const { context } = ui.game;
  const { player } = context.state;
  const body = element('div', { class: 'sheet__body' });

  /** Emptying it closes the panel; there is nothing more to see. */
  const afterTaking = (): void => {
    const isEmpty = (context.state.interactables[interactableId]?.contents ?? []).length === 0;
    if (isEmpty && ui.panels.openSheetId === 'container') ui.panels.closeSheet();
    else draw();
  };

  const draw = (): void => {
    const contents = context.state.interactables[interactableId]?.contents ?? [];
    fillWith(body, element('div', { class: 'transfer' },
      element('section', { class: 'transfer__side' },
        sectionHeading('Inside'),
        element('div', { class: 'scroll item-rows' },
          contents.length === 0 && element('p', { class: 'hint', text: 'Nothing. Someone was here before you, or nobody ever was.' }),
          ...contents.map((stack, index) => itemRow(stack, () => { ui.attempt(takeFromContainer(context, interactableId, index)); afterTaking(); }, 'Take'))),
        contents.length > 0 && button({
          label: 'Take everything', kind: 'primary', class: 'button--wide',
          onPress: () => { ui.attempt(takeAllFromContainer(context, interactableId)); afterTaking(); },
        })),
      element('section', { class: 'transfer__side transfer__side--pack' },
        sectionHeading('Your pack', element('span', { class: 'count', text: `${player.inventory.length} of ${inventoryCapacity(context.state)}` })),
        element('div', { class: 'scroll item-rows' }, ...player.inventory.map((stack) =>
          itemRow(stack, () => { ui.attempt(putIntoContainer(context, interactableId, stack.item, stack.quantity)); draw(); }, 'Leave'))))));
  };

  draw();
  const interactable = ui.game.island.interactables[interactableId]!;
  return { id: 'container', title: interactableName(interactable), className: 'sheet--container', body };
}
