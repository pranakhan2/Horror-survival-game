/**
 * Scatters small unnamed discoveries between the named sites (a stranded car, a lone
 * grave, a collapsed shed, a beached boat, a hunter's blind, a cold camp), so that
 * walking anywhere on the island turns something up.
 */
import { GridPoint, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { ContainerKind, NoteSpot, Terrain } from '../world/types';
import { IslandDraft, forEachTile, forEachTileInCircle, isOnRectEdge, rectAround } from './draft';
import { nearestSite, parkVehicle, placeContainerAt, placeNoteAt } from './outdoorSpots';

const MINIMUM_DISCOVERIES = 18;
const MAXIMUM_DISCOVERIES = 24;
/** Tiles between one discovery and the next. */
const DISCOVERY_SPACING = 15;
/** Free ground each discovery needs around its middle. */
const CLEARING_RADIUS = 3;
const BEACH_CLEARING_RADIUS = 1.5;
const PLACEMENT_ATTEMPTS = 1500;

interface Discovery {
  /** Ground it can stand on, with how likely it is there. */
  terrain: Partial<Record<Terrain, number>>;
  arrange: (draft: IslandDraft, rng: Rng, centre: GridPoint) => void;
}

const DISCOVERIES: readonly Discovery[] = [
  { terrain: { [Terrain.Grass]: 1 }, arrange: arrangeStrandedCar },
  { terrain: { [Terrain.Grass]: 1, [Terrain.Forest]: 1, [Terrain.Rock]: 1 }, arrange: arrangeLoneGrave },
  { terrain: { [Terrain.Grass]: 1.2, [Terrain.Forest]: 0.8 }, arrange: arrangeCollapsedShed },
  { terrain: { [Terrain.Beach]: 1 }, arrange: arrangeBeachedBoat },
  { terrain: { [Terrain.Forest]: 1.5 }, arrange: arrangeHuntersBlind },
  { terrain: { [Terrain.Grass]: 0.6, [Terrain.Forest]: 1, [Terrain.Rock]: 1 }, arrange: arrangeColdCamp },
];

/** Leaves a boat on the tidal islet, then spreads the rest through the wilds. */
export function placePointsOfInterest(draft: IslandDraft, rng: Rng): void {
  arrangeBeachedBoat(draft, rng, draft.isletCentre);
  const placed: GridPoint[] = [draft.isletCentre];
  const wantedCount = rng.int(MINIMUM_DISCOVERIES, MAXIMUM_DISCOVERIES);
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS && placed.length < wantedCount; attempt++) {
    const centre = { x: rng.int(0, draft.size - 1), y: rng.int(0, draft.size - 1) };
    if (!isWildClearing(draft, centre) || placed.some((other) => distance(other, centre) < DISCOVERY_SPACING)) continue;
    const terrain = draft.terrainAt(centre.x, centre.y);
    const fitting = DISCOVERIES.filter((discovery) => discovery.terrain[terrain] !== undefined);
    if (fitting.length === 0) continue;
    rng.pickWeighted(fitting, (discovery) => discovery.terrain[terrain]!).arrange(draft, rng, centre);
    placed.push(centre);
  }
}

/** Free ground that belongs to no named site. Beaches are narrow, so less room is asked for there. */
function isWildClearing(draft: IslandDraft, centre: GridPoint): boolean {
  if (!draft.canPlaceObject(centre.x, centre.y) || draft.siteAt[draft.index(centre.x, centre.y)] !== -1) return false;
  const isOnBeach = draft.terrainAt(centre.x, centre.y) === Terrain.Beach;
  let isClear = true;
  forEachTileInCircle(centre, isOnBeach ? BEACH_CLEARING_RADIUS : CLEARING_RADIUS, (x, y) => {
    if (!draft.canPlaceObject(x, y) || draft.reserved[draft.index(x, y)] === 1) isClear = false;
  });
  return isClear;
}

function arrangeStrandedCar(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  const along = rng.chance(0.5) ? { x: 1, y: 0 } : { x: 0, y: 1 };
  const line = [-1, 0, 1, 2].map((step) => ({ x: centre.x + along.x * step, y: centre.y + along.y * step }));
  parkVehicle(draft, rng, line, 'wrecked_car');
}

