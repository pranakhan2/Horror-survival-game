/** The single place where the player's perks and background reach into the story's sums. */
import type { ItemStack } from '../../content/defs';
import { woodCostMultiplier } from '../gameplay/talents';
import type { GameState } from '../types';

export { restBonus } from '../gameplay/talents';

/** What something really costs this player: the same goods, with less wood for a practised hand. */
export function adjustedCost(state: GameState, cost: readonly ItemStack[]): ItemStack[] {
  return cost.map(({ item, quantity }) => ({
    item, quantity: item === 'scrap_wood' ? Math.ceil(quantity * woodCostMultiplier(state)) : quantity,
  }));
}
