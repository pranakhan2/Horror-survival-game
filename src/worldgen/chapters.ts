/**
 * Sets up the four chapters of docs/PACING.md. Each hides one piece of the seal behind a
 * chain that can be followed without forcing a lock:
 *
 *   The Chapel  church key (village) > crypt key (church) > verses in church and graveyard > crypt chest
 *   The Light   lighthouse key (fishing camp, ferry office or a body beside the tower) > lighthouse chest
 *   The Wreck   log pages (wreck, fishing camp, flotsam) > the captain's safe
 *   The Marsh   two outer shrines on the way > an offering bowl at the inner shrine
 */
import { distance } from '../core/grid';
import type { Rng } from '../core/rng';
import type { ItemId } from '../content/ids';
import { SITE_SEARCH_MARGIN, liesInItsSite } from '../world/siteBounds';
import { Building, BuildingKind, ContainerSpot, NoteSpot, Site } from '../world/types';
import { IslandDraft } from './draft';
import { Room } from './interiors';
import { findOutdoorSpot, placeContainerAt, placeOutdoorNote } from './outdoorSpots';

const CODE_LENGTH = 4;
const VERSES_IN_CHURCH = 2;
const VERSES_IN_CEMETERY = 2;

/** Arranges every chapter. Returns false when some part of a chain found no room. */
export function arrangeChapters(draft: IslandDraft, rng: Rng): boolean {
  return arrangeChapel(draft, rng.fork('chapel'))
    && arrangeLight(draft, rng.fork('light'))
    && arrangeWreck(draft, rng.fork('wreck'))
    && arrangeMarsh(draft, rng.fork('marsh'));
}

/** Gives a container a code lock whose digits are told by one or more notes. */
export function lockWithCode(container: ContainerSpot, clues: readonly NoteSpot[], rng: Rng): void {
  const firstClue = clues[0];
  if (!firstClue) return;
  const digits = Array.from({ length: CODE_LENGTH }, () => String(rng.int(0, 9))).join('');
  container.lock = { type: 'code', digits, clueNoteId: firstClue.id };
  for (const clue of clues) clue.revealsCodeFor = container.id;
}

/** Promises that an item will be in a container. */
export function guarantee(container: ContainerSpot, item: ItemId, quantity = 1): void {
  container.guaranteed.push({ item, quantity });
}

function arrangeChapel(draft: IslandDraft, rng: Rng): boolean {
  const church = findBuilding(draft, 'church');
  const crypt = findBuilding(draft, 'crypt');
  if (!church || !crypt) return false;
  const villageId = draft.landmark('village').id;
  const churchKeySpots = draft.containers().filter((spot) => {
    const building = spot.buildingId === null ? undefined : draft.buildings[spot.buildingId];
    return spot.siteId === villageId && (building?.kind === 'tavern' || building?.kind === 'house');
  });
  const cryptKeySpots = containersInside(draft, church);
  const innerChest = containersInside(draft, crypt).find((spot) => spot.kind === 'chest');
  if (churchKeySpots.length === 0 || cryptKeySpots.length === 0 || !innerChest) return false;
  guarantee(rng.pick(churchKeySpots), 'church_key');
  guarantee(rng.pick(cryptKeySpots), 'cellar_key');
  guarantee(innerChest, 'ritual_fragment');

  const room = new Room(draft, church, rng);
  const cemetery = draft.landmark('cemetery');
  const verses = [
    ...Array.from({ length: VERSES_IN_CHURCH }, () => room.addNote('cult')),
    ...Array.from({ length: VERSES_IN_CEMETERY }, () =>
      placeOutdoorNote(draft, rng, cemetery, 'cult', cemetery.centre, cemetery.radius)),
  ];
  return lockIfAllPlaced(innerChest, verses, rng);
}

