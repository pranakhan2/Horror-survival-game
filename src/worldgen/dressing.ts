/**
 * Dresses each site once roads and buildings stand: fences and walls with gates where
 * roads pass, graves, lampposts, wrecks, boats, camp clutter, and the outdoor containers.
 */
import { GridPoint, distance, facingAngle } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { ContainerKind, PropKind, Site, SiteKind, Terrain } from '../world/types';
import { furnishBoardwalkEnds } from './boardwalks';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTile, forEachTileInCircle, rectAround } from './draft';
import type { Enclosure } from './groundwork';
import { CURIOUS_GRAVES, addOutdoorCurio } from './curios';
import { VEHICLE_LINE_LENGTH, findOutdoorSpot, nearestSite, parkVehicle, placeContainerAt } from './outdoorSpots';
import { placePointsOfInterest } from './pointsOfInterest';
import { furnishStreets } from './town';

interface OutdoorContainerPlan {
  kind: ContainerKind;
  lootTable: LootTableId;
  count: number;
}

const OUTDOOR_CONTAINERS: Partial<Record<SiteKind, readonly OutdoorContainerPlan[]>> = {
  ferry_dock: [{ kind: 'crate', lootTable: 'fishing', count: 1 }, { kind: 'barrel', lootTable: 'junk', count: 1 }],
  village: [{ kind: 'crate', lootTable: 'junk', count: 2 }, { kind: 'barrel', lootTable: 'junk', count: 1 }],
  family_home: [{ kind: 'crate', lootTable: 'workshop', count: 1 }],
  church: [{ kind: 'corpse', lootTable: 'corpse', count: 1 }],
  cemetery: [{ kind: 'corpse', lootTable: 'corpse', count: 1 }],
  lighthouse: [{ kind: 'corpse', lootTable: 'corpse', count: 1 }, { kind: 'barrel', lootTable: 'fishing', count: 1 }],
  ritual_site: [
    { kind: 'offering_bowl', lootTable: 'cult_cache', count: 2 }, { kind: 'chest', lootTable: 'cult_cache', count: 1 },
    { kind: 'corpse', lootTable: 'corpse', count: 1 },
  ],
  standing_stones: [{ kind: 'corpse', lootTable: 'corpse', count: 1 }, { kind: 'offering_bowl', lootTable: 'cult_cache', count: 1 }],
  radio_tower: [{ kind: 'crate', lootTable: 'workshop', count: 1 }],
  farm: [{ kind: 'barrel', lootTable: 'farm', count: 1 }],
  cabin: [{ kind: 'barrel', lootTable: 'junk', count: 1 }],
  quarry: [{ kind: 'crate', lootTable: 'workshop', count: 2 }],
  fishing_camp: [{ kind: 'barrel', lootTable: 'fishing', count: 1 }, { kind: 'crate', lootTable: 'fishing', count: 1 }],
  shipwreck: [
    { kind: 'washed_up_debris', lootTable: 'shipwreck', count: 3 }, { kind: 'chest', lootTable: 'shipwreck', count: 1 },
    { kind: 'corpse', lootTable: 'corpse', count: 1 },
  ],
  campsite: [
    { kind: 'crate', lootTable: 'junk', count: 1 }, { kind: 'chest', lootTable: 'bedroom', count: 1 },
    { kind: 'corpse', lootTable: 'corpse', count: 1 },
  ],
  marsh_shrine: [{ kind: 'offering_bowl', lootTable: 'cult_cache', count: 2 }, { kind: 'corpse', lootTable: 'corpse', count: 1 }],
};

/** How many searchable things a typical island should hold before the final top-up stops. */
const WANTED_CONTAINER_COUNT = 238;
const WRECKED_CAR_COUNT = 5;
const ABANDONED_TRUCK_COUNT = 3;
const ROAD_LAMP_SPACING = 7;
const LIT_LAMP_CHANCE = 0.75;
/** Lonely places that kept a lamp of their own. */
const SITES_WITH_LAMPS: ReadonlySet<SiteKind> = new Set(['lighthouse', 'radio_tower', 'farm']);
/** No wrecks this close to the pier: the player's own car needs the room. */
const DOCK_CLEARANCE = 8;
/** Fraction of a full segment that closes an enclosure's corner diagonally. */
const CORNER_SEGMENT_SCALE = 0.8;
/** Now and then a length of fence or wall has fallen down. */
const COLLAPSE_CHANCE = 0.05;
/** Small boulders fill one tile; the largest fill a 2x2 patch. */
export const BOULDER_SCALES: readonly number[] = [0.62, 0.7, 0.8, 1.3];

