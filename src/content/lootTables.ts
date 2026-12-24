/**
 * What searched containers may hold, spread over the 150 to 210 of them that a
 * twenty-hour game offers. Ammunition and medicine are deliberately rare; timber,
 * nails and scrap are plentiful, because the house keeps asking for them; food and
 * cloth are common enough that searching always feels worthwhile. Keys and story
 * objects are never rolled here: world generation places those as guaranteed contents.
 */
import type { Rng } from '../core/rng';
import type { ItemStack, LootEntry, LootTableDef } from './defs';
import type { ItemId, LootTableId } from './ids';

/** The number of rolls is multiplied by 1 at richness 0, rising to this at richness 1. */
const FULL_RICHNESS_ROLL_MULTIPLIER = 1.8;
/** How much of a table's empty chance disappears at richness 1. */
const FULL_RICHNESS_EMPTY_REDUCTION = 0.7;

/** Shorthand for one table row. */
function entry(item: ItemId, weight: number, minQuantity = 1, maxQuantity = minQuantity, minRichness?: number): LootEntry {
  return { item, weight, minQuantity, maxQuantity, ...(minRichness === undefined ? {} : { minRichness }) };
}

function table(id: LootTableId, minRolls: number, maxRolls: number, emptyChance: number, entries: LootEntry[]): LootTableDef {
  return { id, minRolls, maxRolls, emptyChance, entries };
}