function arrangeLight(draft: IslandDraft, rng: Rng): boolean {
  const lighthouse = findBuilding(draft, 'lighthouse');
  const chest = lighthouse && containersInside(draft, lighthouse)[0];
  if (!chest) return false;
  guarantee(chest, 'ritual_fragment');

  const site = draft.landmark('lighthouse');
  const keySpots = draft.containers().filter((spot) => {
    const siteKind = draft.sites[spot.siteId]!.kind;
    const isCorpseHere = spot.kind === 'corpse' && spot.siteId === site.id && liesInItsSite(draft.sites, spot);
    const isInPlaceOfWork = (siteKind === 'fishing_camp' || siteKind === 'ferry_dock') && spot.buildingId !== null;
    return isCorpseHere || isInPlaceOfWork;
  });
  if (keySpots.length === 0) return false;
  guarantee(rng.pick(keySpots), 'lighthouse_key');
  return true;
}

function arrangeWreck(draft: IslandDraft, rng: Rng): boolean {
  const wreck = draft.landmark('shipwreck');
  const besideHull = 6.5;
  const safeTile = findOutdoorSpot(draft, rng, wreck.centre, besideHull) ?? findOutdoorSpot(draft, rng, wreck.centre, wreck.radius);
  if (!safeTile) return false;
  const safe = placeContainerAt(draft, safeTile, wreck, 'safe', 'safe_valuables', 0);
  guarantee(safe, 'ritual_fragment');

  const camp = nearestOfKind(draft, 'fishing_camp', wreck);
  const flotsam = draft.containers().filter((spot) => spot.kind === 'washed_up_debris' && liesInItsSite(draft.sites, spot))
    .sort((a, b) => distance(a.tile, wreck.centre) - distance(b.tile, wreck.centre))[0];
  if (!camp) return false;
  const besideFlotsam = 2.5;
  const flotsamPage = flotsam && placeOutdoorNote(draft, rng, draft.sites[flotsam.siteId]!, 'official', flotsam.tile, besideFlotsam);
  const pages = [
    placeOutdoorNote(draft, rng, wreck, 'official', wreck.centre, wreck.radius),
    noteInOpenBuilding(draft, rng, camp, 'official') ?? placeOutdoorNote(draft, rng, camp, 'official', camp.centre, camp.radius),
    flotsamPage ?? placeOutdoorNote(draft, rng, wreck, 'official', wreck.centre, wreck.radius + SITE_SEARCH_MARGIN),
  ];
  return lockIfAllPlaced(safe, pages, rng);
}

function arrangeMarsh(draft: IslandDraft, rng: Rng): boolean {
  const innerShrine = innermostShrine(draft);
  const bowls = draft.containers().filter((spot) => spot.kind === 'offering_bowl' && spot.siteId === innerShrine.id
    && distance(spot.tile, innerShrine.centre) <= innerShrine.radius);
  if (bowls.length === 0) return false;
  guarantee(rng.pick(bowls), 'ritual_fragment');
  return true;
}

/** The shrine nearest the marsh's heart. */
export function innermostShrine(draft: IslandDraft): Site {
  return draft.sitesOfKind('marsh_shrine').reduce((best, site) =>
    distance(site.centre, draft.marshCentre) < distance(best.centre, draft.marshCentre) ? site : best);
}

function lockIfAllPlaced(container: ContainerSpot, clues: readonly (NoteSpot | null)[], rng: Rng): boolean {
  const placed = clues.filter((clue): clue is NoteSpot => clue !== null);
  if (placed.length < clues.length) return false;
  lockWithCode(container, placed, rng);
  return true;
}

function findBuilding(draft: IslandDraft, kind: BuildingKind): Building | undefined {
  return draft.buildings.find((building) => building.kind === kind);
}

function containersInside(draft: IslandDraft, building: Building): ContainerSpot[] {
  return draft.containers().filter((spot) => spot.buildingId === building.id && spot.lock === null);
}

function nearestOfKind(draft: IslandDraft, kind: Site['kind'], to: Site): Site | undefined {
  return draft.sitesOfKind(kind).sort((a, b) => distance(a.centre, to.centre) - distance(b.centre, to.centre))[0];
}

/** Leaves a note in some building of a site that needs no key. */
export function noteInOpenBuilding(
  draft: IslandDraft, rng: Rng, site: Site, theme: NoteSpot['theme'], except?: Building,
): NoteSpot | null {
  const open = draft.buildings.filter((building) => building.siteId === site.id && building.keyItem === null && building !== except);
  for (const building of rng.shuffled(open)) {
    const note = new Room(draft, building, rng).addNote(theme);
    if (note) return note;
  }
  return null;
}