/** Adds all man-made and uncanny clutter, then the outdoor containers. */
export function dressSites(draft: IslandDraft, enclosures: readonly Enclosure[], rng: Rng): void {
  for (const enclosure of enclosures) raiseBarrier(draft, enclosure, rng);
  for (const site of draft.sites) dressSite(draft, site, rng.fork(`dress ${site.id}`));
  furnishStreets(draft, draft.town!, rng.fork('streets'));
  lightDockRoad(draft, rng);
  lightLonelySites(draft, rng);
  placeSignposts(draft, rng);
  furnishBoardwalkEnds(draft, rng.fork('boardwalk ends'));
  for (const site of draft.sites) placeOutdoorContainers(draft, site, rng.fork(`containers ${site.id}`));
  placeWrecks(draft, rng.fork('wrecks'));
  placePointsOfInterest(draft, rng.fork('points of interest'));
  topUpContainers(draft, rng.fork('extra containers'));
}

function dressSite(draft: IslandDraft, site: Site, rng: Rng): void {
  const scatter = (kind: PropKind, count: number, reach: number, options: ScatterOptions = {}): void =>
    scatterProps(draft, rng, site.centre, kind, count, reach, options);
  switch (site.kind) {
    case 'ferry_dock':
      scatter('fishing_nets', 2, 9, { solid: true });
      scatter('rowboat', 1, 11, { solid: true, on: Terrain.Beach });
      break;
    case 'village':
      scatter('woodpile', 5, 20, { solid: true });
      break;
    case 'family_home':
      scatter('woodpile', 1, 10, { solid: true });
      break;
    case 'church':
      scatter('bench', 1, 9, { solid: true });
      scatter('candles', 2, 9, { emitsLight: true });
      break;
    case 'cemetery':
      digGraves(draft, site, rng);
      scatter('dead_tree', 2, 6, { solid: true, opaque: true });
      scatter('bones', 4, 7);
      break;
    case 'lighthouse':
      scatter('rowboat', 1, 7, { solid: true });
      scatter('boulder', 4, 8, { solid: true, opaque: true });
      break;
    case 'ritual_site':
      scatter('effigy', 5, 9, { solid: true });
      scatter('candles', 10, 5, { emitsLight: true, onKeptGround: true });
      scatter('strange_growth', 22, 12);
      scatter('bones', 9, 9, { onKeptGround: true });
      break;
    case 'standing_stones':
      scatter('candles', 3, 4, { emitsLight: true, onKeptGround: true });
      scatter('boulder', 3, 8, { solid: true, opaque: true });
      break;
    case 'radio_tower':
      scatter('woodpile', 1, 6, { solid: true });
      break;
    case 'farm':
      placeScarecrows(draft, site, rng);
      scatter('hay_bale', 6, 11, { solid: true });
      scatter('cart', 1, 8, { solid: true });
      scatter('woodpile', 1, 10, { solid: true });
      break;
    case 'cabin':
      scatter('woodpile', 2, 5, { solid: true });
      scatter('stump', 4, 7, { solid: true });
      break;
    case 'quarry':
      scatter('boulder', 14, 10, { solid: true, opaque: true });
      scatter('rock', 16, 10);
      scatter('cart', 2, 7, { solid: true });
      break;
    case 'fishing_camp':
      scatter('rowboat', 3, 11, { solid: true, on: Terrain.Beach });
      scatter('fishing_nets', 4, 9, { solid: true });
      break;
    case 'shipwreck':
      scatter('fishing_nets', 2, 8, { solid: true });
      scatter('bones', 3, 8);
      scatter('rowboat', 1, 9, { solid: true, on: Terrain.Beach });
      break;
    case 'campsite':
      scatter('fallen_log', 2, 4, { solid: true });
      scatter('woodpile', 1, 5, { solid: true });
      break;
    case 'marsh_shrine':
      scatter('effigy', 3, 5, { solid: true });
      scatter('candles', 5, 3, { emitsLight: true, onKeptGround: true });
      scatter('strange_growth', 7, 6);
      scatter('bones', 3, 5);
      break;
  }
}

