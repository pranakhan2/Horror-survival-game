/**
 * Dresses each site once roads and buildings stand: fences and walls with gates where
 * roads pass, graves, lampposts, wrecks, boats, camp clutter, and the outdoor containers.
 */
import { GridPoint, distance, facingAngle } from '../core/grid';
import type { Rng } from '../core/rng';
import type { LootTableId } from '../content/ids';
import { ContainerKind, PropKind, Site, SiteKind, Terrain } from '../world/types';
import { IslandDraft, ORTHOGONAL_STEPS, forEachTile, forEachTileInCircle, rectAround } from './draft';
import { Enclosure } from './layouts';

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
const WANTED_CONTAINER_COUNT = 98;
const WRECKED_CAR_COUNT = 6;
const ABANDONED_TRUCK_COUNT = 2;
const STREET_LAMP_SPACING = 7;
/** No wrecks this close to the pier: the player's own car needs the room. */
const DOCK_CLEARANCE = 8;
/** Fraction of a full segment that closes an enclosure's corner diagonally. */
const CORNER_SEGMENT_SCALE = 0.8;

/** Adds all man-made and uncanny clutter, then the outdoor containers. */
export function dressSites(draft: IslandDraft, enclosures: readonly Enclosure[], rng: Rng): void {
  for (const enclosure of enclosures) raiseBarrier(draft, enclosure, rng);
  for (const site of draft.sites) dressSite(draft, site, rng.fork(`dress ${site.id}`));
  placeStreetLamps(draft, rng);
  placeSignposts(draft, rng);
  for (const site of draft.sites) placeOutdoorContainers(draft, site, rng.fork(`containers ${site.id}`));
  placeWrecks(draft, rng.fork('wrecks'));
  topUpContainers(draft, rng.fork('extra containers'));
}

