/** Bottom right: the weapon in hand, the light, and a few things to swallow in a hurry. */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import { toggleLight, useItem } from '../../sim/gameplay';
import { countItem } from '../../sim/inventory';
import type { PlayerState } from '../../sim/types';
import { element, fillWith } from '../dom';
import { icon } from '../icons';
import { itemIcon } from '../itemIcons';
import type { UiContext } from '../uiContext';

const MOST_CONSUMABLES = 3;
/** Each kind gets this many places before any are left over for the rest. */
const PLACES_BY_CATEGORY = [['healing', 2], ['calming', 1]] as const;

export class QuickSlots {
  readonly element = element('div', { class: 'quick-slots' });
  private shown = '';

  constructor(private readonly ui: UiContext, private readonly onWeaponPressed: () => void) {}

  update(): void {
    const { player } = this.ui.game.state;
    const consumables = quickConsumables(player);
    const signature = [
      player.equippedWeapon, ammunitionLeft(player), player.equippedLight, player.lightOn, Math.ceil(lightShare(player) * 20),
      ...consumables.map((item) => `${item}${countItem(player.inventory, item)}`),
    ].join('|');
    if (signature === this.shown) return;
    this.shown = signature;
    fillWith(this.element, this.weaponSlot(player), this.lightSlot(player), ...consumables.map((item) => this.consumableSlot(item)));
  }

  private weaponSlot(player: PlayerState): HTMLElement {
    const { equippedWeapon: weapon } = player;
    const ammunition = ammunitionLeft(player);
    return quickSlot(weapon ? ITEMS[weapon].name : 'Bare hands', this.onWeaponPressed,
      weapon ? itemIcon(weapon) : icon('shove'), ammunition !== null && element('span', { class: 'slot__quantity', text: String(ammunition) }));
  }

  private lightSlot(player: PlayerState): HTMLElement | null {
    const { equippedLight: light } = player;
    if (!light) return null;
    const slot = quickSlot(player.lightOn ? 'Put out the light' : 'Light it', () => this.ui.attempt(toggleLight(this.ui.game.context)),
      itemIcon(light), ITEMS[light].light?.fuel && element('span', { class: 'quick-slot__fuel', variables: { '--fill': lightShare(player).toFixed(2) } }));
    slot.dataset.slot = 'light';
    slot.classList.toggle('is-lit', player.lightOn);
    return slot;
  }

  private consumableSlot(item: ItemId): HTMLElement {
    return quickSlot(`Use ${ITEMS[item].name}`, () => this.ui.attempt(useItem(this.ui.game.context, item)), itemIcon(item),
      element('span', { class: 'slot__quantity', text: String(countItem(this.ui.game.state.player.inventory, item)) }));
  }
}

function quickSlot(label: string, onPress: () => void, ...content: Parameters<typeof element>[2][]): HTMLElement {
  return element('button', { class: 'quick-slot', attributes: { type: 'button', 'aria-label': label, title: label }, onClick: onPress }, ...content);
}

/** Rounds left for the weapon in hand, or null when it takes none. */
function ammunitionLeft({ equippedWeapon, inventory }: PlayerState): number | null {
  const ammunition = equippedWeapon && ITEMS[equippedWeapon].weapon?.ammo;
  return ammunition ? countItem(inventory, ammunition) : null;
}

/** How much of the current battery or fill of oil is left, 0..1. */
function lightShare({ equippedLight, lightFuelMinutes }: PlayerState): number {
  const fuel = equippedLight && ITEMS[equippedLight].light?.fuel;
  return fuel ? Math.min(1, lightFuelMinutes / fuel.minutesPerUnit) : 1;
}

/** Up to three things worth having to hand, in the order they lie in the pack so they do not jump about. */
export function quickConsumables({ inventory }: Pick<PlayerState, 'inventory'>): ItemId[] {
  const usable = [...new Set(inventory.map((stack) => stack.item))].filter((item) => ITEMS[item].use);
  const chosen = new Set<ItemId>();
  for (const [category, places] of PLACES_BY_CATEGORY) {
    usable.filter((item) => ITEMS[item].category === category).slice(0, places).forEach((item) => chosen.add(item));
  }
  for (const item of usable) if (chosen.size < MOST_CONSUMABLES) chosen.add(item);
  return usable.filter((item) => chosen.has(item));
}
