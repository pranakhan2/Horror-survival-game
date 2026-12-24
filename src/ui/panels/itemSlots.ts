/** Item slots and item facts, shared by the pack, containers, stash and combat. */
import type { ItemStack } from '../../content/defs';
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { element } from '../dom';
import type { GameState } from '../../sim/types';
import { restoredBy } from '../itemActions';
import { itemIcon } from '../itemIcons';
import { percent } from '../wording';

export interface SlotOptions {
  isSelected?: boolean;
  /** In the hand, or lit at the belt. */
  isEquipped?: boolean;
  onPress?: () => void;
}

/** One square of the pack. Null draws an empty place. */
export function itemSlot(stack: ItemStack | null, options: SlotOptions = {}): HTMLElement {
  if (!stack) return element('div', { class: 'slot slot--empty' });
  const { name, category } = ITEMS[stack.item];
  return element('button', {
    class: `slot slot--${category}${options.isSelected ? ' is-selected' : ''}`,
    attributes: { type: 'button', 'aria-label': `${name}, ${stack.quantity}` },
    onClick: options.onPress,
  },
  itemIcon(stack.item, 'icon slot__icon'),
  element('span', { class: 'slot__name', text: name }),
  stack.quantity > 1 && element('span', { class: 'slot__quantity', text: `×${stack.quantity}` }),
  options.isEquipped && element('span', { class: 'slot__equipped', text: 'In use' }));
}

/** A full-width row: icon, name, quantity. Tapping it moves the stack. */
export function itemRow(stack: ItemStack, onPress: () => void, actionLabel: string): HTMLElement {
  return element('button', { class: 'item-row', attributes: { type: 'button', 'aria-label': `${actionLabel} ${ITEMS[stack.item].name}` }, onClick: onPress },
    itemIcon(stack.item, 'icon item-row__icon'),
    element('span', { class: 'item-row__name', text: ITEMS[stack.item].name }),
    stack.quantity > 1 && element('span', { class: 'item-row__quantity', text: `×${stack.quantity}` }),
    element('span', { class: 'item-row__action', text: actionLabel }));
}

/** What an item does, as label and value pairs. */
export function itemFacts(state: GameState, item: ItemId): { label: string; value: string }[] {
  const { weapon, use, light } = ITEMS[item];
  const facts: { label: string; value: string }[] = [];
  if (weapon) {
    facts.push({ label: 'Damage', value: `${weapon.minDamage} to ${weapon.maxDamage}` });
    facts.push({ label: 'Accuracy', value: percent(weapon.accuracy) });
    facts.push({ label: 'Reach', value: weapon.range === 1 ? 'Adjacent' : `${weapon.range} tiles` });
    facts.push({ label: 'Cost', value: `${weapon.actionCost} action points` });
    if (weapon.ammo) facts.push({ label: 'Takes', value: ITEMS[weapon.ammo].name });
    if (weapon.splashRadius) facts.push({ label: 'Spreads', value: 'To neighbouring tiles' });
  }
  if (light) {
    facts.push({ label: 'Light', value: `${light.radius} tiles` });
    if (light.fuel) facts.push({ label: 'Burns', value: `${ITEMS[light.fuel.item].name}, ${Math.round(light.fuel.minutesPerUnit / 60 * 10) / 10} hours each` });
  }
  const { heal, restoreSanity } = restoredBy(state, item);
  if (heal > 0) facts.push({ label: 'Health', value: `+${heal}` });
  if (restoreSanity > 0) facts.push({ label: 'Sanity', value: `+${restoreSanity}` });
  if (use) facts.push({ label: 'In a fight', value: `${use.actionCost} action points` });
  return facts;
}

export function factList(facts: readonly { label: string; value: string }[]): HTMLElement {
  return element('dl', { class: 'facts' }, ...facts.flatMap(({ label, value }) => [element('dt', { text: label }), element('dd', { text: value })]));
}

/** What something costs, each part marked by whether the player has enough. */
export function costList(cost: readonly ItemStack[], owned: (item: ItemId) => number): HTMLElement {
  return element('ul', { class: 'cost' }, ...cost.map(({ item, quantity }) => {
    const have = owned(item);
    return element('li', { class: have >= quantity ? 'cost__part' : 'cost__part is-short' },
      itemIcon(item), element('span', { text: `${ITEMS[item].name} ${Math.min(have, 99)} of ${quantity}` }));
  }));
}
