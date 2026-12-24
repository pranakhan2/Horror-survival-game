/**
 * Decides where the island's creatures wait and where its last survivors hide.
 */
import { GridPoint, chebyshevDistance, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import type { MonsterKind } from '../content/ids';
import { Building, SiteKind, Terrain } from '../world/types';
import { doorstep } from './buildings';
import { IslandDraft, distanceToRect } from './draft';
import { innermostShrine } from './chapters';
import { markCorridor, traceMainRoad } from './mainRoad';
import { findReachableTiles } from './repair';
import { LAKE_NEIGHBOURHOOD } from './sites';

/** No creature starts closer than this to where the player arrives. */
export const SAFE_RADIUS_AROUND_START = 26;
/** Nor this close to the walls of the family home. */
export const SAFE_RADIUS_AROUND_HOME = 10;
/** Nor this close to the road from the pier through the town to the family home. */
export const SAFE_DISTANCE_FROM_MAIN_ROAD = 9;

const MINIMUM_MONSTERS = 92;
const MAXIMUM_MONSTERS = 114;
const MINIMUM_SURVIVORS = 8;
const MAXIMUM_SURVIVORS = 11;
/** Creatures of different groups start at least this far apart. */
const GROUP_SPACING = 4;

/** How strongly each kind is drawn to places; 0 means it never starts there. */
interface Habitat {
  terrain: Partial<Record<Terrain, number>>;
  /** Preferred sites, with how much likelier it is to start there than in the open. */
  sites: Partial<Record<SiteKind, number>>;
  /** Weight of tiles that belong to no site. */
  wilds: number;
}

const OPEN_LAND: Habitat['terrain'] = {
  [Terrain.Grass]: 1, [Terrain.Forest]: 0.7, [Terrain.Beach]: 0.8, [Terrain.Road]: 1, [Terrain.Path]: 1, [Terrain.Rock]: 0.5,
  [Terrain.Farmland]: 1, [Terrain.Marsh]: 0.3,
};

const HABITATS: Record<MonsterKind, Habitat> = {
  fogwalker: {
    terrain: OPEN_LAND, wilds: 0.5,
    sites: { village: 1.4, church: 1.5, farm: 1.2, fishing_camp: 2, shipwreck: 2, quarry: 1, cabin: 0.6, campsite: 0.8, radio_tower: 1 },
  },
  thrall: {
    terrain: OPEN_LAND, wilds: 0,
    sites: { ritual_site: 3, church: 3, cemetery: 1, standing_stones: 1.6, marsh_shrine: 3, lighthouse: 0.5 },
  },
  gaunt_hound: {
    terrain: { [Terrain.Forest]: 1, [Terrain.Grass]: 1, [Terrain.Farmland]: 1 }, wilds: 1,
    sites: { cemetery: 4, farm: 0.6, quarry: 0.6 },
  },
  mire_lurker: { terrain: { [Terrain.Marsh]: 1, [Terrain.ShallowWater]: 3 }, wilds: 1, sites: { marsh_shrine: 1.5 } },
  whisperer: {
    terrain: OPEN_LAND, wilds: 0,
    sites: { ritual_site: 2, standing_stones: 3, lighthouse: 3 },
  },
  tide_horror: { terrain: { [Terrain.Beach]: 1 }, wilds: 1, sites: { shipwreck: 3, lighthouse: 0.5 } },
  unraveled: { terrain: OPEN_LAND, wilds: 0, sites: { ritual_site: 1 } },
};

/** Places every monster and survivor on reachable ground. */
export function populateIsland(draft: IslandDraft, playerStart: GridPoint, home: Building, rng: Rng): void {
  const reachable = findReachableTiles(draft.blocked, draft.size, playerStart);
  placeMonsters(draft, reachable, playerStart, home, rng.fork('monsters'));
  placeSurvivors(draft, reachable, rng.fork('survivors'));
}

function placeMonsters(draft: IslandDraft, reachable: Uint8Array, playerStart: GridPoint, home: Building, rng: Rng): void {
  const mainRoad = traceMainRoad(draft, playerStart, draft.landmark('village').centre, doorstep(home)) ?? [];
  const corridor = markCorridor(draft.size, mainRoad, SAFE_DISTANCE_FROM_MAIN_ROAD);
  const hauntable: GridPoint[] = [];
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = { x, y };
      const index = draft.index(x, y);
      if (reachable[index] === 0 || corridor[index] === 1 || draft.buildingAt[index] !== -1) continue;
      if (distance(tile, playerStart) <= SAFE_RADIUS_AROUND_START) continue;
      if (distanceToRect(home.footprint, tile) <= SAFE_RADIUS_AROUND_HOME) continue;
      hauntable.push(tile);
    }
  }
  const lairMaps = new Map<MonsterKind, LairMap>();
  const chooseLair = (kind: MonsterKind): GridPoint | null => {
    const lairs = lairMaps.get(kind) ?? mapLairs(draft, hauntable, kind, playerStart);
    lairMaps.set(kind, lairs);
    return pickLair(draft, rng, lairs, hauntable);
  };
  const spawnGroup = (kind: MonsterKind, groupSize: number, near?: GridPoint): void => {
    const leader = near ?? chooseLair(kind);
    if (!leader) return;
    const pack = hauntable
      .filter((tile) => chebyshevDistance(tile, leader) <= 2 && !isTaken(draft, tile))
      .sort((a, b) => distance(a, leader) - distance(b, leader))
      .slice(0, groupSize);
    for (const tile of pack) {
      const siteId = draft.siteAt[draft.index(tile.x, tile.y)]!;
      draft.monsterSpawns.push({ kind, tile, siteId: siteId === -1 ? null : siteId });
    }
  };
  const spawnSeveral = (kind: MonsterKind, count: number): void => {
    for (let i = 0; i < count; i++) spawnGroup(kind, 1);
  };

  const totalWanted = rng.int(MINIMUM_MONSTERS, MAXIMUM_MONSTERS);
  spawnGroup('unraveled', 1, draft.siteAnchors[draft.landmark('ritual_site').id]);
  for (const guard of chapterGuards(draft)) {
    for (let i = 0; i < guard.count; i++) {
      const post = choosePost(draft, rng, hauntable, guard);
      if (post) spawnGroup(guard.kind, 1, post);
    }
  }
  spawnSeveral('tide_horror', rng.int(2, 3));
  spawnSeveral('whisperer', rng.int(7, 10));
  spawnSeveral('thrall', rng.int(12, 16));
  spawnSeveral('mire_lurker', rng.int(7, 10));
  const packCount = rng.int(5, 7);
  for (let pack = 0; pack < packCount; pack++) spawnGroup('gaunt_hound', rng.int(2, 3));
  spawnSeveral('fogwalker', totalWanted - draft.monsterSpawns.length);
}

