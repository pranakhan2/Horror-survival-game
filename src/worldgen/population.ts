/**
 * Decides where the island's creatures wait and where its last survivors hide.
 */
import { GridPoint, chebyshevDistance, distance } from '../core/grid';
import type { Rng } from '../core/rng';
import type { MonsterKind } from '../content/ids';
import { Building, SiteKind, Terrain } from '../world/types';
import { IslandDraft, distanceToRect } from './draft';
import { findReachableTiles } from './repair';

/** No creature starts closer than this to where the player arrives. */
export const SAFE_RADIUS_AROUND_START = 22;
/** Nor this close to the walls of the family home. */
export const SAFE_RADIUS_AROUND_HOME = 8;

const MINIMUM_MONSTERS = 50;
const MAXIMUM_MONSTERS = 66;
const MINIMUM_SURVIVORS = 7;
const MAXIMUM_SURVIVORS = 10;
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
  const hauntable: GridPoint[] = [];
  for (let y = 0; y < draft.size; y++) {
    for (let x = 0; x < draft.size; x++) {
      const tile = { x, y };
      const index = draft.index(x, y);
      if (reachable[index] === 0 || draft.buildingAt[index] !== -1) continue;
      if (distance(tile, playerStart) <= SAFE_RADIUS_AROUND_START) continue;
      if (distanceToRect(home.footprint, tile) <= SAFE_RADIUS_AROUND_HOME) continue;
      hauntable.push(tile);
    }
  }
  const spawnGroup = (kind: MonsterKind, groupSize: number, near?: GridPoint): void => {
    const leader = near ?? chooseLair(draft, rng, hauntable, kind, playerStart);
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
  spawnSeveral('tide_horror', rng.int(2, 3));
  spawnSeveral('whisperer', rng.int(5, 7));
  spawnSeveral('thrall', rng.int(8, 11));
  spawnSeveral('mire_lurker', rng.int(6, 9));
  const packCount = rng.int(4, 5);
  for (let pack = 0; pack < packCount; pack++) spawnGroup('gaunt_hound', rng.int(2, 3));
  spawnSeveral('fogwalker', totalWanted - draft.monsterSpawns.length);
}

function isTaken(draft: IslandDraft, tile: GridPoint): boolean {
  return draft.monsterSpawns.some((spawn) => spawn.tile.x === tile.x && spawn.tile.y === tile.y);
}

/** Picks a starting tile that suits the creature, favouring dangerous places and leaving others some room. */
function chooseLair(
  draft: IslandDraft, rng: Rng, hauntable: readonly GridPoint[], kind: MonsterKind, playerStart: GridPoint,
): GridPoint | null {
  const habitat = HABITATS[kind];
  const isCrowded = (tile: GridPoint): boolean =>
    draft.monsterSpawns.some((spawn) => chebyshevDistance(spawn.tile, tile) < GROUP_SPACING);
  const weighted: { tile: GridPoint; weight: number }[] = [];
  for (const tile of hauntable) {
    const weight = habitatWeight(draft, habitat, tile) * remotenessWeight(kind, tile, playerStart);
    if (weight > 0) weighted.push({ tile, weight });
  }
  const attempts = 30;
  for (let attempt = 0; attempt < attempts && weighted.length > 0; attempt++) {
    const { tile } = rng.pickWeighted(weighted, (entry) => entry.weight);
    if (!isCrowded(tile)) return tile;
  }
  const uncrowded = hauntable.filter((tile) => !isCrowded(tile));
  return uncrowded.length > 0 ? rng.pick(uncrowded) : null;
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

/** The great shapes on the shore keep to the far beaches. */
function remotenessWeight(kind: MonsterKind, tile: GridPoint, playerStart: GridPoint): number {
  const remoteDistance = 60;
  if (kind !== 'tide_horror') return 1;
  return distance(tile, playerStart) > remoteDistance ? 1 : 0;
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
