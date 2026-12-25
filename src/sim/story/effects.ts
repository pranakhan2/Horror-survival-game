/**
 * The small set of ways the story changes the world: goods, nerves, trust, places
 * learned of, and deaths. Going through these keeps the events honest.
 */
import type { ItemStack } from '../../content/defs';
import type { ItemId } from '../../content/ids';
import { ITEMS, stackSizeOf } from '../../content/items';
import type { SimContext } from '../context';
import { changeSanity as applySanityChange } from '../gameplay/playerCondition';
import { stashCapacity } from '../gameplay/stash';
import { inventoryCapacity } from '../gameplay/talents';
import { addItem, countItem, removeItem, removeItems } from '../inventory';
import { baseResidents } from '../queries';
import type { SurvivorState } from '../types';
import { FLAGS, flagFor, flagSet, flagText } from './flags';
import { noteCardShown } from './pending';

/** What every intent that can be refused answers. */
export type IntentResult = { ok: true } | { ok: false; reason: string };
export const OK: IntentResult = { ok: true };
export function refuse(reason: string): IntentResult {
  return { ok: false, reason };
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Lower-case item name with a count where it matters: "3 candles" is beyond us, "candle (3)" is honest. */
export function describeStack(stack: ItemStack): string {
  const name = ITEMS[stack.item].name.toLowerCase();
  return stack.quantity === 1 ? name : `${name} (${stack.quantity})`;
}

/**
 * Adds to the shared stash. Nothing brought to the house is ever lost: when the shelves are
 * full it is piled up beside them, where it is listed with the rest and can be taken as usual.
 */
export function addToStash(ctx: SimContext, stacks: readonly ItemStack[]): void {
  for (const { item, quantity } of stacks) addItem(ctx.state.base.stash, item, quantity, stackSizeOf);
}

/** Whether more has been brought to the house than its shelves were meant to hold. */
export function isStashOverflowing(ctx: SimContext): boolean {
  return ctx.state.base.stash.length > stashCapacity(ctx);
}

/** Gives the player things: into the pack, and to the house stash when the pack is full. */
export function giveItems(ctx: SimContext, stacks: readonly ItemStack[]): void {
  for (const { item, quantity } of stacks) {
    const leftOver = addItem(ctx.state.player.inventory, item, quantity, stackSizeOf, inventoryCapacity(ctx.state));
    if (leftOver > 0) {
      addToStash(ctx, [{ item, quantity: leftOver }]);
      ctx.events.emit('log', { text: `Your pack is full. ${ITEMS[item].name} has been sent up to the house.`, tone: 'neutral' });
    }
    if (quantity > leftOver) ctx.events.emit('itemAcquired', { item, quantity: quantity - leftOver });
  }
}

/** Takes things out of the player's pack, all or nothing. */
export function takeFromPack(ctx: SimContext, stacks: readonly ItemStack[]): boolean {
  if (!removeItems(ctx.state.player.inventory, stacks)) return false;
  for (const { item, quantity } of stacks) {
    if (ctx.state.player.equippedWeapon === item && countItem(ctx.state.player.inventory, item) === 0) ctx.state.player.equippedWeapon = null;
    if (ctx.state.player.equippedLight === item && countItem(ctx.state.player.inventory, item) === 0) {
      ctx.state.player.equippedLight = null;
      ctx.state.player.lightOn = false;
    }
    ctx.events.emit('itemLost', { item, quantity });
  }
  return true;
}

/** How many of an item the player has between pack and stash. */
export function countOwned(ctx: SimContext, item: ItemId): number {
  return countItem(ctx.state.player.inventory, item) + countItem(ctx.state.base.stash, item);
}

/** Takes building materials from the pack first, then the stash. Returns false, touching nothing, if short. */
export function takeFromPackAndStash(ctx: SimContext, stacks: readonly ItemStack[]): boolean {
  if (stacks.some(({ item, quantity }) => countOwned(ctx, item) < quantity)) return false;
  for (const { item, quantity } of stacks) {
    const fromPack = Math.min(quantity, countItem(ctx.state.player.inventory, item));
    if (fromPack > 0) takeFromPack(ctx, [{ item, quantity: fromPack }]);
    removeItem(ctx.state.base.stash, item, quantity - fromPack);
  }
  return true;
}

/**
 * Moves the player's sanity (gameplay scales it to the difficulty). Bad news from the
 * story never takes the last point; only the island does that.
 */
export function changeSanity(ctx: SimContext, amount: number): void {
  const { player } = ctx.state;
  const floor = Math.min(player.sanity, 1);
  applySanityChange(ctx, amount);
  player.sanity = Math.max(player.sanity, floor);
}

export function changeTrust(survivor: SurvivorState, amount: number): void {
  survivor.trust = clamp(survivor.trust + amount, 0, 100);
}

export function changeMorale(survivor: SurvivorState, amount: number): void {
  survivor.morale = clamp(survivor.morale + amount, 0, 100);
}

export function changeHouseholdMorale(ctx: SimContext, amount: number): void {
  for (const resident of baseResidents(ctx.state)) changeMorale(resident, amount);
}

/** Puts a place on the player's map by hearsay. Returns whether it was news. */
export function revealSite(ctx: SimContext, siteId: number): boolean {
  if (ctx.state.discoveredSites.includes(siteId)) return false;
  ctx.state.discoveredSites.push(siteId);
  ctx.events.emit('siteDiscovered', { siteId });
  return true;
}

/** Marks a survivor dead and announces it; reactions to deaths live in survivors.ts. */
export function killSurvivor(ctx: SimContext, survivor: SurvivorState): void {
  if (survivor.status === 'dead') return;
  survivor.status = 'dead';
  survivor.health = 0;
  survivor.path = [];
  if (ctx.state.player.followerId === survivor.id) ctx.state.player.followerId = null;
  ctx.events.emit('survivorDied', { survivorId: survivor.id });
}

/** Shows the player a card, unless a debug jump is rushing past it. */
export function announce(ctx: SimContext, id: string, title: string, text: string): void {
  if (flagSet(ctx.state, FLAGS.cardsHeld)) return;
  noteCardShown(ctx.state);
  ctx.events.emit('incident', { id, title, text });
}

// ---------------------------------------------------------------------------
// Things hidden in containers
// ---------------------------------------------------------------------------

/**
 * Hides items in a container. An unopened one is left alone until the player opens
 * it (its ordinary loot is rolled then), and the hidden things are added at that moment.
 */
export function stowInContainer(ctx: SimContext, interactableId: number, stacks: readonly ItemStack[]): void {
  const container = ctx.state.interactables[interactableId];
  if (container?.opened) {
    container.contents ??= [];
    for (const { item, quantity } of stacks) addItem(container.contents, item, quantity, stackSizeOf);
    return;
  }
  const flag = flagFor.stowed(interactableId);
  const already = flagText(ctx.state, flag);
  const added = stacks.map(({ item, quantity }) => `${item}:${quantity}`).join(',');
  ctx.state.flags[flag] = already ? `${already},${added}` : added;
}

/** Called when a container is opened: puts anything hidden there among its contents. */
export function revealStowedItems(ctx: SimContext, interactableId: number): void {
  const flag = flagFor.stowed(interactableId);
  const stowed = flagText(ctx.state, flag);
  if (!stowed) return;
  delete ctx.state.flags[flag];
  const container = (ctx.state.interactables[interactableId] ??= {});
  container.opened = true;
  stowInContainer(ctx, interactableId, stowed.split(',').map((part) => {
    const [item, quantity] = part.split(':');
    return { item: item as ItemId, quantity: Number(quantity) };
  }));
}
