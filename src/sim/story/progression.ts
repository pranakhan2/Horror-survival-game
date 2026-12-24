/**
 * The single place where the player's perks and background reach into the story's sums.
 *
 * PLUG IN HERE: gameplay is to export `restBonus(state)` and `woodCostMultiplier(state)`.
 * When it does, replace the bodies below with calls to them; nothing else need change.
 */
import type { ItemStack } from '../../content/defs';
import type { GameState } from '../types';

/** Multiplier on what an hour's rest restores. */
export function restMultiplier(_state: GameState): number {
  return 1;
}

/** Multiplier on the wood a structure takes. */
function woodMultiplier(_state: GameState): number {
  return 1;
}

/** What something really costs this player: the same goods, with less wood for a practised hand. */
export function adjustedCost(state: GameState, cost: readonly ItemStack[]): ItemStack[] {
  return cost.map(({ item, quantity }) => ({
    item, quantity: item === 'scrap_wood' ? Math.max(1, Math.ceil(quantity * woodMultiplier(state))) : quantity,
  }));
}
