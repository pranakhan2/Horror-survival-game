/**
 * Shared ways of putting usable things outdoors: finding a free spot, placing a
 * container, note or vehicle there, and keeping the ground beside it open.
 */
import { GridPoint, distance, facingAngle } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { ContainerKind, ContainerSpot, NoteSpot, Site, Terrain } from '../world/types';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTileInCircle } from './draft';

/** Leaves the free tiles beside an object open, so it can always be used. */
export function keepSurroundingsClear(draft: IslandDraft, tile: GridPoint): void {
  for (const step of ORTHOGONAL_STEPS) {
    if (draft.isOpenGround(tile.x + step.x, tile.y + step.y)) draft.keepClear(tile.x + step.x, tile.y + step.y);
  }
}

/** Picks a random free outdoor tile with open ground on at least three sides. */
export function findOutdoorSpot(draft: IslandDraft, rng: Rng, centre: GridPoint, reach: number, on?: Terrain): GridPoint | null {
  const candidates: GridPoint[] = [];
  forEachTileInCircle(centre, reach, (x, y) => {
    if (!draft.canPlaceObject(x, y) || (on !== undefined && draft.terrainAt(x, y) !== on)) return;
    const openSides = ORTHOGONAL_STEPS.filter((step) => draft.isOpenGround(x + step.x, y + step.y)).length;
    if (openSides >= 3) candidates.push({ x, y });
  });
  return candidates.length > 0 ? rng.pick(candidates) : null;
}

/** The site whose centre is closest to a tile. */
export function nearestSite(draft: IslandDraft, tile: GridPoint): Site {
  return draft.sites.reduce((best, site) => (distance(site.centre, tile) < distance(best.centre, tile) ? site : best));
}

/** Puts an unlocked outdoor container on a tile, as rich as its site is dangerous. */
export function placeContainerAt(
  draft: IslandDraft, tile: GridPoint, site: Site, kind: ContainerKind, lootTable: LootTableId, rotation: number,
): ContainerSpot {
  const spot = draft.addContainer({
    kind, lootTable, tile, siteId: site.id, buildingId: null, rotation, richness: site.danger, lock: null, guaranteed: [],
  });
  keepSurroundingsClear(draft, tile);
  return spot;
}

/** Leaves a note outdoors on a tile. */
export function placeNoteAt(
  draft: IslandDraft, tile: GridPoint, site: Site, theme: NoteSpot['theme'], rotation: number,
): NoteSpot {
  const note = draft.addNote({ theme, revealsCodeFor: null, tile, siteId: site.id, buildingId: null, rotation });
  keepSurroundingsClear(draft, tile);
  return note;
}

/** Leaves a note at a random free spot within reach of a point, or returns null when there is none. */
export function placeOutdoorNote(
  draft: IslandDraft, rng: Rng, site: Site, theme: NoteSpot['theme'], centre: GridPoint, reach: number,
): NoteSpot | null {
  const tile = findOutdoorSpot(draft, rng, centre, reach);
  return tile && placeNoteAt(draft, tile, site, theme, rng.range(0, Math.PI * 2));
}

/** Tiles an abandoned vehicle needs in a line: three for the body, one behind for its trunk. */
export const VEHICLE_LINE_LENGTH = 4;

/** Parks an abandoned vehicle along a line of tiles, front first; the last tile holds its trunk or cargo to search. */
export function parkVehicle(
  draft: IslandDraft, rng: Rng, line: readonly GridPoint[], kind: 'wrecked_car' | 'abandoned_truck',
): void {
  const middle = line[1]!;
  const trunkTile = line[VEHICLE_LINE_LENGTH - 1]!;
  const rotation = facingAngle(trunkTile, middle);
  draft.addSolidProp(kind, middle, true, { rotation, variant: rng.int(0, 3) });
  const containerKind = kind === 'abandoned_truck' ? 'crate' : 'car_trunk';
  placeContainerAt(draft, trunkTile, nearestSite(draft, trunkTile), containerKind, 'vehicle', rotation);
}
