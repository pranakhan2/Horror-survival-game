/** The pack: what the player carries, what he can make of it, and, at home, the stash. */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import {
  availableRecipes, craft, dropItem, inventoryCapacity, isPlayerHome, moveToStash,
  stashCapacity, takeFromStash,
} from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import { element, fillWith } from '../dom';
import { carryLightAndTell, useAndTell, wieldAndTell } from '../itemActions';
import { itemIcon } from '../itemIcons';
import type { UiContext } from '../uiContext';
import { button, quantityStepper, sectionHeading, tabRow } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { stackInWords } from '../wording';
import { costList, factList, itemFacts, itemRow, itemSlot } from './itemSlots';

type PackTab = 'carried' | 'crafting' | 'stash';

/** `firstItem` is the one looked at to begin with. */
export function createPackSheet(ui: UiContext, firstItem?: ItemId): Sheet {
  const { context } = ui.game;
  const { player, base } = context.state;
  const isAtStash = isPlayerHome(context);
  const toolbar = element('div', { class: 'sheet__toolbar' });
  const body = element('div', { class: 'sheet__body' });
  let tab: PackTab = 'carried';
  let selected: ItemId | null = firstItem ?? player.inventory[0]?.item ?? null;
  let dropQuantity: number | null = null;

  const draw = (): void => {
    const tabs: { id: PackTab; label: string }[] = [{ id: 'carried', label: 'Carried' }, { id: 'crafting', label: 'Crafting' }];
    if (isAtStash) tabs.push({ id: 'stash', label: 'Stash' });
    fillWith(toolbar, tabRow(tabs, tab, (id) => { tab = id; draw(); }));
    fillWith(body, tab === 'carried' ? drawCarried() : tab === 'crafting' ? drawCrafting() : drawStash());
  };

  const drawCarried = (): HTMLElement => {
    if (selected && countItem(player.inventory, selected) === 0) selected = null;
    const slots = Array.from({ length: Math.max(inventoryCapacity(context.state), player.inventory.length) }, (_, index) => {
      const stack = player.inventory[index] ?? null;
      return itemSlot(stack, {
        isSelected: stack !== null && stack.item === selected,
        isEquipped: stack !== null && (stack.item === player.equippedWeapon || stack.item === player.equippedLight),
        onPress: () => { selected = stack!.item; dropQuantity = null; draw(); },
      });
    });
    return element('div', { class: 'split' },
      element('div', { class: 'slot-grid' }, ...slots),
      element('div', { class: 'split__detail' }, selected ? drawItem(selected) : element('p', { class: 'hint', text: 'Tap something to look at it.' })));
  };

  const drawItem = (item: ItemId): HTMLElement => {
    const { name, description } = ITEMS[item];
    return element('article', { class: 'item-detail' },
      element('header', { class: 'item-detail__header' }, itemIcon(item, 'icon item-detail__icon'),
        element('h3', { text: name }), element('span', { class: 'item-detail__count', text: `×${countItem(player.inventory, item)}` })),
      element('p', { class: 'prose prose--small', text: description }),
      factList(itemFacts(ui.game.state, item)),
      dropQuantity === null ? drawItemActions(item) : drawDropping(item));
  };

  const act = (succeeded: boolean): void => { if (succeeded) dropQuantity = null; draw(); };

  /** Quick use is the row of three at the bottom right of the screen. */
  const changeQuickUse = (item: ItemId): void => {
    const { name } = ITEMS[item];
    if (ui.quickUse.has(item)) {
      ui.quickUse.remove(item);
      ui.notify(`${name} no longer has a place in quick use`);
      return;
    }
    const displaced = ui.quickUse.add(item);
    ui.notify(displaced ? `${name} takes the place of ${ITEMS[displaced].name} in quick use` : `${name} will stay in quick use, at the bottom right`);
  };

  const drawItemActions = (item: ItemId): HTMLElement => {
    const { weapon, light, use, category } = ITEMS[item];
    const isWielded = player.equippedWeapon === item;
    const isLightHeld = player.equippedLight === item;
    const isKept = category === 'key' || category === 'story';
    return element('div', { class: 'actions' },
      use && button({ label: 'Use', kind: 'primary', onPress: () => act(useAndTell(ui, item)) }),
      use && button({ label: ui.quickUse.has(item) ? 'Stop keeping in quick use' : 'Keep in quick use', onPress: () => { changeQuickUse(item); draw(); } }),
      weapon && button({
        label: isWielded ? 'Put away' : 'Take in hand', kind: isWielded ? 'plain' : 'primary',
        onPress: () => act(wieldAndTell(ui, isWielded ? null : item)),
      }),
      light && button({
        label: isLightHeld ? 'Put away' : 'Carry this light', kind: isLightHeld ? 'plain' : 'primary',
        onPress: () => act(carryLightAndTell(ui, isLightHeld ? null : item)),
      }),
      isAtStash && button({ label: 'Stash', onPress: () => act(ui.attempt(moveToStash(context, item))) }),
      !isKept && button({ label: 'Drop', kind: 'quiet', onPress: () => { dropQuantity = 1; draw(); } }));
  };

  const drawDropping = (item: ItemId): HTMLElement => element('div', { class: 'item-detail__drop' },
    element('p', { class: 'hint', text: 'What is left behind is gone for good.' }),
    countItem(player.inventory, item) > 1 && quantityStepper(countItem(player.inventory, item), (quantity) => { dropQuantity = quantity; }),
    element('div', { class: 'actions' },
      button({ label: 'Drop', kind: 'danger', onPress: () => act(ui.attempt(dropItem(context, item, dropQuantity ?? 1))) }),
      button({ label: 'Keep', onPress: () => { dropQuantity = null; draw(); } })));

  const drawCrafting = (): HTMLElement => {
    const recipes = availableRecipes(context);
    const describe = ({ recipe, canCraft, missing }: (typeof recipes)[number]): HTMLElement => element('li', { class: `recipe${canCraft ? '' : ' is-unavailable'}` },
      itemIcon(recipe.output.item, 'icon recipe__icon'),
      element('div', { class: 'recipe__text' },
        element('h4', { text: recipe.name }),
        element('p', { class: 'recipe__output', text: `Makes ${stackInWords(recipe.output)}` }),
        costList(recipe.inputs, (item) => countItem(player.inventory, item)),
        // Shortages of materials already show in the cost; this names the tools and benches.
        ...missing.filter((line) => line.startsWith('Needs')).map((line) => element('p', { class: 'need', text: line }))),
      button({ label: 'Make', kind: canCraft ? 'primary' : 'plain', disabled: !canCraft, onPress: () => act(ui.attempt(craft(context, recipe.id))) }));
    const possible = recipes.filter((recipe) => recipe.canCraft);
    const others = recipes.filter((recipe) => !recipe.canCraft);
    return element('div', { class: 'scroll' },
      possible.length > 0 && sectionHeading('Within reach'),
      possible.length > 0 && element('ul', { class: 'recipes' }, ...possible.map(describe)),
      sectionHeading(possible.length > 0 ? 'Wanting something' : 'Nothing can be made yet'),
      element('ul', { class: 'recipes' }, ...others.map(describe)));
  };

  const drawStash = (): HTMLElement => element('div', { class: 'transfer' },
    element('section', { class: 'transfer__side' },
      sectionHeading('Your pack', element('span', { class: 'count', text: `${player.inventory.length} of ${inventoryCapacity(context.state)}` })),
      element('div', { class: 'scroll item-rows' }, ...player.inventory.map((stack) => itemRow(stack, () => act(ui.attempt(moveToStash(context, stack.item, stack.quantity))), 'Store')))),
    element('section', { class: 'transfer__side' },
      sectionHeading('The house', element('span', { class: 'count', text: `${base.stash.length} of ${stashCapacity(context)}` })),
      element('div', { class: 'scroll item-rows' }, base.stash.length === 0 && element('p', { class: 'hint', text: 'Nothing put by yet.' }),
        ...base.stash.map((stack) => itemRow(stack, () => act(ui.attempt(takeFromStash(context, stack.item, stack.quantity))), 'Take')))));

  draw();
  return { id: 'pack', title: 'Pack', className: 'sheet--wide', toolbar, body };
}