interface ScatterOptions {
  solid?: boolean;
  opaque?: boolean;
  emitsLight?: boolean;
  /** Only on this terrain. */
  on?: Terrain;
  /** Flat things may lie on ground that must stay walkable. */
  onKeptGround?: boolean;
}

/** Drops up to `count` props on free tiles around a point. */
function scatterProps(
  draft: IslandDraft, rng: Rng, centre: GridPoint, kind: PropKind, count: number, reach: number, options: ScatterOptions,
): void {
  const candidates: GridPoint[] = [];
  forEachTileInCircle(centre, reach, (x, y) => {
    const isFree = options.onKeptGround ? draft.isOpenGround(x, y) : draft.canPlaceObject(x, y);
    if (isFree && (options.on === undefined || draft.terrainAt(x, y) === options.on)) candidates.push({ x, y });
  });
  let placedCount = 0;
  for (const tile of rng.shuffled(candidates)) {
    if (placedCount >= count) return;
    const rotation = rng.range(0, Math.PI * 2);
    const scale = kind === 'boulder' ? rng.pick(BOULDER_SCALES) : rng.range(0.9, 1);
    const appearance = { rotation, scale, variant: rng.int(0, 3), emitsLight: options.emitsLight };
    if (!options.solid) draft.addPropOnTile(kind, tile, appearance);
    else if (draft.canPlaceSolidProp(kind, tile, rotation, scale)) draft.addSolidProp(kind, tile, options.opaque ?? false, appearance);
    else continue;
    placedCount++;
  }
}

/** Runs a fence or wall round an outline, leaving gates wherever a road, path or gateway crosses it. */
function raiseBarrier(draft: IslandDraft, enclosure: Enclosure, rng: Rng): void {
  const { outline, barrier } = enclosure;
  const right = outline.x + outline.w - 1;
  const bottom = outline.y + outline.h - 1;
  const isOpaque = barrier === 'stone_wall';
  const isBuilding = (x: number, y: number): boolean => draft.buildingAt[draft.index(x, y)] !== -1;
  forEachTile(outline, (x, y) => {
    const isOnSide = x === outline.x || x === right;
    const isOnTopOrBottom = y === outline.y || y === bottom;
    if (!isOnSide && !isOnTopOrBottom) return;
    if (!draft.canPlaceObject(x, y) || rng.chance(COLLAPSE_CHANCE) || draft.coastDistance[draft.index(x, y)]! < 2) return;
    // A house wall already closes any stretch it stands along.
    const isWalledAcross = isOnTopOrBottom && isBuilding(x, y === outline.y ? y - 1 : y + 1);
    const isWalledBeside = isOnSide && isBuilding(x === outline.x ? x - 1 : x + 1, y);
    const variant = rng.int(0, 3);
    if (isOnSide && isOnTopOrBottom && !isWalledAcross && !isWalledBeside) {
      // Corners are closed by one diagonal segment joining the two runs.
      const inwardX = x === outline.x ? 0.25 : -0.25;
      const inwardY = y === outline.y ? 0.25 : -0.25;
      const rotation = inwardX * inwardY > 0 ? Math.PI / 4 : -Math.PI / 4;
      draft.addSolidPropAt(barrier, x + 0.5 + inwardX, y + 0.5 + inwardY, isOpaque, { rotation, scale: CORNER_SEGMENT_SCALE, variant });
      return;
    }
    if ((isWalledAcross && !isOnSide) || (isWalledBeside && !isOnTopOrBottom)) return;
    const runsNorthToSouth = isOnSide && !isWalledBeside;
    draft.addSolidProp(barrier, { x, y }, isOpaque, { rotation: runsNorthToSouth ? Math.PI / 2 : 0, variant });
  });
}