/** Every loot table, keyed by id. */
export const LOOT_TABLES: Record<LootTableId, LootTableDef> = {
  kitchen: table('kitchen', 1, 3, 0.12, [
    entry('canned_food', 10, 1, 2), entry('preserves', 6), entry('tea_tin', 4), entry('salt', 6, 1, 2),
    entry('matches', 5), entry('empty_bottle', 5, 1, 2), entry('candle', 4, 1, 2), entry('cloth', 4),
    entry('kitchen_knife', 3), entry('whiskey', 2), entry('herbs', 3, 1, 2),
  ]),
  bedroom: table('bedroom', 1, 2, 0.18, [
    entry('cloth', 10, 1, 3), entry('candle', 5), entry('matches', 4), entry('batteries', 3),
    entry('painkillers', 2.5), entry('whiskey', 3), entry('laudanum', 0.6, 1, 1, 0.4),
    entry('revolver_rounds', 1, 1, 2), entry('revolver', 0.25, 1, 1, 0.5),
  ]),
  workshop: table('workshop', 2, 3, 0.1, [
    entry('nails', 10, 5, 15), entry('scrap_metal', 9, 2, 4), entry('scrap_wood', 9, 2, 5), entry('wire', 6, 1, 2),
    entry('duct_tape', 5), entry('rope', 4), entry('lamp_oil', 4), entry('electronics', 3), entry('batteries', 3),
    entry('hatchet', 2), entry('crowbar', 2), entry('toolbox', 2), entry('fuel_can', 1), entry('fuse', 0.8),
    entry('fire_axe', 0.6, 1, 1, 0.5),
  ]),
  medical: table('medical', 1, 2, 0.15, [
    entry('bandage', 10, 1, 2), entry('painkillers', 7), entry('cloth', 6, 1, 2), entry('herbs', 4, 1, 2),
    entry('medicine', 1.4), entry('laudanum', 1.2), entry('first_aid_kit', 1, 1, 1, 0.3),
  ]),
  general_store: table('general_store', 2, 3, 0.1, [
    entry('canned_food', 9, 1, 3), entry('batteries', 6, 1, 2), entry('matches', 5, 1, 2), entry('nails', 5, 5, 15),
    entry('tea_tin', 4), entry('lamp_oil', 4), entry('salt', 4, 1, 3), entry('rope', 3), entry('duct_tape', 3),
    entry('bandage', 3), entry('painkillers', 3), entry('whiskey', 2), entry('oil_lantern', 1.5),
    entry('revolver_rounds', 1, 1, 3), entry('shotgun_shells', 1, 1, 3, 0.3),
  ]),
  tavern: table('tavern', 1, 3, 0.1, [
    entry('whiskey', 10, 1, 2), entry('empty_bottle', 9, 1, 3), entry('canned_food', 5), entry('matches', 5),
    entry('candle', 4, 1, 2), entry('cloth', 4), entry('kitchen_knife', 2), entry('shotgun_shells', 1, 1, 2, 0.3),
    entry('shotgun', 0.4, 1, 1, 0.6),
  ]),
  church: table('church', 1, 2, 0.15, [
    entry('candle', 10, 2, 4), entry('cloth', 6, 1, 2), entry('salt', 5, 1, 2), entry('matches', 5),
    entry('lamp_oil', 4), entry('salt_ward', 1.2), entry('laudanum', 1, 1, 1, 0.4), entry('whiskey', 2),
  ]),
  fishing: table('fishing', 1, 3, 0.12, [
    entry('fresh_fish', 9, 1, 2), entry('rope', 7), entry('salt', 7, 1, 3), entry('cloth', 4), entry('lamp_oil', 3),
    entry('scrap_metal', 4, 1, 2), entry('kitchen_knife', 3), entry('boat_hook', 2.5), entry('flare', 2),
    entry('flare_gun', 0.8, 1, 1, 0.3),
  ]),
  farm: table('farm', 1, 3, 0.12, [
    entry('herbs', 9, 1, 3), entry('scrap_wood', 8, 2, 5), entry('preserves', 5), entry('nails', 5, 5, 10),
    entry('rope', 4), entry('cloth', 4), entry('hatchet', 2.5), entry('lamp_oil', 3), entry('salt', 3, 1, 2),
    entry('shotgun_shells', 1.2, 1, 3), entry('shotgun', 0.5, 1, 1, 0.5),
  ]),
  vehicle: table('vehicle', 1, 2, 0.2, [
    entry('scrap_metal', 9, 1, 3), entry('duct_tape', 5), entry('batteries', 4), entry('cloth', 4), entry('rope', 3),
    entry('wire', 4), entry('tire_iron', 2), entry('flashlight', 1.5), entry('flare', 2.5), entry('bandage', 2),
    entry('toolbox', 1.5), entry('fuel_can', 1.2), entry('fuse', 0.5),
  ]),
  corpse: table('corpse', 1, 2, 0.2, [
    entry('cloth', 8), entry('matches', 6), entry('whiskey', 3), entry('candle', 3), entry('batteries', 3),
    entry('painkillers', 2), entry('bandage', 2), entry('kitchen_knife', 2), entry('revolver_rounds', 1, 1, 2),
    entry('revolver', 0.25, 1, 1, 0.5),
  ]),
  cult_cache: table('cult_cache', 2, 3, 0.05, [
    entry('candle', 9, 2, 4), entry('salt', 5, 1, 3), entry('laudanum', 2), entry('cloth', 5, 1, 2),
    entry('salt_ward', 1.5), entry('herbs', 4, 1, 3), entry('medicine', 0.5), entry('molotov', 1.5),
    entry('revolver_rounds', 1, 1, 3), entry('revolver', 0.3, 1, 1, 0.5),
  ]),
  military: table('military', 1, 3, 0.1, [
    entry('canned_food', 8, 1, 3), entry('bandage', 5), entry('batteries', 5, 1, 2), entry('electronics', 4),
    entry('rope', 4), entry('flare', 4, 1, 2), entry('revolver_rounds', 3, 1, 3), entry('rifle_rounds', 3, 1, 2),
    entry('first_aid_kit', 1.5), entry('flare_gun', 1.5), entry('hunting_rifle', 0.7, 1, 1, 0.4),
  ]),
  shipwreck: table('shipwreck', 1, 3, 0.12, [
    entry('rope', 8), entry('scrap_metal', 8, 2, 4), entry('scrap_wood', 8, 3, 6), entry('cloth', 6, 1, 3),
    entry('empty_bottle', 5, 1, 2), entry('whiskey', 4), entry('flare', 3, 1, 2), entry('flare_gun', 1.2),
    entry('canned_food', 4, 1, 2), entry('boat_hook', 2), entry('fire_axe', 0.8, 1, 1, 0.4),
  ]),
  office: table('office', 1, 2, 0.2, [
    entry('candle', 5), entry('batteries', 5), entry('matches', 5), entry('whiskey', 4), entry('wire', 4),
    entry('tea_tin', 4), entry('electronics', 3), entry('painkillers', 3), entry('duct_tape', 3), entry('flashlight', 1),
  ]),
  junk: table('junk', 1, 2, 0.22, [
    entry('scrap_wood', 12, 2, 4), entry('scrap_metal', 9, 1, 3), entry('empty_bottle', 7), entry('nails', 7, 3, 8),
    entry('cloth', 6), entry('rope', 2), entry('wire', 3), entry('duct_tape', 1.5),
  ]),
  family_home: table('family_home', 1, 3, 0.05, [
    entry('canned_food', 7, 1, 2), entry('tea_tin', 6), entry('candle', 6, 1, 2), entry('salt', 6, 1, 3),
    entry('cloth', 6, 1, 3), entry('matches', 5), entry('bandage', 4), entry('lamp_oil', 5), entry('whiskey', 4),
    entry('oil_lantern', 2), entry('salt_ward', 2),
  ]),
  safe_valuables: table('safe_valuables', 2, 3, 0, [
    entry('revolver_rounds', 6, 2, 4), entry('laudanum', 3), entry('medicine', 3), entry('first_aid_kit', 3),
    entry('revolver', 3), entry('rifle_rounds', 3, 1, 3), entry('whiskey', 3), entry('salt_ward', 3, 1, 2),
  ]),
};

/**
 * Rolls the contents of a container. Each entry is drawn at most once, so a
 * cupboard never holds three revolvers. `abundance` multiplies how many are drawn.
 * The same `rng` state and arguments give the same loot.
 */
export function rollLoot(tableId: LootTableId, richness: number, rng: Rng, abundance = 1): ItemStack[] {
  const definition = LOOT_TABLES[tableId];
  if (rng.chance(definition.emptyChance * (1 - richness * FULL_RICHNESS_EMPTY_REDUCTION))) return [];

  const multiplier = (1 + richness * (FULL_RICHNESS_ROLL_MULTIPLIER - 1)) * abundance;
  // Fractions of a roll become a chance of one more, so small tables feel the multiplier too.
  const rolls = Math.floor(rng.int(definition.minRolls, definition.maxRolls) * multiplier + rng.next());
  let available = definition.entries.filter((candidate) => richness >= (candidate.minRichness ?? 0));
  const found: ItemStack[] = [];
  for (let roll = 0; roll < rolls && available.length > 0; roll++) {
    const drawn = rng.pickWeighted(available, (candidate) => candidate.weight);
    found.push({ item: drawn.item, quantity: rng.int(drawn.minQuantity, drawn.maxQuantity) });
    available = available.filter((candidate) => candidate !== drawn);
  }
  return found;
}
