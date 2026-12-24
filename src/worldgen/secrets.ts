/**
 * Hides the things the story depends on: locks and safes, the notes that open them,
 * keys, ritual fragments and spare parts. Every placement avoids locking something
 * behind itself.
 */
import { distance } from '../core/grid';
import type { Rng } from '../core/rng';
import type { ItemId, LootTableId } from '../content/ids';
import { Building, BuildingKind, ContainerKind, ContainerSpot, NoteSpot, Site, SiteKind } from '../world/types';
import { findOutdoorSpot, keepSurroundingsClear } from './dressing';
import { IslandDraft } from './draft';
import { Room } from './interiors';

export const RITUAL_FRAGMENT_COUNT = 4;
export const JOURNAL_PAGE_COUNT = 3;
const FUSE_COUNT = 3;
const FUEL_CAN_COUNT = 3;

const SAFE_CODE_LENGTH = 4;
const MINIMUM_SAFES = 2;
const MAXIMUM_SAFES = 3;
const BUILDINGS_WITH_SAFES: readonly BuildingKind[] = ['tavern', 'shop', 'radio_station', 'ferry_office', 'house', 'family_home', 'church'];

const LOCKABLE_KINDS: ReadonlySet<ContainerKind> = new Set(['chest', 'locker', 'desk', 'car_trunk', 'toolbox_bench', 'cupboard', 'crate']);
/** Chance of a padlock on the poorest containers, and how much richness adds. */
const BASE_LOCK_CHANCE = 0.06;
const LOCK_CHANCE_FROM_RICHNESS = 0.45;

const MINIMUM_NOTES = 21;

/** Sites too safe or too central to hold a piece of the seal. */
const SITES_WITHOUT_FRAGMENTS: ReadonlySet<SiteKind> = new Set(['ritual_site', 'family_home', 'ferry_dock', 'village']);

type NoteTheme = NoteSpot['theme'];

const NOTE_THEMES: Record<SiteKind, readonly NoteTheme[]> = {
  ferry_dock: ['official', 'warning'],
  village: ['villager', 'villager', 'uncle'],
  family_home: ['uncle', 'uncle', 'uncle'],
  church: ['cult', 'cult'],
  cemetery: ['cult', 'warning'],
  lighthouse: ['official', 'warning'],
  ritual_site: ['cult', 'warning'],
  standing_stones: ['uncle'],
  radio_tower: ['official', 'official'],
  farm: ['villager'],
  cabin: ['villager'],
  shipwreck: ['warning'],
  quarry: ['warning'],
  fishing_camp: ['villager'],
  campsite: ['uncle'],
  marsh_shrine: ['cult'],
};

/** Places safes, notes, locks and every guaranteed item. */
export function hideSecrets(draft: IslandDraft, rng: Rng): void {
  placeSafes(draft, rng.fork('safes'));
  placeNotes(draft, rng.fork('notes'));
  placeGuaranteedItems(draft, rng.fork('guaranteed'));
  lockContainers(draft, rng.fork('locks'));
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
  const theme: NoteTheme = site.kind === 'family_home' ? 'uncle' : building.kind === 'church' ? 'cult'
    : building.kind === 'radio_station' || building.kind === 'ferry_office' ? 'official' : 'villager';
  const clue = placeClue(draft, rng, building, site, theme);
  clue.revealsCodeFor = safe.id;
  const digits = Array.from({ length: SAFE_CODE_LENGTH }, () => String(rng.int(0, 9))).join('');
  safe.lock = { type: 'code', digits, clueNoteId: clue.id };
  return true;
}

/** Puts a safe's clue in another open building of the site, else outdoors nearby, else beside the safe. */
function placeClue(draft: IslandDraft, rng: Rng, safeBuilding: Building, site: Site, theme: NoteTheme): NoteSpot {
  const openNeighbours = draft.buildings.filter((building) =>
    building.siteId === site.id && building !== safeBuilding && building.keyItem === null);
  for (const building of rng.shuffled(openNeighbours)) {
    const note = new Room(draft, building, rng).addNote(theme);
    if (note) return note;
  }
  return placeOutdoorNote(draft, rng, site, theme, site.radius + 4) ?? placeOutdoorNote(draft, rng, site, theme, draft.size)!;
}

function placeOutdoorNote(draft: IslandDraft, rng: Rng, site: Site, theme: NoteTheme, reach: number): NoteSpot | null {
  const tile = findOutdoorSpot(draft, rng, site.centre, reach);
  if (!tile) return null;
  const note = draft.addNote({
    theme, revealsCodeFor: null, tile, siteId: site.id, buildingId: null, rotation: rng.range(0, Math.PI * 2),
  });
  keepSurroundingsClear(draft, tile);
  return note;
}