/** Rows of old graves, with room to walk between them. */
function digGraves(draft: IslandDraft, site: Site, rng: Rng): void {
  const isLongEastToWest = draft.town!.frame.along.x !== 0;
  const plot = isLongEastToWest ? rectAround(site.centre, 21, 11) : rectAround(site.centre, 11, 21);
  const graves: GridPoint[] = [];
  for (let y = plot.y; y < plot.y + plot.h; y += 2) {
    for (let x = plot.x; x < plot.x + plot.w; x += 2) {
      const isUncleGrave = draft.interactables.some((spot) => distance(spot.tile, { x, y }) < 2);
      if (!isUncleGrave && draft.canPlaceObject(x, y)) graves.push({ x, y });
    }
  }
  const [curious, plain] = [rng.shuffled(graves).slice(0, CURIOUS_GRAVES), rng.shuffled(graves)];
  for (const tile of curious) addOutdoorCurio(draft, rng, site, tile, 'gravestone');
  for (const tile of plain) {
    if (draft.canPlaceObject(tile.x, tile.y) && !rng.chance(0.2)) {
      const kind: PropKind = rng.chance(0.7) ? 'gravestone' : 'cross_grave';
      draft.addSolidProp(kind, tile, false, { rotation: rng.range(-0.12, 0.12), variant: rng.int(0, 3) });
    }
  }
}

function placeScarecrows(draft: IslandDraft, site: Site, rng: Rng): void {
  const ploughed: GridPoint[] = [];
  forEachTileInCircle(site.centre, site.radius + 3, (x, y) => {
    if (draft.terrainAt(x, y) === Terrain.Farmland && draft.canPlaceObject(x, y)) ploughed.push({ x, y });
  });
  for (const tile of rng.shuffled(ploughed).slice(0, 2)) {
    draft.addSolidProp('scarecrow', tile, false, { rotation: rng.range(0, Math.PI * 2) });
  }
}

/** Lamps on alternate verges of the road from the landing to the town. */
function lightDockRoad(draft: IslandDraft, rng: Rng): void {
  let side = 0;
  for (let step = 2; step < draft.dockRoad.length; step += ROAD_LAMP_SPACING) {
    const block = draft.dockRoad[step]!;
    const verges = side++ % 2 === 0
      ? [{ x: block.x - 1, y: block.y }, { x: block.x, y: block.y - 1 }]
      : [{ x: block.x + 2, y: block.y }, { x: block.x, y: block.y + 2 }];
    const verge = verges.find((tile) => draft.canPlaceObject(tile.x, tile.y));
    if (verge) raiseLamp(draft, rng, verge, block);
  }
}

/** One lamp at the family home's gate, and one at each place that needed a light to work by. */
function lightLonelySites(draft: IslandDraft, rng: Rng): void {
  const places = [draft.homeGateCorner, ...draft.sites.filter((site) => SITES_WITH_LAMPS.has(site.kind)).map((site) => draft.siteAnchors[site.id]!)];
  for (const place of places) {
    let nearest: GridPoint | null = null;
    forEachTileInCircle(place, 4, (x, y) => {
      const tile = { x, y };
      if (draft.canPlaceObject(x, y) && (!nearest || distance(tile, place) < distance(nearest, place))) nearest = tile;
    });
    if (nearest) raiseLamp(draft, rng, nearest, place);
  }
}

function raiseLamp(draft: IslandDraft, rng: Rng, tile: GridPoint, towards: GridPoint): void {
  draft.addSolidProp('lamppost', tile, false, {
    rotation: facingAngle(tile, towards), emitsLight: rng.chance(LIT_LAMP_CHANCE), variant: rng.int(0, 3),
  });
}

function placeSignposts(draft: IslandDraft, rng: Rng): void {
  for (const junction of draft.junctions) {
    let verge: GridPoint | null = null;
    forEachTileInCircle(junction, 2.5, (x, y) => {
      if (!verge && draft.canPlaceObject(x, y)) verge = { x, y };
    });
    if (verge) draft.addSolidProp('signpost', verge, false, { rotation: facingAngle(verge, junction), variant: rng.int(0, 3) });
  }
}

