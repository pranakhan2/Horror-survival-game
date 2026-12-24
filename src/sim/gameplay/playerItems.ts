/**
 * Moving items in and out of the player's pack, with the matching events, and
 * keeping what is equipped consistent with what is carried.
 */
import type { ItemId } from '../../content/ids';
import { ITEMS, stackSizeOf } from '../../content/items';
import type { SimContext } from '../context';
import { addItem, countItem, removeItem } from '../inventory';
import { storeFuel } from './scratchState';
import { inventoryCapacity } from './talents';

export function playerHas(context: SimContext, item: ItemId): boolean {
  return countItem(context.state.player.inventory, item) > 0;
}

/** Puts items in the pack and announces them. Returns how many did not fit. */
export function givePlayerItem(context: SimContext, item: ItemId, quantity: number): number {
  const leftOver = addItem(context.state.player.inventory, item, quantity, stackSizeOf, inventoryCapacity(context.state));
  if (leftOver < quantity) context.events.emit('itemAcquired', { item, quantity: quantity - leftOver });
  return leftOver;
}

/** Takes items out of the pack and announces the loss. Returns how many were removed. */
export function takePlayerItem(context: SimContext, item: ItemId, quantity: number): number {
  const removed = removeItem(context.state.player.inventory, item, quantity);
  if (removed > 0) context.events.emit('itemLost', { item, quantity: removed });
  unequipMissingItems(context);
  return removed;
}

/** Lets go of any equipped weapon or light that is no longer in the pack. */
export function unequipMissingItems(context: SimContext): void {
  const { player } = context.state;
  if (player.equippedWeapon && !playerHas(context, player.equippedWeapon)) {
    player.equippedWeapon = bestCarriedMeleeWeapon(context);
  }
  if (player.equippedLight && !playerHas(context, player.equippedLight)) {
    storeFuel(context.state, player.equippedLight, player.lightFuelMinutes);
    player.equippedLight = null;
    player.lightOn = false;
    player.lightFuelMinutes = 0;
  }
}

/** What the hand finds when the last thrown weapon is gone. */
function bestCarriedMeleeWeapon(context: SimContext): ItemId | null {
  let best: ItemId | null = null;
  let bestDamage = 0;
  for (const { item } of context.state.player.inventory) {
    const weapon = ITEMS[item].weapon;
    if (weapon?.style === 'melee' && weapon.maxDamage > bestDamage) {
      best = item;
      bestDamage = weapon.maxDamage;
    }
  }
  return best;
}
