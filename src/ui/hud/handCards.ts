/** The cards behind the buttons at the bottom right: what a thing is, and what else could be in its place. */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { countItem } from '../../sim/inventory';
import { element } from '../dom';
import { carryLightAndTell, lightStatus, pointsInWords, wieldAndTell } from '../itemActions';
import { itemIcon } from '../itemIcons';
import { factList, itemFacts } from '../panels/itemSlots';
import { createPackSheet } from '../panels/packSheet';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { CardFactory } from '../widgets/panelHost';

/** What an item is and does, how many are left, and what tapping its button will do. Opened by holding a finger on the button. */
export function describeItemCard(ui: UiContext, item: ItemId, whatTapDoes: string): CardFactory {
  return (close) => {
    const { name, description, use } = ITEMS[item];
    const goToPack = (): void => { close(); ui.panels.openSheet(createPackSheet(ui, item)); };
    return {
      label: name, isDismissible: true, closesOnOutsideTap: true,
      content: element('div', { class: 'card__content' },
        element('header', { class: 'item-detail__header' }, itemIcon(item, 'icon item-detail__icon'), element('h2', { class: 'card__title', text: name }),
          element('span', { class: 'item-detail__count', text: `${countItem(ui.game.state.player.inventory, item)} left` })),
        element('p', { class: 'prose prose--small', text: description }),
        factList(itemFacts(ui.game.state, item)),
        element('p', { class: 'hint', text: whatTapDoes }),
        element('div', { class: 'card__footer' },
          ui.game.state.combat === null && button({ label: use ? 'Change what is here' : 'See it in the Pack', kind: 'quiet', onPress: goToPack }),
          button({ label: 'Close', onPress: close }))),
    };
  };
}

export function chooseWeaponCard(ui: UiContext): CardFactory {
  const { player } = ui.game.state;
  const weapons = [...new Set(player.inventory.map((stack) => stack.item))].filter((item) => ITEMS[item].weapon);
  return choiceCard('What will you hold?', [...weapons, null].map((item) => ({
    item, name: item ? ITEMS[item].name : 'Bare hands',
    note: item === player.equippedWeapon ? 'In hand' : item ? damageInWords(item) : '',
    isSelected: item === player.equippedWeapon, onChoose: () => { wieldAndTell(ui, item); },
  })));
}

export function chooseLightCard(ui: UiContext): CardFactory {
  const { player } = ui.game.state;
  const lights = [...new Set(player.inventory.map((stack) => stack.item))].filter((item) => ITEMS[item].light);
  return choiceCard(lights.length > 0 ? 'Which light will you carry?' : 'You have no light. Look for a flashlight, a lantern or a torch.', lights.map((item) => ({
    item, name: ITEMS[item].name, note: item === player.equippedLight ? lightStatus(player) : `Lights ${ITEMS[item].light!.radius} tiles`,
    isSelected: item === player.equippedLight, onChoose: () => { carryLightAndTell(ui, item); },
  })));
}

interface Choice { item: ItemId | null; name: string; note: string; isSelected: boolean; onChoose: () => void }

function choiceCard(title: string, choices: readonly Choice[]): CardFactory {
  return (close) => ({
    label: title, isDismissible: true, closesOnOutsideTap: true,
    content: element('div', { class: 'card__content' },
      element('h2', { class: 'card__title', text: title }),
      element('div', { class: 'scroll item-rows' }, ...choices.map(({ item, name, note, isSelected, onChoose }) => element('button', {
        class: `item-row${isSelected ? ' is-selected' : ''}`, attributes: { type: 'button' }, onClick: () => { close(); onChoose(); },
      }, item && itemIcon(item, 'icon item-row__icon'), element('span', { class: 'item-row__name', text: name }), element('span', { class: 'item-row__action', text: note })))),
      button({ label: 'Close', kind: 'quiet', onPress: close })),
  });
}

function damageInWords(item: ItemId): string {
  const { minDamage, maxDamage, actionCost } = ITEMS[item].weapon!;
  return `${minDamage} to ${maxDamage} damage, ${pointsInWords(actionCost)}`;
}
