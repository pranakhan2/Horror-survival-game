/**
 * Searching things: locks, first-time loot rolls, and moving items to and from
 * the pack.
 */
import { chebyshevDistance } from '../../core/grid';
import { Rng } from '../../core/rng';
import type { ItemStack } from '../../content/defs';
import { stackSizeOf } from '../../content/items';
import { rollLoot } from '../../content/lootTables';
import type { ContainerSpot } from '../../world/types';
import { containerBarredReason } from '../containerBarriers';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { addItem, countItem } from '../inventory';
import type { ItemId } from '../../content/ids';
import type { InteractableState } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { forceLock, pickLock } from './doors';
import { givePlayerItem, playerHas, roomInPack, takePlayerItem } from './playerItems';
import { hasPerk, lootMultiplier } from './talents';

const PACK_FULL = 'Your pack is full.';

/** The player reaches for a container: opens it, or deals with its lock first. */
export function useContainer(context: SimContext, container: ContainerSpot): void {
  const progress = progressOf(context, container.id);
  const barredReason = containerBarredReason(context, container.id);
  if (barredReason !== null) {
    context.events.emit('log', { text: barredReason, tone: 'neutral' });
    return;
  }
  if (container.lock && !progress.unlocked && !progress.opened) {
    if (container.lock.type === 'code') {
      context.events.emit('codeLockPrompt', { interactableId: container.id });
      return;
    }
    if (!tryContainerLock(context, container)) return;
    progress.unlocked = true;
  }
  openContainer(context, container);
}

/** Tries a code on a combination lock the player is standing beside. A right answer opens it. */
export function submitLockCode(context: SimContext, interactableId: number, digits: string): ActionResult {
  const container = containerWithId(context, interactableId);
  if (!container || container.lock?.type !== 'code') return refuse('There is no combination lock here.');
  if (!isWithinReach(context, container)) return refuse('You are not close enough.');
  const barredReason = containerBarredReason(context, container.id);
  if (barredReason !== null) return refuse(barredReason);
  if (digits !== container.lock.digits) return refuse('The dial turns, and nothing gives.');
  progressOf(context, container.id).unlocked = true;
  context.events.emit('log', { text: 'The last number falls into place.', tone: 'good' });
  openContainer(context, container);
  return SUCCESS;
}

/** Takes one stack, or as much of it as fits. */
export function takeFromContainer(context: SimContext, interactableId: number, stackIndex: number): ActionResult {
  const access = accessOpenContainer(context, interactableId);
  if (!access.ok) return access;
  const stack = access.contents[stackIndex];
  if (!stack) return refuse('It is no longer there.');
  return takeStack(context, interactableId, access.contents, stack) > 0 ? SUCCESS : refuse(PACK_FULL);
}

/** Takes everything that fits. Fails only when something had to be left behind. */
export function takeAllFromContainer(context: SimContext, interactableId: number): ActionResult {
  const access = accessOpenContainer(context, interactableId);
  if (!access.ok) return access;
  for (const stack of [...access.contents]) takeStack(context, interactableId, access.contents, stack);
  return access.contents.length === 0 ? SUCCESS : refuse('Your pack is full. You leave the rest.');
}

/** Leaves items from the pack in an open container. */
export function putIntoContainer(context: SimContext, interactableId: number, item: ItemId, quantity = Infinity): ActionResult {
  const access = accessOpenContainer(context, interactableId);
  if (!access.ok) return access;
  const moved = Math.min(quantity, countItem(context.state.player.inventory, item));
  if (moved <= 0) return refuse('You are not carrying that.');
  addItem(access.contents, item, moved, stackSizeOf);
  takePlayerItem(context, item, moved, interactableId);
  return SUCCESS;
}

/** The saved progress of an interactable, created on first need. */
function progressOf(context: SimContext, interactableId: number): InteractableState {
  return (context.state.interactables[interactableId] ??= {});
}

function openContainer(context: SimContext, container: ContainerSpot): void {
  const progress = progressOf(context, container.id);
  progress.contents ??= rollContents(context, container);
  progress.opened = true;
  context.events.emit('containerOpened', { interactableId: container.id });
}

/** Rolled from the game seed, the container, the difficulty and the player's eye for things, so the order of searching never changes what is found. */
function rollContents(context: SimContext, container: ContainerSpot): ItemStack[] {
  const rng = new Rng(context.state.seed).fork(`container:${container.id}`);
  const abundance = difficultyOf(context.state).lootAbundance * lootMultiplier(context.state);
  return [
    ...container.guaranteed.map((stack) => ({ ...stack })),
    ...rollLoot(container.lootTable, container.richness, rng, abundance),
  ];
}

/** Opens a key or pickable lock if the player has the means. */
function tryContainerLock(context: SimContext, container: ContainerSpot): boolean {
  const { lock } = container;
  if (lock?.type === 'key') {
    if (!playerHas(context, lock.item)) {
      context.events.emit('log', { text: 'It is locked, and wants its own key.', tone: 'neutral' });
      return false;
    }
    context.events.emit('log', { text: 'The key fits.', tone: 'good' });
    return true;
  }
  if (hasPerk(context.state, 'locksmith') || playerHas(context, 'lockpick_set')) {
    pickLock(context);
    return true;
  }
  if (playerHas(context, 'crowbar')) {
    forceLock(context);
    return true;
  }
  context.events.emit('log', { text: 'Locked. Picks would open it, or a crowbar and some noise.', tone: 'neutral' });
  return false;
}

function containerWithId(context: SimContext, interactableId: number): ContainerSpot | null {
  const interactable = context.island.interactables[interactableId];
  return interactable?.type === 'container' ? interactable : null;
}

function isWithinReach(context: SimContext, container: ContainerSpot): boolean {
  return chebyshevDistance(context.state.player.tile, container.tile) <= 1;
}

function accessOpenContainer(
  context: SimContext, interactableId: number,
): { ok: true; contents: ItemStack[] } | { ok: false; reason: string } {
  const container = containerWithId(context, interactableId);
  const contents = context.state.interactables[interactableId]?.contents;
  if (!container || !contents) return refuse('It has not been opened.');
  if (context.state.combat) return refuse('Not now.');
  if (!isWithinReach(context, container)) return refuse('You are not close enough.');
  return { ok: true, contents };
}

/** Moves what fits of one stack into the pack. Returns how many were taken. */
function takeStack(context: SimContext, interactableId: number, contents: ItemStack[], stack: ItemStack): number {
  const taken = roomInPack(context, stack.item, stack.quantity);
  if (taken === 0) return 0;
  // Out of the container before it is announced, so that whoever hears of it sees the world as it now is.
  stack.quantity -= taken;
  if (stack.quantity === 0) contents.splice(contents.indexOf(stack), 1);
  givePlayerItem(context, stack.item, taken, interactableId);
  return taken;
}
