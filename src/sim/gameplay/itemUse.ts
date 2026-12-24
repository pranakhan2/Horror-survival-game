/**
 * Using, wielding and dropping what is in the pack. During a fight these cost
 * action points and are only possible on the player's turn.
 */
import type { ItemId } from '../../content/ids';
import { ITEMS } from '../../content/items';
import type { UseEffect } from '../../content/defs';
import type { SimContext } from '../context';
import { removeItem } from '../inventory';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { refuseUnlessAffordable, spendPlayerActionPoints } from './combat/combatFlow';
import { stopBleeding } from './combat/conditions';
import { changeSanity, healPlayer } from './playerCondition';
import { playerHas, takePlayerItem, unequipMissingItems } from './playerItems';
import { lastUsedMinute, rememberUse } from './scratchState';
import { itemHealingMultiplier } from './talents';
import { EQUIP_ACTION_COST, REUSABLE_ITEM_COOLDOWN_MINUTES } from './tuning';

/** Eats, drinks, applies or looks at an item. */
export function useItem(context: SimContext, item: ItemId): ActionResult {
  const effect = ITEMS[item].use;
  if (!playerHas(context, item)) return refuse('You are not carrying that.');
  if (!effect) return refuse('You turn it over in your hands.');
  if (!wouldHelp(context, effect)) return refuse('You do not need that now.');
  if (isStillSpent(context, item)) return refuse('You have looked too recently for it to help.');
  const refusal = refuseUnlessAffordable(context, effect.actionCost);
  if (refusal) return refusal;

  if (REUSABLE_ITEM_COOLDOWN_MINUTES[item] === undefined) {
    removeItem(context.state.player.inventory, item, 1);
    unequipMissingItems(context);
  } else {
    rememberUse(context.state, item);
  }
  healPlayer(context, (effect.heal ?? 0) * itemHealingMultiplier(context.state));
  if (effect.heal) stopBleeding(context);
  changeSanity(context, effect.restoreSanity ?? 0);
  context.events.emit('itemUsed', { item });
  context.events.emit('log', { text: effect.message, tone: 'good' });
  spendPlayerActionPoints(context, effect.actionCost);
  return SUCCESS;
}

/** Takes a weapon in hand, or empties the hands when given null. */
export function equipWeapon(context: SimContext, item: ItemId | null): ActionResult {
  const { player } = context.state;
  if (item !== null) {
    if (!ITEMS[item].weapon) return refuse('That is no weapon.');
    if (!playerHas(context, item)) return refuse('You are not carrying that.');
  }
  if (item === player.equippedWeapon) return SUCCESS;
  const refusal = refuseUnlessAffordable(context, EQUIP_ACTION_COST);
  if (refusal) return refusal;
  player.equippedWeapon = item;
  spendPlayerActionPoints(context, EQUIP_ACTION_COST);
  return SUCCESS;
}

/** Leaves items behind for good. Keys and story objects cannot be dropped. */
export function dropItem(context: SimContext, item: ItemId, quantity = 1): ActionResult {
  const { category } = ITEMS[item];
  if (category === 'key' || category === 'story') return refuse('You had better keep that.');
  if (context.state.combat) return refuse('Not now.');
  return takePlayerItem(context, item, quantity) > 0 ? SUCCESS : refuse('You are not carrying that.');
}

/** An item is only worth using when some part of its effect would be felt. */
function wouldHelp(context: SimContext, effect: UseEffect): boolean {
  const { health, maxHealth, sanity, maxSanity } = context.state.player;
  return (effect.heal !== undefined && health < maxHealth) || (effect.restoreSanity !== undefined && sanity < maxSanity);
}

function isStillSpent(context: SimContext, item: ItemId): boolean {
  const cooldown = REUSABLE_ITEM_COOLDOWN_MINUTES[item];
  const lastUsed = lastUsedMinute(context.state, item);
  return cooldown !== undefined && lastUsed !== null && context.state.clockMinutes - lastUsed < cooldown;
}
