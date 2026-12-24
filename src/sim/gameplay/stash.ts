/** Moving items between the pack and the shared stash at the family home. */
import type { ItemId } from '../../content/ids';
import { stackSizeOf } from '../../content/items';
import type { SimContext } from '../context';
import { addItem, countItem, removeItem } from '../inventory';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { hasStructure, isPlayerHome } from './homeBase';
import { givePlayerItem, takePlayerItem } from './playerItems';
import { inventoryCapacity } from './talents';
import { STASH_BASE_SLOTS, STASH_STORAGE_BONUS_SLOTS } from './tuning';

/** Slots in the stash, counting any storage that has been built. */
export function stashCapacity(context: SimContext): number {
  return STASH_BASE_SLOTS + (hasStructure(context, 'storage') ? STASH_STORAGE_BONUS_SLOTS : 0);
}

/** Puts items away: all of a kind, or a given quantity. Partial moves succeed when space runs short. */
export function moveToStash(context: SimContext, item: ItemId, quantity = Infinity): ActionResult {
  const refusal = refuseUnlessAtStash(context);
  if (refusal) return refusal;
  const { player, base } = context.state;
  const wanted = Math.min(quantity, countItem(player.inventory, item));
  if (wanted <= 0) return refuse('You are not carrying that.');
  const moved = wanted - addItem(base.stash, item, wanted, stackSizeOf, stashCapacity(context));
  if (moved === 0) return refuse('There is no more room in the house.');
  takePlayerItem(context, item, moved);
  return SUCCESS;
}

/** Takes items out: all of a kind, or a given quantity. Partial moves succeed when the pack fills up. */
export function takeFromStash(context: SimContext, item: ItemId, quantity = Infinity): ActionResult {
  const refusal = refuseUnlessAtStash(context);
  if (refusal) return refusal;
  const { stash } = context.state.base;
  const wanted = Math.min(quantity, countItem(stash, item));
  if (wanted <= 0) return refuse('There is none of that here.');
  const moved = Math.min(wanted, roomInPack(context, item, wanted));
  if (moved === 0) return refuse('Your pack is full.');
  // Off the shelf before it is in the pack: whoever hears of it can then tell it from something newly found.
  removeItem(stash, item, moved);
  givePlayerItem(context, item, moved);
  return SUCCESS;
}

/** How many of `quantity` the pack could take. */
function roomInPack({ state }: SimContext, item: ItemId, quantity: number): number {
  const packed = state.player.inventory.map((stack) => ({ ...stack }));
  return quantity - addItem(packed, item, quantity, stackSizeOf, inventoryCapacity(state));
}

function refuseUnlessAtStash(context: SimContext): ActionResult | null {
  if (context.state.combat) return refuse('Not now.');
  return isPlayerHome(context) ? null : refuse('The stash is at the family home.');
}
