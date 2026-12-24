/**
 * Hides what the player searches for beyond the chapters themselves: household safes and
 * the notes that open them, letters, fuses and fuel, radio parts, journal pages, and padlocks.
 */
import type { Rng } from '../core/rng';
import type { ItemId, LootTableId } from '../content/ids';
import { liesInItsSite } from '../world/siteBounds';
import { Building, BuildingKind, ContainerKind, ContainerSpot, NoteSpot, Site, SiteKind } from '../world/types';
import { arrangeChapters, guarantee, lockWithCode, noteInOpenBuilding } from './chapters';
import { IslandDraft } from './draft';
import { Room } from './interiors';
import { placeOutdoorNote } from './outdoorSpots';

export const JOURNAL_PAGE_COUNT = 3;
const FUSE_COUNT = 4;
const FUEL_CAN_COUNT = 4;

interface RadioSupply {
  item: ItemId;
  atRadioTower: number;
  inShop: number;
  /** One each at this many other sites. */
  elsewhere: number;
}

/**
 * Parts for a radio set that are certain to be found, over and above ordinary loot. A set
 * takes six of each, and without one there is no calling the ferry back.
 */
export const RADIO_SUPPLIES: readonly RadioSupply[] = [
  { item: 'electronics', atRadioTower: 3, inShop: 2, elsewhere: 4 },
  { item: 'wire', atRadioTower: 3, inShop: 2, elsewhere: 4 },
];

const MINIMUM_SAFES = 2;
const MAXIMUM_SAFES = 3;
const BUILDINGS_WITH_SAFES: readonly BuildingKind[] = ['tavern', 'shop', 'radio_station', 'ferry_office', 'house', 'family_home'];

const LOCKABLE_KINDS: ReadonlySet<ContainerKind> = new Set(['chest', 'locker', 'desk', 'car_trunk', 'toolbox_bench', 'cupboard', 'crate']);
/** Chance of a padlock on the poorest containers, and how much richness adds. */
const BASE_LOCK_CHANCE = 0.06;
const LOCK_CHANCE_FROM_RICHNESS = 0.45;

const MINIMUM_NOTES = 32;

type NoteTheme = NoteSpot['theme'];

const NOTE_THEMES: Record<SiteKind, readonly NoteTheme[]> = {
  ferry_dock: ['official', 'warning'],
  village: ['villager', 'villager', 'uncle'],
  family_home: ['uncle', 'uncle', 'uncle'],
  church: ['cult'],
  cemetery: ['warning'],
  lighthouse: ['official', 'villager'],
  ritual_site: ['cult'],
  standing_stones: ['uncle'],
  radio_tower: ['official', 'official'],
  farm: ['villager'],
  cabin: ['villager'],
  shipwreck: [],
  quarry: ['warning'],
  fishing_camp: ['villager'],
  campsite: ['uncle'],
  marsh_shrine: ['cult'],
};

/** Arranges the chapters, then safes, notes, spare parts and padlocks. Returns false if a chapter found no room. */
export function hideSecrets(draft: IslandDraft, rng: Rng): boolean {
  if (!arrangeChapters(draft, rng.fork('chapters'))) return false;
  placeSafes(draft, rng.fork('safes'));
  placeNotes(draft, rng.fork('notes'));
  placeSpareParts(draft, rng.fork('spare parts'));
  lockContainers(draft, rng.fork('locks'));
  return true;
}

// ---------------------------------------------------------------------------
// Safes and notes
// ---------------------------------------------------------------------------

function placeSafes(draft: IslandDraft, rng: Rng): void {
  const wantedCount = rng.int(MINIMUM_SAFES, MAXIMUM_SAFES);
  const candidates = draft.buildings.filter((building) => BUILDINGS_WITH_SAFES.includes(building.kind));
  const usedSites = new Set<number>();
  let safeCount = 0;
  // Spread safes over different sites first, then allow repeats if too few took one.
  for (const allowSameSite of [false, true]) {
    for (const building of rng.shuffled(candidates)) {
      if (safeCount >= wantedCount) return;
      if (!allowSameSite && usedSites.has(building.siteId)) continue;
      const alreadyHasSafe = draft.containers().some((spot) => spot.kind === 'safe' && spot.buildingId === building.id);
      if (alreadyHasSafe || !placeSafeWithClue(draft, rng, building)) continue;
      usedSites.add(building.siteId);
      safeCount++;
    }
  }
}

function placeSafeWithClue(draft: IslandDraft, rng: Rng, building: Building): boolean {
  const safe = new Room(draft, building, rng).addContainer('safe', 'safe_valuables');
  if (!safe) return false;
  const site = draft.sites[building.siteId]!;
  const theme: NoteTheme = site.kind === 'family_home' ? 'uncle' 
    : building.kind === 'radio_station' || building.kind === 'ferry_office' ? 'official' : 'villager';
  const clue = placeClue(draft, rng, building, site, theme);
  if (!clue) return false;
  lockWithCode(safe, [clue], rng);
  return true;
}

/** Puts a safe's clue in another open building of the site, else outdoors nearby. */
function placeClue(draft: IslandDraft, rng: Rng, safeBuilding: Building, site: Site, theme: NoteTheme): NoteSpot | null {
  const outskirts = 6;
  return noteInOpenBuilding(draft, rng, site, theme, safeBuilding)
    ?? placeOutdoorNote(draft, rng, site, theme, site.centre, site.radius + outskirts);
}