function isTaken(draft: IslandDraft, tile: GridPoint): boolean {
  return draft.monsterSpawns.some((spawn) => spawn.tile.x === tile.x && spawn.tile.y === tile.y);
}

/** Creatures posted at the four chapter locations, whatever else roams the island. */
interface ChapterGuard {
  kind: MonsterKind;
  count: number;
  centre: GridPoint;
  /** How far from the centre they may stand. */
  reach: number;
  terrain?: readonly Terrain[];
  /** Prefer the tiles nearest the sea. */
  isByTheSea?: boolean;
}

function chapterGuards(draft: IslandDraft): ChapterGuard[] {
  const cemetery = draft.landmark('cemetery');
  const lighthouse = draft.landmark('lighthouse');
  const wreck = draft.landmark('shipwreck');
  const innerShrine = innermostShrine(draft);
  const marshReach = 30;
  return [
    { kind: 'gaunt_hound', count: 4, centre: cemetery.centre, reach: cemetery.radius + 2 },
    { kind: 'tide_horror', count: 1, centre: lighthouse.centre, reach: 20, isByTheSea: true },
    { kind: 'fogwalker', count: 5, centre: wreck.centre, reach: wreck.radius + 6 },
    { kind: 'mire_lurker', count: 6, centre: innerShrine.centre, reach: marshReach, terrain: [Terrain.Marsh, Terrain.ShallowWater] },
    { kind: 'whisperer', count: 1, centre: innerShrine.centre, reach: innerShrine.radius + 3 },
  ];
}

function choosePost(draft: IslandDraft, rng: Rng, hauntable: readonly GridPoint[], guard: ChapterGuard): GridPoint | null {
  const nearby = hauntable.filter((tile) => distance(tile, guard.centre) <= guard.reach && !isTaken(draft, tile)
    && (!guard.terrain || guard.terrain.includes(draft.terrainAt(tile.x, tile.y))));
  if (nearby.length === 0) return null;
  if (!guard.isByTheSea) return rng.pick(nearby);
  const fromSea = (tile: GridPoint): number => draft.coastDistance[draft.index(tile.x, tile.y)]!;
  const shoreline = Math.min(...nearby.map(fromSea));
  return rng.pick(nearby.filter((tile) => fromSea(tile) <= shoreline + 1));
}

/** Every tile a kind of creature may start on, with running totals of their weights for quick random draws. */
interface LairMap {
  tiles: GridPoint[];
  cumulativeWeights: number[];
}

function mapLairs(draft: IslandDraft, hauntable: readonly GridPoint[], kind: MonsterKind, playerStart: GridPoint): LairMap {
  const lairs: LairMap = { tiles: [], cumulativeWeights: [] };
  let total = 0;
  for (const tile of hauntable) {
    const weight = habitatWeight(draft, HABITATS[kind], tile) * remotenessWeight(kind, tile, playerStart, draft.lakeCentre);
    if (weight <= 0) continue;
    total += weight;
    lairs.tiles.push(tile);
    lairs.cumulativeWeights.push(total);
  }
  return lairs;
}

