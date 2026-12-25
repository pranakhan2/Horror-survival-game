/**
 * Hides what the player searches for beyond the chapters themselves: household safes and
 * the notes that open them, letters, fuses and fuel, radio parts, journal pages, and padlocks.
 */
import type { Rng } from '../core/rng';
import type { ItemId, LootTableId } from '../content/ids';
import { liesInItsSite } from '../world/siteBounds';
import { Building, BuildingKind, ContainerKind, ContainerSpot, NoteSpot, Site, SiteKind } from '../world/types';
import { arrangeChapters, guarantee, innermostShrine, isInFreeRoom, lockWithCode, noteInOpenBuilding } from './chapters';
import { placeCurios } from './curios';
import { IslandDraft } from './draft';
import { openRooms } from './interiors';
import { placeOutdoorNote } from './outdoorSpots';
import { ROOM_CONTENTS } from './roomContents';
import { isFreelyEntered } from './rooms';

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

/** Papers at each of the chapter locations, in each survivor's home, and on the island as a whole. */
export const NOTES_AT_CHAPTER = 8;
export const NOTES_IN_SHELTER = 2;
const NOTES_AT_LEAST = 84;
const MOST_NOTES_IN_ROOM = 2;

type NoteTheme = NoteSpot['theme'];

/** How many papers each kind of site wants, and in whose hand. Themes are used in turn. */
interface NotePlan {
  count: number;
  themes: readonly NoteTheme[];
}

const NOTE_PLANS: Record<SiteKind, NotePlan> = {
  ferry_dock: { count: 3, themes: ['official', 'warning', 'official'] },
  village: { count: 7, themes: ['villager', 'uncle', 'warning', 'villager'] },
  family_home: { count: 5, themes: ['uncle'] },
  church: { count: NOTES_AT_CHAPTER, themes: ['cult', 'villager', 'cult'] },
  cemetery: { count: 3, themes: ['warning', 'cult'] },
  lighthouse: { count: NOTES_AT_CHAPTER, themes: ['official', 'villager'] },
  ritual_site: { count: 4, themes: ['cult'] },
  standing_stones: { count: 2, themes: ['uncle', 'cult'] },
  radio_tower: { count: 4, themes: ['official', 'official', 'warning'] },
  farm: { count: 3, themes: ['villager', 'villager', 'warning'] },
  cabin: { count: 2, themes: ['villager'] },
  shipwreck: { count: NOTES_AT_CHAPTER, themes: ['official', 'villager'] },
  quarry: { count: 2, themes: ['warning', 'official'] },
  fishing_camp: { count: 3, themes: ['villager', 'official'] },
  campsite: { count: 2, themes: ['uncle', 'warning'] },
  marsh_shrine: { count: 2, themes: ['cult', 'uncle'] },
};

/** Arranges the chapters, then safes, curios, notes, spare parts and padlocks. Returns false if a chapter found no room. */
export function hideSecrets(draft: IslandDraft, rng: Rng): boolean {
  if (!arrangeChapters(draft, rng.fork('chapters'))) return false;
  placeSafes(draft, rng.fork('safes'));
  placeCurios(draft, rng.fork('curios'));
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
  const rooms = rng.shuffled(openRooms(draft, rng, building, isFreelyEntered));
  const safe = rooms.map((room) => room.addContainer('safe', 'safe_valuables')).find((spot) => spot !== null);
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

/** Leaves every survivor something of their own to be read. */
export function placeShelterNotes(draft: IslandDraft, rng: Rng): void {
  for (const shelter of draft.shelters) {
    const themes = NOTE_PLANS[draft.sites[shelter.siteId]!.kind].themes;
    for (let count = notesInside(draft, shelter); count < NOTES_IN_SHELTER; count++) {
      placeIndoorNote(draft, rng, [shelter], themes[count % themes.length]!);
    }
  }
}

function placeNotes(draft: IslandDraft, rng: Rng): void {
  for (const site of draft.sites) {
    const { themes } = NOTE_PLANS[site.kind];
    const wanted = notesWantedAt(draft, site);
    for (let count = notesAt(draft, site); count < wanted; count++) placeNoteInSite(draft, rng, site, themes[count % themes.length]!);
  }
  const attempts = 60;
  for (let attempt = 0; attempt < attempts && draft.notes().length < NOTES_AT_LEAST; attempt++) {
    const site = rng.pick(draft.sites);
    placeNoteInSite(draft, rng, site, rng.pick(NOTE_PLANS[site.kind].themes));
  }
}

function notesWantedAt(draft: IslandDraft, site: Site): number {
  const isInmostShrine = site.kind === 'marsh_shrine' && site === innermostShrine(draft);
  return isInmostShrine ? NOTES_AT_CHAPTER : NOTE_PLANS[site.kind].count;
}

/** Papers that would be found by someone who had gone to a site to look. */
function notesAt(draft: IslandDraft, site: Site): number {
  return draft.notes().filter((note) => note.siteId === site.id && liesInItsSite(draft.sites, note)).length;
}

function notesInside(draft: IslandDraft, building: Building): number {
  return draft.notes().filter((note) => note.buildingId === building.id).length;
}

function placeNoteInSite(draft: IslandDraft, rng: Rng, site: Site, theme: NoteTheme): void {
  // Warnings are left where people pass; everything else was kept indoors.
  const buildings = theme === 'warning' ? [] : draft.buildings.filter((building) => building.siteId === site.id);
  if (!placeIndoorNote(draft, rng, buildings, theme)) placeOutdoorNote(draft, rng, site, theme, site.centre, site.radius);
}

/**
 * Leaves a note in whichever room has fewest. None go behind doors that only the story
 * opens, since the story may ask for any paper before it opens them.
 */
function placeIndoorNote(draft: IslandDraft, rng: Rng, buildings: readonly Building[], theme: NoteTheme): boolean {
  const notes = draft.notes();
  const rooms = buildings.flatMap((building) => openRooms(draft, rng, building, (area) => area.access !== 'sealed'))
    .map((room) => ({
      room,
      noteCount: notes.filter((note) => room.area.tiles.some((tile) => tile.x === note.tile.x && tile.y === note.tile.y)).length,
    }))
    .filter(({ noteCount }) => noteCount < MOST_NOTES_IN_ROOM);
  return rng.shuffled(rooms).sort((a, b) => a.noteCount - b.noteCount)
    .some(({ room }) => room.addNote(ROOM_CONTENTS[room.area.role].noteTheme ?? theme) !== null);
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
  return openContainers(draft).filter((spot) => !isBehindDoorKey(draft, spot) && isInFreeRoom(draft, spot) && liesInItsSite(draft.sites, spot));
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