function placeNotes(draft: IslandDraft, rng: Rng): void {
  for (const site of draft.sites) {
    for (const theme of NOTE_THEMES[site.kind]) placeNoteInSite(draft, rng, site, theme);
  }
  while (draft.notes().length < MINIMUM_NOTES) {
    const site = rng.pick(draft.sites);
    placeNoteInSite(draft, rng, site, rng.pick([...NOTE_THEMES[site.kind], 'warning']));
  }
}

function placeNoteInSite(draft: IslandDraft, rng: Rng, site: Site, theme: NoteTheme): void {
  // Warnings are left where people pass; everything else was kept indoors.
  const buildings = theme === 'warning' ? [] : draft.buildings.filter((building) => building.siteId === site.id);
  for (const building of rng.shuffled(buildings).sort((a, b) => notePreference(draft, a) - notePreference(draft, b))) {
    if (new Room(draft, building, rng).addNote(theme)) return;
  }
  placeOutdoorNote(draft, rng, site, theme, site.centre, site.radius);
}

/** Buildings anyone can enter come first, then those with fewest notes. */
function notePreference(draft: IslandDraft, building: Building): number {
  const lockedPenalty = building.keyItem === null ? 0 : 100;
  return lockedPenalty + draft.notes().filter((note) => note.buildingId === building.id).length;
}

// ---------------------------------------------------------------------------
// Guaranteed items
// ---------------------------------------------------------------------------

function placeSpareParts(draft: IslandDraft, rng: Rng): void {
  spreadItem(draft, rng, 'fuse', FUSE_COUNT, ['workshop', 'office', 'general_store', 'military']);
  spreadItem(draft, rng, 'fuel_can', FUEL_CAN_COUNT, ['vehicle', 'workshop', 'farm', 'fishing']);
  spreadItem(draft, rng, 'journal_page', JOURNAL_PAGE_COUNT, ['bedroom', 'church', 'office', 'corpse', 'family_home', 'tavern']);
  spreadItem(draft, rng, 'radio_part', 1, ['shipwreck', 'office', 'general_store', 'workshop'], ['radio_tower']);
  placeRadioSupplies(draft, rng.fork('radio supplies'));
}

/** Leaves enough parts for a radio set, most of them where anyone would think to look. */
function placeRadioSupplies(draft: IslandDraft, rng: Rng): void {
  const available = searchableContainers(draft);
  const inShop = available.filter((spot) => spot.buildingId !== null && draft.buildings[spot.buildingId]!.kind === 'shop');
  const atTower = available.filter((spot) => spot.siteId === draft.landmark('radio_tower').id);
  for (const supply of RADIO_SUPPLIES) {
    if (atTower.length > 0) guarantee(rng.pick(atTower), supply.item, supply.atRadioTower);
    if (inShop.length > 0) guarantee(rng.pick(inShop), supply.item, supply.inShop);
    spreadItem(draft, rng, supply.item, supply.elsewhere, ['workshop', 'vehicle', 'military', 'junk'], ['radio_tower', 'village']);
  }
}

/** Hides several of an item in fitting containers at different sites, where a mark on the map would lead to them. */
function spreadItem(
  draft: IslandDraft, rng: Rng, item: ItemId, count: number, lootTables: readonly LootTableId[], excludedSites: readonly SiteKind[] = [],
): void {
  const available = rng.shuffled(searchableContainers(draft)).filter((spot) => {
    const siteKind = draft.sites[spot.siteId]!.kind;
    return siteKind !== 'ritual_site' && !excludedSites.includes(siteKind);
  });
  const fitting = available.filter((spot) => lootTables.includes(spot.lootTable));
  const usedSites = new Set<number>();
  let placedCount = 0;
  for (const spot of [...fitting, ...available]) {
    if (placedCount >= count) return;
    if (usedSites.has(spot.siteId) || spot.guaranteed.some((entry) => entry.item === item)) continue;
    guarantee(spot, item);
    usedSites.add(spot.siteId);
    placedCount++;
  }
}

/** Containers a searcher can get into without a key, and would come upon at the site they belong to. */
function searchableContainers(draft: IslandDraft): ContainerSpot[] {
  return openContainers(draft).filter((spot) => !isBehindDoorKey(draft, spot) && liesInItsSite(draft.sites, spot));
}

/** Containers without a lock of their own. */
function openContainers(draft: IslandDraft): ContainerSpot[] {
  return draft.containers().filter((spot) => spot.lock === null);
}

/** True inside a building whose key must be found first. The player already carries the family home's. */
function isBehindDoorKey(draft: IslandDraft, spot: ContainerSpot): boolean {
  if (spot.buildingId === null) return false;
  const { keyItem } = draft.buildings[spot.buildingId]!;
  return keyItem !== null && keyItem !== 'family_home_key';
}

/** Padlocks some containers, richer ones more often. Those holding guaranteed items stay open. */
function lockContainers(draft: IslandDraft, rng: Rng): void {
  for (const spot of openContainers(draft)) {
    if (spot.guaranteed.length > 0 || !LOCKABLE_KINDS.has(spot.kind)) continue;
    if (rng.chance(BASE_LOCK_CHANCE + spot.richness * LOCK_CHANCE_FROM_RICHNESS)) spot.lock = { type: 'pickable' };
  }
}
