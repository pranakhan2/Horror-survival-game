/**
 * What lies in the three "Quick use" places at the bottom right: whatever the player has
 * put there from the pack, and after that a sensible choice made for him.
 */
import type { ItemStack } from '../content/defs';
import type { ItemId } from '../content/ids';
import { ITEMS } from '../content/items';

export const QUICK_USE_PLACES = 3;
/** Each kind gets this many places before any are left over for the rest. */
const PLACES_BY_CATEGORY = [['healing', 2], ['calming', 1]] as const;
const STORAGE_KEY = 'horror-survival-game/quick-use';

/** What the player has chosen to keep to hand. A convenience of the interface, so it lives beside the save rather than in it. */
export class QuickUseChoices {
  private items: ItemId[];

  /** `gameKey` identifies the playthrough, so a new game starts with nothing chosen. */
  constructor(private readonly gameKey: string) {
    this.items = loadChoices(gameKey);
  }

  /** Oldest choice first. */
  get chosen(): readonly ItemId[] { return this.items; }

  has(item: ItemId): boolean { return this.items.includes(item); }

  /** Keeps an item to hand. When every place is taken the oldest choice makes way, and is returned. */
  add(item: ItemId): ItemId | null {
    if (this.has(item)) return null;
    const displaced = this.items.length >= QUICK_USE_PLACES ? this.items[0]! : null;
    this.keep([...this.items, item].slice(-QUICK_USE_PLACES));
    return displaced;
  }

  remove(item: ItemId): void { this.keep(this.items.filter((other) => other !== item)); }

  /** Forgets every choice, as when a new game reuses a seed. */
  static clear(): void {
    window.localStorage.removeItem(STORAGE_KEY);
  }

  private keep(items: ItemId[]): void {
    this.items = items;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ gameKey: this.gameKey, items }));
    } catch {
      // Without storage the choice still holds until the page is closed.
    }
  }
}

/**
 * The items to show, at most three. Chosen ones keep their places even when none are left;
 * the rest are filled with remedies first, then calming things, then food.
 */
export function quickUseItems(inventory: readonly ItemStack[], chosen: readonly ItemId[] = []): ItemId[] {
  const usable = [...new Set(inventory.map((stack) => stack.item))].filter((item) => ITEMS[item].use && !chosen.includes(item));
  const free = Math.max(0, QUICK_USE_PLACES - chosen.length);
  const picked = new Set<ItemId>();
  for (const [category, places] of PLACES_BY_CATEGORY) {
    usable.filter((item) => ITEMS[item].category === category).slice(0, places).forEach((item) => { if (picked.size < free) picked.add(item); });
  }
  for (const item of usable) if (picked.size < free) picked.add(item);
  return [...chosen, ...picked];
}

function loadChoices(gameKey: string): ItemId[] {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null') as { gameKey?: string; items?: string[] } | null;
    if (saved?.gameKey !== gameKey || !Array.isArray(saved.items)) return [];
    return saved.items.filter((item): item is ItemId => item in ITEMS && ITEMS[item as ItemId].use !== undefined).slice(0, QUICK_USE_PLACES);
  } catch {
    return [];
  }
}