/** Draws a lair that leaves other groups some room, falling back to any uncrowded tile. */
function pickLair(draft: IslandDraft, rng: Rng, lairs: LairMap, hauntable: readonly GridPoint[]): GridPoint | null {
  const isCrowded = (tile: GridPoint): boolean =>
    draft.monsterSpawns.some((spawn) => chebyshevDistance(spawn.tile, tile) < GROUP_SPACING);
  const attempts = 30;
  for (let attempt = 0; attempt < attempts && lairs.tiles.length > 0; attempt++) {
    const tile = drawWeighted(rng, lairs);
    if (!isCrowded(tile)) return tile;
  }
  const uncrowded = hauntable.filter((tile) => !isCrowded(tile));
  return uncrowded.length > 0 ? rng.pick(uncrowded) : null;
}

function drawWeighted(rng: Rng, { tiles, cumulativeWeights }: LairMap): GridPoint {
  const roll = rng.next() * cumulativeWeights[cumulativeWeights.length - 1]!;
  let low = 0;
  let high = tiles.length - 1;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (cumulativeWeights[middle]! > roll) high = middle;
    else low = middle + 1;
  }
  return tiles[low]!;
}

function habitatWeight(draft: IslandDraft, habitat: Habitat, tile: GridPoint): number {
  const index = draft.index(tile.x, tile.y);
  const terrain: Terrain = draft.terrain[index]!;
  const terrainWeight = habitat.terrain[terrain] ?? 0;
  const siteId = draft.siteAt[index]!;
  if (siteId === -1) return terrainWeight * habitat.wilds;
  const site = draft.sites[siteId]!;
  return terrainWeight * (habitat.sites[site.kind] ?? habitat.wilds * 0.5) * (0.4 + site.danger);
}

/** The great shapes on the shore keep to the far beaches of the open sea. */
function remotenessWeight(kind: MonsterKind, tile: GridPoint, playerStart: GridPoint, lakeCentre: GridPoint): number {
  const remoteDistance = 90;
  if (kind !== 'tide_horror') return 1;
  const isBesideLake = distance(tile, lakeCentre) < LAKE_NEIGHBOURHOOD;
  return !isBesideLake && distance(tile, playerStart) > remoteDistance ? 1 : 0;
}

/** Hides people in unlocked buildings and camps, one to a site, always including the village. */
function placeSurvivors(draft: IslandDraft, reachable: Uint8Array, rng: Rng): void {
  const wantedCount = rng.int(MINIMUM_SURVIVORS, MAXIMUM_SURVIVORS);
  const village = draft.landmark('village');
  const others = draft.sites.filter((site) => site !== village && site.kind !== 'ritual_site' && site.kind !== 'family_home');
  // Prefer sites with a roof to hide under.
  const hasShelter = (siteId: number): boolean => draft.buildings.some((building) => building.siteId === siteId && building.keyItem === null);
  const ordered = rng.shuffled(others).sort((a, b) => Number(hasShelter(b.id)) - Number(hasShelter(a.id)));
  for (const site of [village, ...ordered]) {
    if (draft.survivorSpawns.length >= wantedCount) return;
    const shelters = rng.shuffled(draft.buildings.filter((building) => building.siteId === site.id && building.keyItem === null));
    const hidingPlace = shelters.map((building) => chooseFloorTile(draft, building, reachable, rng)).find((tile) => tile !== null)
      ?? chooseCampTile(draft, site.id, reachable, rng);
    if (!hidingPlace) continue;
    const buildingId = draft.buildingAt[draft.index(hidingPlace.x, hidingPlace.y)]!;
    draft.survivorSpawns.push({ tile: hidingPlace, siteId: site.id, buildingId: buildingId === -1 ? null : buildingId });
  }
}

/** A free floor tile as far from the door as possible. */
function chooseFloorTile(draft: IslandDraft, building: Building, reachable: Uint8Array, rng: Rng): GridPoint | null {
  const { x, y, w, h } = building.footprint;
  const free: GridPoint[] = [];
  for (let row = y + 1; row < y + h - 1; row++) {
    for (let column = x + 1; column < x + w - 1; column++) {
      if (reachable[draft.index(column, row)] === 1) free.push({ x: column, y: row });
    }
  }
  const furthestFirst = rng.shuffled(free).sort((a, b) => distance(b, building.door) - distance(a, building.door));
  return furthestFirst[0] ?? null;
}

function chooseCampTile(draft: IslandDraft, siteId: number, reachable: Uint8Array, rng: Rng): GridPoint | null {
  const site = draft.sites[siteId]!;
  const free: GridPoint[] = [];
  for (let y = site.centre.y - site.radius; y <= site.centre.y + site.radius; y++) {
    for (let x = site.centre.x - site.radius; x <= site.centre.x + site.radius; x++) {
      const index = draft.index(x, y);
      const isUsable = draft.contains(x, y) && reachable[index] === 1 && draft.siteAt[index] === siteId;
      if (isUsable && draft.buildingAt[index] === -1 && !isTaken(draft, { x, y })) free.push({ x, y });
    }
  }
  return free.length > 0 ? rng.pick(free) : null;
}
