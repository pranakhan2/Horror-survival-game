/**
 * Operations on lists of item stacks. Used for the player's pack, the base stash
 * and container contents alike. `stackSizeOf` is passed in so this file does not
 * depend on the item definitions.
 */
import type { ItemStack } from '../content/defs';
import type { ItemId } from '../content/ids';

export function countItem(stacks: readonly ItemStack[], item: ItemId): number {
  return stacks.reduce((total, stack) => total + (stack.item === item ? stack.quantity : 0), 0);
}

export function hasItems(stacks: readonly ItemStack[], needed: readonly ItemStack[]): boolean {
  return needed.every((need) => countItem(stacks, need.item) >= need.quantity);
}

/**
 * Adds items, topping up existing stacks before opening new slots.
 * Returns how many did NOT fit (0 when everything was added).
 */
export function addItem(
  stacks: ItemStack[],
  item: ItemId,
  quantity: number,
  stackSizeOf: (item: ItemId) => number,
  maxSlots: number = Infinity,
): number {
  const stackSize = stackSizeOf(item);
  let remaining = quantity;
  for (const stack of stacks) {
    if (remaining === 0) break;
    if (stack.item !== item) continue;
    const added = Math.min(remaining, stackSize - stack.quantity);
    stack.quantity += added;
    remaining -= added;
  }
  while (remaining > 0 && stacks.length < maxSlots) {
    const added = Math.min(remaining, stackSize);
    stacks.push({ item, quantity: added });
    remaining -= added;
  }
  return remaining;
}

/** Removes up to `quantity` of an item, emptying smaller stacks first. Returns how many were removed. */
export function removeItem(stacks: ItemStack[], item: ItemId, quantity: number): number {
  let remaining = quantity;
  const matching = stacks.filter((stack) => stack.item === item).sort((a, b) => a.quantity - b.quantity);
  for (const stack of matching) {
    if (remaining === 0) break;
    const taken = Math.min(remaining, stack.quantity);
    stack.quantity -= taken;
    remaining -= taken;
    if (stack.quantity === 0) stacks.splice(stacks.indexOf(stack), 1);
  }
  return quantity - remaining;
}

/** Removes every listed stack, or nothing at all when something is missing. Returns whether it succeeded. */
export function removeItems(stacks: ItemStack[], needed: readonly ItemStack[]): boolean {
  if (!hasItems(stacks, needed)) return false;
  for (const need of needed) removeItem(stacks, need.item, need.quantity);
  return true;
}