function dressSite(draft: IslandDraft, site: Site, rng: Rng): void {
  const scatter = (kind: PropKind, count: number, reach: number, options: ScatterOptions = {}): void =>
    scatterProps(draft, rng, site.centre, kind, count, reach, options);
  switch (site.kind) {
    case 'ferry_dock':
      scatter('fishing_nets', 2, 9);
      scatter('rowboat', 1, 11, { solid: true, on: Terrain.Beach });
      break;
    case 'village':
      scatter('bench', 2, 12, { solid: true });
      scatter('woodpile', 4, 16, { solid: true });
      scatter('cart', 1, 14, { solid: true });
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
      scatter('stump', 4, 7);
      break;
    case 'quarry':
      scatter('boulder', 14, 10, { solid: true, opaque: true });
      scatter('rock', 16, 10);
      scatter('cart', 2, 7, { solid: true });
      break;
    case 'fishing_camp':
      scatter('rowboat', 3, 11, { solid: true, on: Terrain.Beach });
      scatter('fishing_nets', 4, 9);
      break;
    case 'shipwreck':
      scatter('fishing_nets', 2, 8);
      scatter('bones', 3, 8);
      scatter('rowboat', 1, 9, { solid: true, on: Terrain.Beach });
      break;
    case 'campsite':
      scatter('fallen_log', 2, 4);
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
  for (const tile of rng.shuffled(candidates).slice(0, count)) {
    const appearance = {
      rotation: rng.range(0, Math.PI * 2), variant: rng.int(0, 3), scale: rng.range(0.88, 1.12), emitsLight: options.emitsLight,
    };
    if (options.solid) draft.addSolidProp(kind, tile, options.opaque ?? false, appearance);
    else draft.addPropOnTile(kind, tile, appearance);
  }
}

/** Runs a fence or wall round an outline, leaving gates wherever a road or path crosses it. */
function raiseBarrier(draft: IslandDraft, enclosure: Enclosure, rng: Rng): void {
  const { outline, barrier } = enclosure;
  const right = outline.x + outline.w - 1;
  const bottom = outline.y + outline.h - 1;
  const isOpaque = barrier === 'stone_wall';
  /** Now and then a length has fallen down. */
  const collapseChance = 0.05;
  forEachTile(outline, (x, y) => {
    const isOnSide = x === outline.x || x === right;
    const isOnTopOrBottom = y === outline.y || y === bottom;
    if (!isOnSide && !isOnTopOrBottom) return;
    if (!draft.canPlaceObject(x, y) || rng.chance(collapseChance)) return;
    if (draft.coastDistance[draft.index(x, y)]! < 2) return;
    const variant = rng.int(0, 3);
    if (isOnSide && isOnTopOrBottom) {
      // Corners are closed by one diagonal segment joining the two runs.
      const inwardX = x === outline.x ? 0.25 : -0.25;
      const inwardY = y === outline.y ? 0.25 : -0.25;
      const rotation = inwardX * inwardY > 0 ? Math.PI / 4 : -Math.PI / 4;
      draft.addProp(barrier, x + 0.5 + inwardX, y + 0.5 + inwardY, { rotation, scale: CORNER_SEGMENT_SCALE, variant });
      draft.block(x, y, isOpaque);
    } else {
      draft.addSolidProp(barrier, { x, y }, isOpaque, { rotation: isOnSide ? Math.PI / 2 : 0, variant });
    }
  });
}

/** Rows of old graves, with room to walk between them. */
function digGraves(draft: IslandDraft, site: Site, rng: Rng): void {
  const plot = rectAround(site.centre, 11, 9);
  for (let y = plot.y; y < plot.y + plot.h; y += 2) {
    for (let x = plot.x; x < plot.x + plot.w; x += 2) {
      const isUncleGrave = draft.interactables.some((spot) => distance(spot.tile, { x, y }) < 2);
      if (isUncleGrave || !draft.canPlaceObject(x, y) || rng.chance(0.2)) continue;
      const kind: PropKind = rng.chance(0.7) ? 'gravestone' : 'cross_grave';
      draft.addSolidProp(kind, { x, y }, false, { rotation: rng.range(-0.12, 0.12), variant: rng.int(0, 3) });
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

/** Lamps along the village streets and the dock road, spaced out on the verge. */
function placeStreetLamps(draft: IslandDraft, rng: Rng): void {
  const litSites = [draft.landmark('village'), draft.landmark('ferry_dock')];
  const lamps: GridPoint[] = [];
  /** Most lamps still work. */
  const litChance = 0.7;
  for (const site of litSites) {
    forEachTileInCircle(site.centre, site.radius, (x, y) => {
      if (!draft.canPlaceObject(x, y)) return;
      const roadside = ORTHOGONAL_STEPS.find((step) => draft.terrainAt(x + step.x, y + step.y) === Terrain.Road);
      if (!roadside || lamps.some((lamp) => distance(lamp, { x, y }) < STREET_LAMP_SPACING)) return;
      lamps.push({ x, y });
      draft.addSolidProp('lamppost', { x, y }, false, {
        rotation: facingAngle({ x: 0, y: 0 }, roadside), emitsLight: rng.chance(litChance), variant: rng.int(0, 3),
      });
    });
  }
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
      if (tile) addOutdoorContainer(draft, rng, tile, site, kind, lootTable);
    }
  }
}

function addOutdoorContainer(
  draft: IslandDraft, rng: Rng, tile: GridPoint, site: Site, kind: ContainerKind, lootTable: LootTableId,
): void {
  draft.addContainer({
    kind, lootTable, tile, siteId: site.id, buildingId: null, rotation: rng.range(0, Math.PI * 2),
    richness: site.danger, lock: null, guaranteed: [],
  });
  keepSurroundingsClear(draft, tile);
}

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

/** Vehicles fill three tiles (cars) or four (trucks) in a line; the trunk is the tile behind. */
function placeWreckBeside(draft: IslandDraft, rng: Rng, roadTile: GridPoint, isTruck: boolean): boolean {
  const length = isTruck ? 4 : 3;
  for (const side of rng.shuffled(ORTHOGONAL_STEPS)) {
    const along = { x: Math.abs(side.y), y: Math.abs(side.x) };
    const line = Array.from({ length: length + 1 }, (_, step) => ({
      x: roadTile.x + side.x + along.x * step, y: roadTile.y + side.y + along.y * step,
    }));
    const isRoadside = line.every((tile) => draft.canPlaceObject(tile.x, tile.y)
      && draft.reserved[draft.index(tile.x, tile.y)] === 0
      && draft.terrainAt(tile.x - side.x, tile.y - side.y) === Terrain.Road);
    if (!isRoadside) continue;
    const trunkTile = line[length]!;
    const body = line.slice(0, length);
    const rotation = facingAngle(trunkTile, body[0]!);
    const middle = (length - 1) / 2;
    draft.addProp(
      isTruck ? 'abandoned_truck' : 'wrecked_car',
      body[0]!.x + along.x * middle + 0.5, body[0]!.y + along.y * middle + 0.5,
      { rotation: rotation + rng.range(-0.06, 0.06), variant: rng.int(0, 3) },
    );
    for (const tile of body) draft.block(tile.x, tile.y, true);
    const site = nearestSite(draft, trunkTile);
    draft.addContainer({
      kind: isTruck ? 'crate' : 'car_trunk', lootTable: 'vehicle', tile: trunkTile, siteId: site.id, buildingId: null, rotation,
      richness: site.danger, lock: null, guaranteed: [],
    });
    keepSurroundingsClear(draft, trunkTile);
    return true;
  }
  return false;
}

function nearestSite(draft: IslandDraft, tile: GridPoint): Site {
  return draft.sites.reduce((best, site) => (distance(site.centre, tile) < distance(best.centre, tile) ? site : best));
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
    if (isBeachFind) addOutdoorContainer(draft, rng, tile, site, 'washed_up_debris', rng.pick<LootTableId>(['shipwreck', 'fishing', 'junk']));
    else addOutdoorContainer(draft, rng, tile, site, 'corpse', 'corpse');
  }
}