function placeNotes(draft: IslandDraft, rng: Rng): void {
  for (const site of draft.sites) {
    for (const theme of NOTE_THEMES[site.kind]) placeNoteInSite(draft, rng, site, theme);
  }
  while (draft.notes().length < MINIMUM_NOTES) {
    const site = rng.pick(draft.sites);
    placeNoteInSite(draft, rng, site, rng.pick(NOTE_THEMES[site.kind]));
  }
}

function placeNoteInSite(draft: IslandDraft, rng: Rng, site: Site, theme: NoteTheme): void {
  // Warnings are left where people pass; everything else was kept indoors.
  const buildings = theme === 'warning' ? [] : draft.buildings.filter((building) => building.siteId === site.id);
  for (const building of rng.shuffled(buildings).sort((a, b) => notesIn(draft, a) - notesIn(draft, b))) {
    if (new Room(draft, building, rng).addNote(theme)) return;
  }
  placeOutdoorNote(draft, rng, site, theme, site.radius);
}

function notesIn(draft: IslandDraft, building: Building): number {
  return draft.notes().filter((note) => note.buildingId === building.id).length;
}

// ---------------------------------------------------------------------------
// Guaranteed items
// ---------------------------------------------------------------------------

function placeGuaranteedItems(draft: IslandDraft, rng: Rng): void {
  placeRitualFragments(draft, rng);
  placeKeys(draft, rng);
  spreadItem(draft, rng, 'fuse', FUSE_COUNT, ['workshop', 'office', 'general_store', 'military']);
  spreadItem(draft, rng, 'fuel_can', FUEL_CAN_COUNT, ['vehicle', 'workshop', 'farm', 'fishing']);
  spreadItem(draft, rng, 'journal_page', JOURNAL_PAGE_COUNT, ['bedroom', 'church', 'office', 'corpse', 'family_home', 'tavern']);
  spreadItem(draft, rng, 'radio_part', 1, ['shipwreck', 'office', 'general_store', 'workshop'], ['radio_tower']);
}

/** One piece in each of the four most dangerous suitable sites. */
function placeRitualFragments(draft: IslandDraft, rng: Rng): void {
  const sites = draft.sites
    .filter((site) => !SITES_WITHOUT_FRAGMENTS.has(site.kind) && containersIn(draft, site).length > 0)
    .sort((a, b) => b.danger - a.danger)
    .slice(0, RITUAL_FRAGMENT_COUNT);
  for (const site of sites) {
    const containers = containersIn(draft, site);
    const fitting = containers.filter((spot) => spot.lootTable === 'cult_cache');
    guarantee(rng.pick(fitting.length > 0 ? fitting : containers), 'ritual_fragment');
  }
}

function placeKeys(draft: IslandDraft, rng: Rng): void {
  const inBuildings = (kinds: readonly BuildingKind[]): ContainerSpot[] => openContainers(draft).filter((spot) =>
    spot.buildingId !== null && kinds.includes(draft.buildings[spot.buildingId]!.kind)
    && draft.sites[spot.siteId]!.kind === 'village');

  const churchKeySpots = inBuildings(['tavern', 'house']);
  guarantee(rng.pick(churchKeySpots), 'church_key');

  const lighthouse = draft.landmark('lighthouse');
  const lighthouseKeySpots = openContainers(draft).filter((spot) => {
    if (isBehindDoorKey(draft, spot)) return false;
    const siteKind = draft.sites[spot.siteId]!.kind;
    const isNearbyCorpse = spot.kind === 'corpse' && distance(spot.tile, lighthouse.centre) < lighthouse.radius * 3;
    return siteKind === 'fishing_camp' || siteKind === 'ferry_dock' || isNearbyCorpse;
  });
  guarantee(rng.pick(lighthouseKeySpots), 'lighthouse_key');

  const church = draft.buildings.find((building) => building.kind === 'church')!;
  guarantee(rng.pick(openContainers(draft).filter((spot) => spot.buildingId === church.id)), 'cellar_key');
}

/** Hides several of an item in fitting containers at different sites, outside locked buildings. */
function spreadItem(
  draft: IslandDraft, rng: Rng, item: ItemId, count: number, lootTables: readonly LootTableId[], excludedSites: readonly SiteKind[] = [],
): void {
  const available = rng.shuffled(openContainers(draft)).filter((spot) =>
    !isBehindDoorKey(draft, spot) && !excludedSites.includes(draft.sites[spot.siteId]!.kind)
    && draft.sites[spot.siteId]!.kind !== 'ritual_site');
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

function guarantee(spot: ContainerSpot, item: ItemId): void {
  spot.guaranteed.push({ item, quantity: 1 });
}

/** Containers without a lock of their own. */
function openContainers(draft: IslandDraft): ContainerSpot[] {
  return draft.containers().filter((spot) => spot.lock === null);
}

function containersIn(draft: IslandDraft, site: Site): ContainerSpot[] {
  return openContainers(draft).filter((spot) => spot.siteId === site.id);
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