function placeOutdoorContainers(draft: IslandDraft, site: Site, rng: Rng): void {
  for (const { kind, lootTable, count } of OUTDOOR_CONTAINERS[site.kind] ?? []) {
    for (let i = 0; i < count; i++) {
      const tile = findOutdoorSpot(draft, rng, site.centre, site.radius);
      if (tile) placeContainerAt(draft, tile, site, kind, lootTable, rng.range(0, Math.PI * 2));
    }
  }
}

/** Tries random places across the whole island for a free tile of the given terrain. */
function findWildSpot(draft: IslandDraft, rng: Rng, on: Terrain): GridPoint | null {
  const attempts = 200;
  const searchRadius = 3;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const centre = { x: rng.int(0, draft.size - 1), y: rng.int(0, draft.size - 1) };
    const tile = draft.terrainAt(centre.x, centre.y) === on ? findOutdoorSpot(draft, rng, centre, searchRadius, on) : null;
    if (tile) return tile;
  }
  return null;
}

/** Abandoned vehicles pulled onto the verge, each with its trunk to search. */
function placeWrecks(draft: IslandDraft, rng: Rng): void {
  const start = draft.landmark('ferry_dock').centre;
  const roadTiles: GridPoint[] = [];
  forEachTile({ x: 1, y: 1, w: draft.size - 2, h: draft.size - 2 }, (x, y) => {
    if (draft.terrainAt(x, y) === Terrain.Road && distance({ x, y }, start) > DOCK_CLEARANCE) roadTiles.push({ x, y });
  });
  const wrecks: GridPoint[] = [];
  const spacing = 12;
  let carsLeft = WRECKED_CAR_COUNT;
  let trucksLeft = ABANDONED_TRUCK_COUNT;
  for (const roadTile of rng.shuffled(roadTiles)) {
    if (carsLeft + trucksLeft === 0) return;
    if (wrecks.some((wreck) => distance(wreck, roadTile) < spacing)) continue;
    const isTruck = trucksLeft > 0;
    if (!placeWreckBeside(draft, rng, roadTile, isTruck)) continue;
    wrecks.push(roadTile);
    if (isTruck) trucksLeft--;
    else carsLeft--;
  }
}

/** Pulls a vehicle onto the verge beside a road tile, if there is a clear line of ground. */
function placeWreckBeside(draft: IslandDraft, rng: Rng, roadTile: GridPoint, isTruck: boolean): boolean {
  for (const side of rng.shuffled(ORTHOGONAL_STEPS)) {
    const along = { x: Math.abs(side.y), y: Math.abs(side.x) };
    const line = Array.from({ length: VEHICLE_LINE_LENGTH }, (_, step) => ({
      x: roadTile.x + side.x + along.x * step, y: roadTile.y + side.y + along.y * step,
    }));
    const isRoadside = line.every((tile) => draft.canPlaceObject(tile.x, tile.y)
      && draft.reserved[draft.index(tile.x, tile.y)] === 0
      && draft.terrainAt(tile.x - side.x, tile.y - side.y) === Terrain.Road);
    if (!isRoadside) continue;
    parkVehicle(draft, rng, line, isTruck ? 'abandoned_truck' : 'wrecked_car');
    return true;
  }
  return false;
}

/** Adds the lost and the washed-up across the wilds until the island holds enough to search. */
function topUpContainers(draft: IslandDraft, rng: Rng): void {
  const minimumWildContainers = 6;
  const missing = Math.max(minimumWildContainers, WANTED_CONTAINER_COUNT - draft.containers().length);
  for (let i = 0; i < missing; i++) {
    const isBeachFind = i % 2 === 0;
    const tile = findWildSpot(draft, rng, isBeachFind ? Terrain.Beach : Terrain.Forest);
    if (!tile) continue;
    const site = nearestSite(draft, tile);
    const rotation = rng.range(0, Math.PI * 2);
    if (isBeachFind) placeContainerAt(draft, tile, site, 'washed_up_debris', rng.pick<LootTableId>(['shipwreck', 'fishing', 'junk']), rotation);
    else placeContainerAt(draft, tile, site, 'corpse', 'corpse', rotation);
  }
}
