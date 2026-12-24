/** A long game's worth of searching: precious things stay precious, and the house can be built. */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import type { ItemId, LootTableId } from '../src/content/ids';
import { rollLoot } from '../src/content/lootTables';

/**
 * A stand-in for the containers of one full-sized island, 180 in all. Only tables
 * matter here, so that the test does not depend on how islands are laid out.
 */
const CONTAINERS: Partial<Record<LootTableId, number>> = {
  kitchen: 30, bedroom: 32, corpse: 14, cult_cache: 8, general_store: 10, military: 3, medical: 6, church: 9, safe_valuables: 6,
  workshop: 18, farm: 12, shipwreck: 6, junk: 14, vehicle: 12,
};
const RICHNESS = 0.5;
const ISLANDS = 20;

/** Average finds on an island. */
function averageFinds(): Map<ItemId, number> {
  const finds = new Map<ItemId, number>();
  const rng = new Rng('economy');
  for (let island = 0; island < ISLANDS; island++) {
    for (const [table, count] of Object.entries(CONTAINERS) as [LootTableId, number][]) {
      for (let container = 0; container < count; container++) {
        for (const { item, quantity } of rollLoot(table, RICHNESS, rng, 1)) finds.set(item, (finds.get(item) ?? 0) + quantity / ISLANDS);
      }
    }
  }
  return finds;
}

describe('loot over a whole game', () => {
  const finds = averageFinds();
  it.each<[ItemId, number, number]>([
    ['scrap_wood', 45, 130], ['nails', 80, 250], ['scrap_metal', 30, 90], ['cloth', 35, 90],
    ['revolver_rounds', 10, 45], ['rifle_rounds', 0.2, 12], ['medicine', 2, 9], ['first_aid_kit', 1, 8], ['batteries', 8, 30],
  ])('%s: between %d and %d', (item, fewest, most) => {
    expect(finds.get(item) ?? 0).toBeGreaterThanOrEqual(fewest);
    expect(finds.get(item) ?? 0).toBeLessThanOrEqual(most);
  });
});
