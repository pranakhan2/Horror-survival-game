/**
 * The canonical vocabulary of the game: every kind of item, monster, structure and
 * loot table that exists. World generation, simulation, story and UI all refer to
 * things by these ids, so adding a new thing starts here.
 *
 * The matching definitions (names, stats, recipes) live beside this file:
 *   items.ts, recipes.ts, lootTables.ts, monsters.ts, structures.ts
 */

export const ITEM_IDS = [
  // Melee weapons
  'tire_iron', 'kitchen_knife', 'hatchet', 'boat_hook', 'fire_axe', 'crowbar',
  // Firearms and their ammunition
  'revolver', 'hunting_rifle', 'shotgun', 'flare_gun',
  'revolver_rounds', 'rifle_rounds', 'shotgun_shells', 'flare',
  // Thrown and protective
  'molotov', 'salt_ward',
  // Healing
  'bandage', 'first_aid_kit', 'painkillers', 'herbal_poultice', 'medicine',
  // Calming (restore sanity)
  'whiskey', 'tea_tin', 'laudanum', 'family_photo',
  // Food
  'canned_food', 'preserves', 'fresh_fish',
  // Light sources and their fuel
  'flashlight', 'batteries', 'oil_lantern', 'lamp_oil', 'torch',
  // Crafting and building materials
  'scrap_wood', 'nails', 'scrap_metal', 'cloth', 'rope', 'duct_tape', 'empty_bottle',
  'fuel_can', 'wire', 'electronics', 'herbs', 'salt', 'candle', 'matches',
  // Tools
  'toolbox', 'lockpick_set',
  // Keys
  'family_home_key', 'church_key', 'lighthouse_key', 'cellar_key',
  // Story and quest objects
  'fuse', 'radio_part', 'ritual_fragment', 'journal_page', 'keepsake', 'sealed_letter',
] as const;
export type ItemId = (typeof ITEM_IDS)[number];

/**
 * The island's creatures. Ids are internal; the names shown to the player and the
 * fiction behind each are in docs/LORE.md.
 *  fogwalker    – "the Changed": islanders whose sea-change the fog has forced. Common, slow.
 *  thrall       – an Acolyte of the Third Oath whose mind did not survive the rite.
 *  gaunt_hound  – a Ghoul from under the cemetery: fast, hunts in packs, weak alone.
 *  mire_lurker  – Shoggoth-spawn waiting half-submerged in marsh and shallows; ambushes.
 *  whisperer    – a Colour from outside: drifts, attacks the mind from range (sanity damage).
 *  tide_horror  – a full-grown Deep One on the coast. Avoid until well armed.
 *  unraveled    – the Hierophant, caught in the half-open gate. Guards the ritual site.
 */
export const MONSTER_KINDS = [
  'fogwalker', 'thrall', 'gaunt_hound', 'mire_lurker', 'whisperer', 'tide_horror', 'unraveled',
] as const;
export type MonsterKind = (typeof MONSTER_KINDS)[number];

/** Things the player can build on the plots around the family home. */
export const STRUCTURE_KINDS = [
  'barricades',     // defence against night attacks
  'campfire',       // cooking, warmth, a place to rest; the first thing built
  'workbench',      // unlocks advanced crafting recipes
  'storage',        // enlarges the shared stash
  'bunks',          // beds: more survivors can live here
  'garden',         // slow food and herb production
  'rain_collector', // water for the garden and infirmary
  'infirmary',      // heals residents and the player over time
  'watch_lamp',     // light: fewer night attacks, slower sanity loss at base
  'radio_set',      // story progress: contact with the mainland
  'ward_circle',    // salt-and-candle wards: repels the stranger monsters
] as const;
export type StructureKind = (typeof STRUCTURE_KINDS)[number];

/** Named recipes for what a searched container may hold. Rolled when first opened. */
export const LOOT_TABLE_IDS = [
  'kitchen', 'bedroom', 'workshop', 'medical', 'general_store', 'tavern', 'church',
  'fishing', 'farm', 'vehicle', 'corpse', 'cult_cache', 'military', 'shipwreck',
  'office', 'junk', 'family_home', 'safe_valuables',
] as const;
export type LootTableId = (typeof LOOT_TABLE_IDS)[number];

/**
 * Who the nephew was on the mainland. Chosen when starting a game; gives a small
 * lasting edge and a starting item. Definitions are in backgrounds.ts.
 */
export const BACKGROUND_IDS = [
  'merchant_seaman', // tough and used to the sea: more health, starts with a boat hook
  'librarian',       // worked the stacks at Miskatonic: steadier mind, learns more from what he reads
  'army_medic',      // Korea: healing goes further, starts with a first aid kit
  'mechanic',        // good with his hands: better crafting and repairs, starts with a toolbox
  'reporter',        // notices things: sees further, finds more in what he searches
  'drifter',         // light on his feet: harder to notice, starts with lockpicks
] as const;
export type BackgroundId = (typeof BACKGROUND_IDS)[number];

/**
 * Small permanent talents, one chosen at each new level. Definitions are in perks.ts.
 * Levels come mostly from discovery (places found, things read, people helped), not killing.
 */
export const PERK_IDS = [
  // Body
  'hardy',          // more maximum health
  'pack_mule',      // more inventory slots
  'field_medicine', // healing items restore more
  'fleet_footed',   // easier to flee; moving away from an enemy does not provoke a free attack
  'second_wind',    // once per fight, recover some health when badly hurt
  // Mind
  'steady_nerves',  // lose sanity more slowly
  'scholar',        // more experience from notes and lore; clearer hints
  'elder_lore',     // Elder Sign wards are stronger and you make two at a time
  'keen_eye',       // better finds when searching
  'light_sleeper',  // rest restores more and is never ambushed
  // Hands
  'brawler',        // harder melee blows
  'marksman',       // steadier aim with firearms; aimed shots cost less
  'quiet_step',     // monsters notice you from less far away
  'locksmith',      // open pickable locks without tools, quietly
  'carpenter',      // barricades and structures cost less wood and hold longer
  'tinkerer',       // crafted supplies sometimes yield one extra
] as const;
export type PerkId = (typeof PERK_IDS)[number];
