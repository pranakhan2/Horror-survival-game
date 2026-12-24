/**
 * Bottom right: "In hand" (the weapon and the light) and "Quick use" (three things to
 * swallow in a hurry). Every button says what it is in words. A tap does the obvious
 * thing; holding a finger on it tells about it. In a fight only "Quick use" stays, and
 * shows what each thing costs.
 */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { isPlayerTurn } from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import type { PlayerState } from '../../sim/types';
import { type Child, element, fillWith } from '../dom';
import { icon } from '../icons';
import { effectInWords, lightStatus, pointsInWords, switchLightAndTell, useAndTell } from '../itemActions';
import { itemIcon } from '../itemIcons';
import { QUICK_USE_PLACES, quickUseItems } from '../quickUse';
import type { UiContext } from '../uiContext';
import { onLongPress } from '../widgets/longPress';
import { chooseLightCard, chooseWeaponCard, describeItemCard } from './handCards';

interface SlotOptions {
  /** Lets the tutorial point at it. */
  id: string;
  /** Null leaves the picture out. */
  picture: Element | null;
  name: string;
  /** What state it is in, what it does or what it costs. */
  note: string;
  class?: string;
  isDisabled?: boolean;
  onPress: () => void;
  onHold?: () => void;
}

export class QuickSlots {
  private readonly inHand = element('div', { class: 'slot-group__slots' });
  private readonly quickUse = element('div', { class: 'slot-group__slots' });
  readonly element = element('div', { class: 'quick-slots' },
    slotGroup('In hand', 'slot-group--hand', this.inHand), slotGroup('Quick use', 'slot-group--use', this.quickUse));
  private shown = '';

  constructor(private readonly ui: UiContext) {}

  update(): void {
    const { state, context } = this.ui.game;
    const { player } = state;
    const items = quickUseItems(player.inventory, this.ui.quickUse.chosen);
    const isFighting = state.combat !== null;
    const isUsable = !isFighting || isPlayerTurn(context);
    const signature = [
      player.equippedWeapon, ammunitionInWords(player), player.equippedLight, lightStatus(player), isFighting, isUsable,
      ...items.map((item) => `${item}${countItem(player.inventory, item)}`),
    ].join('|');
    if (signature === this.shown) return;
    this.shown = signature;
    fillWith(this.inHand, this.weaponSlot(player), this.lightSlot(player));
    fillWith(this.quickUse, ...Array.from({ length: QUICK_USE_PLACES }, (_, place) => {
      const item = items[place];
      return item ? this.itemSlot(item, isFighting, isUsable) : this.emptySlot(isFighting);
    }));
  }

  private weaponSlot(player: PlayerState): HTMLElement {
    const { equippedWeapon: weapon } = player;
    const { panels } = this.ui;
    return slot({
      id: 'weapon', picture: weapon ? itemIcon(weapon) : icon('hand'), name: weapon ? ITEMS[weapon].name : 'Bare hands',
      note: ammunitionInWords(player) ?? 'Weapon', onPress: () => panels.showCardNext(chooseWeaponCard(this.ui)),
      onHold: weapon ? () => panels.showCardNext(describeItemCard(this.ui, weapon, 'Tap the button to hold something else.')) : undefined,
    });
  }

  private lightSlot(player: PlayerState): HTMLElement {
    const { equippedLight: light, lightOn } = player;
    const { panels } = this.ui;
    if (!light) return slot({ id: 'light', picture: icon('lantern'), name: 'No light', note: 'Tap to choose', onPress: () => panels.showCardNext(chooseLightCard(this.ui)) });
    return slot({
      id: 'light', picture: itemIcon(light), name: ITEMS[light].name, note: lightStatus(player), class: lightOn ? 'is-lit' : '',
      onPress: () => switchLightAndTell(this.ui),
      onHold: () => panels.showCardNext(describeItemCard(this.ui, light, 'Tap the button to turn it on or off. Light steadies you in the dark, but makes you easier to see.')),
    });
  }

  private itemSlot(item: ItemId, isFighting: boolean, isUsable: boolean): HTMLElement {
    const left = countItem(this.ui.game.state.player.inventory, item);
    const { actionCost } = ITEMS[item].use!;
    return slot({
      id: item, picture: itemIcon(item), name: `${ITEMS[item].name} ×${left}`, class: left === 0 ? 'is-spent' : '', isDisabled: !isUsable,
      note: left === 0 ? 'None left' : isFighting ? pointsInWords(actionCost) : effectInWords(this.ui.game.state, item),
      onPress: () => (left > 0 ? useAndTell(this.ui, item) : this.ui.notify(`You have no more: ${ITEMS[item].name}. Choose something else in the Pack.`)),
      onHold: () => this.ui.panels.showCardNext(describeItemCard(this.ui, item, `Tap the button to use one. In a fight it costs ${pointsInWords(actionCost)}.`)),
    });
  }

  private emptySlot(isFighting: boolean): HTMLElement {
    return slot({
      id: 'empty', picture: null, name: 'Empty', note: 'Remedies and food go here', class: 'is-empty', isDisabled: isFighting,
      onPress: () => this.ui.notify('Remedies and food you find appear here. To choose which, look at one in the Pack and tap "Keep in quick use".'),
    });
  }
}

function slotGroup(heading: string, className: string, slots: HTMLElement): HTMLElement {
  return element('section', { class: `slot-group ${className}`, attributes: { 'aria-label': heading } }, element('h3', { class: 'slot-group__heading', text: heading }), slots);
}

function slot({ id, picture, name, note, class: extraClass = '', isDisabled = false, onPress, onHold }: SlotOptions): HTMLElement {
  const lines: Child[] = [picture, element('span', { class: 'quick-slot__name', text: name }), note !== '' && element('span', { class: 'quick-slot__note', text: note })];
  const node = element('button', { class: `quick-slot ${extraClass}`.trim(), attributes: { type: 'button', 'data-slot': id } }, ...lines);
  node.disabled = isDisabled;
  if (onHold) onLongPress(node, onHold);
  node.addEventListener('click', onPress);
  return node;
}

/** "5 rounds" for a gun in hand, or null for a weapon that takes none. */
function ammunitionInWords({ equippedWeapon, inventory }: PlayerState): string | null {
  const ammunition = equippedWeapon && ITEMS[equippedWeapon].weapon?.ammo;
  if (!ammunition) return null;
  const left = countItem(inventory, ammunition);
  return left === 0 ? 'No rounds' : `${left} ${left === 1 ? 'round' : 'rounds'}`;
}