function arrangeLoneGrave(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  draft.addSolidProp('cross_grave', centre, false, { rotation: rng.range(-0.15, 0.15), variant: rng.int(0, 3) });
  draft.addPropOnTile('candles', { x: centre.x + 1, y: centre.y + 1 }, { variant: rng.int(0, 3) });
  const beside = { x: centre.x - 1, y: centre.y + 1 };
  if (rng.chance(0.6)) leaveNote(draft, rng, beside, ['villager', 'uncle']);
  else leaveContainer(draft, rng, beside, 'chest', ['bedroom', 'church']);
}

/** Broken walls, a fallen roof beam, and whatever the owner kept inside. */
function arrangeCollapsedShed(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  const walls = rectAround(centre, 5, 5);
  const standingChance = 0.55;
  forEachTile(walls, (x, y) => {
    const isGap = x === centre.x || y === centre.y;
    if (!isOnRectEdge(walls, x, y) || isGap || !draft.canPlaceObject(x, y) || !rng.chance(standingChance)) return;
    const isSideWall = x === walls.x || x === walls.x + walls.w - 1;
    draft.addSolidProp('stone_wall', { x, y }, true, { rotation: isSideWall ? Math.PI / 2 : 0, variant: rng.int(0, 3) });
  });
  strew(draft, rng, 'fallen_log', { x: centre.x + 1, y: centre.y + 1 });
  leaveContainer(draft, rng, centre, rng.pick<ContainerKind>(['toolbox_bench', 'crate']), ['workshop', 'farm', 'junk']);
}

function arrangeBeachedBoat(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  const rotation = [0, Math.PI / 2].find((turn) => draft.canPlaceSolidProp('rowboat', centre, turn));
  if (rotation === undefined) return;
  draft.addSolidProp('rowboat', centre, false, { rotation, variant: rng.int(0, 3) });
  // The boat lies along one axis, so its flanks are the tiles to the other side.
  const flank = rotation === 0 ? { x: 1, y: 0 } : { x: 0, y: 1 };
  const beside = rng.shuffled([1, -1])
    .map((side) => ({ x: centre.x + flank.x * side, y: centre.y + flank.y * side }))
    .find((tile) => draft.canPlaceObject(tile.x, tile.y));
  if (beside) leaveContainer(draft, rng, beside, rng.pick<ContainerKind>(['chest', 'crate']), ['fishing', 'shipwreck']);
}

/** A low screen with a view, and a stump to sit on behind it. */
function arrangeHuntersBlind(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  for (const offset of [-1, 0, 1]) {
    draft.addSolidProp('fence', { x: centre.x + offset, y: centre.y - 1 }, false, { variant: rng.int(0, 3) });
  }
  strew(draft, rng, 'stump', { x: centre.x - 1, y: centre.y + 1 });
  leaveContainer(draft, rng, { x: centre.x + 1, y: centre.y + 1 }, 'crate', ['military', 'workshop', 'junk']);
}

function arrangeColdCamp(draft: IslandDraft, rng: Rng, centre: GridPoint): void {
  draft.addPropOnTile('dead_campfire', centre, { variant: rng.int(0, 3) });
  strew(draft, rng, 'fallen_log', { x: centre.x + 1, y: centre.y });
  const beside = { x: centre.x - 1, y: centre.y - 1 };
  if (rng.chance(0.4)) leaveNote(draft, rng, beside, ['warning', 'uncle']);
  else if (rng.chance(0.5)) leaveContainer(draft, rng, beside, 'corpse', ['corpse']);
  else leaveContainer(draft, rng, beside, 'crate', ['junk', 'bedroom']);
}

function strew(draft: IslandDraft, rng: Rng, kind: 'fallen_log' | 'stump', tile: GridPoint): void {
  if (!draft.canPlaceObject(tile.x, tile.y)) return;
  draft.addSolidProp(kind, tile, false, { rotation: rng.range(0, Math.PI * 2), variant: rng.int(0, 3) });
}

function leaveContainer(draft: IslandDraft, rng: Rng, tile: GridPoint, kind: ContainerKind, tables: readonly LootTableId[]): void {
  placeContainerAt(draft, tile, nearestSite(draft, tile), kind, rng.pick(tables), rng.range(0, Math.PI * 2));
}

function leaveNote(draft: IslandDraft, rng: Rng, tile: GridPoint, themes: readonly NoteSpot['theme'][]): void {
  placeNoteAt(draft, tile, nearestSite(draft, tile), rng.pick(themes), rng.range(0, Math.PI * 2));
}
