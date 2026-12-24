/**
 * The shapes of content definitions. The data itself lives in the sibling files
 * (items.ts, recipes.ts, monsters.ts, structures.ts, lootTables.ts).
 */
import type { BackgroundId, ItemId, LootTableId, MonsterKind, PerkId, StructureKind } from './ids';

/** A quantity of one kind of item. Inventories are lists of these. */
export interface ItemStack {
  item: ItemId;
  quantity: number;
}

export type ItemCategory =
  | 'weapon' | 'ammo' | 'healing' | 'calming' | 'food' | 'light' | 'material' | 'tool' | 'key' | 'story';

export interface WeaponStats {
  style: 'melee' | 'firearm' | 'thrown';
  /** Damage is rolled uniformly between these, inclusive. */
  minDamage: number;
  maxDamage: number;
  /** Chance to hit an adjacent target, 0..1. Firearms lose accuracy with distance. */
  accuracy: number;
  /** Reach in tiles (1 for melee). */
  range: number;
  /** Action points spent per attack. */
  actionCost: number;
  /** Ammunition consumed per shot, if any. */
  ammo?: ItemId;
  /** Tiles within which monsters hear the attack and may join the fight. */
  noise: number;
  /** Thrown weapons are used up; molotovs also burn neighbouring tiles. */
  consumedOnUse?: boolean;
  /** Radius of splash damage in tiles (0 or undefined for a single target). */
  splashRadius?: number;
}

/** What happens when the player uses a consumable. */
export interface UseEffect {
  heal?: number;
  restoreSanity?: number;
  /** Action points spent when used in combat. */
  actionCost: number;
  /** Short line for the message log, e.g. "The whiskey burns, and steadies you." */
  message: string;
}

export interface LightStats {
  /** Tiles of darkness and fog pushed back around the carrier. */
  radius: number;
  /** Item burned to keep it lit, if any, and how many game minutes one unit lasts. */
  fuel?: { item: ItemId; minutesPerUnit: number };
}

export interface ItemDef {
  id: ItemId;
  name: string;
  /** One or two evocative sentences shown in the inventory. */
  description: string;
  category: ItemCategory;
  /** Most that fit in one inventory slot. */
  stackSize: number;
  /** Rough worth for trading with survivors. */
  value: number;
  weapon?: WeaponStats;
  use?: UseEffect;
  light?: LightStats;
}

export interface RecipeDef {
  id: string;
  name: string;
  output: ItemStack;
  inputs: ItemStack[];
  /** Tool that must be carried (not consumed). */
  tool?: ItemId;
  /** Base structure the player must be standing near. */
  station?: StructureKind;
}

export interface MonsterAttack {
  name: string;
  minDamage: number;
  maxDamage: number;
  /** Sanity lost by the victim on a hit. */
  sanityDamage: number;
  accuracy: number;
  range: number;
  actionCost: number;
}

export interface MonsterDef {
  kind: MonsterKind;
  name: string;
  /** Shown the first time the player sees one; written to unsettle. */
  description: string;
  maxHealth: number;
  /** Action points per combat turn; moving one tile costs 1. */
  actionPoints: number;
  /** Tiles per second while roaming outside combat. */
  roamSpeed: number;
  /** Tiles at which it notices the player in clear conditions. */
  sightRange: number;
  attacks: MonsterAttack[];
  /** Sanity the player loses per game minute while within 6 tiles and aware of it. */
  dreadPerMinute: number;
  /** True for monsters that stay still until the player comes close. */
  ambusher: boolean;
  /** Possible drops when killed. */
  loot: { item: ItemId; chance: number; quantity: number }[];
}

export interface StructureDef {
  kind: StructureKind;
  name: string;
  description: string;
  cost: ItemStack[];
  /** Structures that must already stand at the base. */
  requires: StructureKind[];
  /** Added to the base's defence rating. */
  defence: number;
  /** One line describing the benefit, for the build menu. */
  benefit: string;
}

export interface LootEntry {
  item: ItemId;
  /** Relative likelihood within the table. */
  weight: number;
  minQuantity: number;
  maxQuantity: number;
  /** Only appears in containers at least this rich (0..1). */
  minRichness?: number;
}

export interface LootTableDef {
  id: LootTableId;
  /** How many entries to draw: rolled between these, scaled up with richness. */
  minRolls: number;
  maxRolls: number;
  /** Chance the container is simply empty. */
  emptyChance: number;
  entries: LootEntry[];
}

export interface BackgroundDef {
  id: BackgroundId;
  name: string;
  /** Two sentences of who he was, in the game's voice. */
  description: string;
  /** One line stating the practical edge, for the new-game screen. */
  benefit: string;
  startingItems: ItemStack[];
}

export interface PerkDef {
  id: PerkId;
  name: string;
  group: 'body' | 'mind' | 'hands';
  description: string;
  /** One line stating exactly what changes. */
  benefit: string;
}
