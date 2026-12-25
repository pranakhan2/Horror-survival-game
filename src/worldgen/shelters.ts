/**
 * Chooses the buildings where the island's last survivors have shut themselves in. This
 * is settled before curios and papers are handed out, so that every home has some.
 */
import type { Rng } from '../core/rng';
import type { Building, SiteKind } from '../world/types';
import { IslandDraft } from './draft';
import { roomsOf } from './rooms';

export const MINIMUM_SURVIVORS = 8;
export const MAXIMUM_SURVIVORS = 11;
/** Floor tiles a home needs to hold a bed, a person and their things. */
const SMALLEST_HOME = 15;
/** Nobody lives at the gate or aboard the wreck, and the uncle's house is the player's. */
const UNINHABITABLE_SITES: ReadonlySet<SiteKind> = new Set(['ritual_site', 'family_home', 'shipwreck']);

/** Picks one unlocked, roofed building at each of several sites, always including the village. */
export function chooseShelters(draft: IslandDraft, rng: Rng): void {
  const wantedCount = rng.int(MINIMUM_SURVIVORS, MAXIMUM_SURVIVORS);
  const village = draft.landmark('village');
  const others = draft.sites.filter((site) => site !== village && !UNINHABITABLE_SITES.has(site.kind));
  for (const site of [village, ...rng.shuffled(others)]) {
    if (draft.shelters.length >= wantedCount) return;
    const buildings = draft.buildings.filter((building) => building.siteId === site.id && isShelter(draft, building));
    if (buildings.length > 0) draft.shelters.push(rng.pickWeighted(buildings, comfortOf));
  }
}

function isShelter(draft: IslandDraft, building: Building): boolean {
  const floorTiles = roomsOf(draft, building).reduce((total, room) => total + room.tiles.length, 0);
  return building.keyItem === null && !building.ruined && floorTiles >= SMALLEST_HOME;
}

/** People choose a house over a shed when there is one. */
function comfortOf({ kind }: Building): number {
  return kind === 'shed' || kind === 'boathouse' || kind === 'barn' ? 0.25 : 1;
}
