/**
 * Checks a finished island against everything the game relies on. Generation uses it to
 * reject a bad attempt; the tests use it to prove that the rules hold.
 */
import { GridPoint, distance, tileIndex } from '../core/grid';
import type { ItemId } from '../content/ids';
import { liesInItsSite } from '../world/siteBounds';
import { ContainerSpot, DeviceSpot, IslandData, NoteSpot, SiteKind, Terrain } from '../world/types';
import { doorstep } from './buildings';
import { distanceToRect, forEachTile } from './draft';
import { BUILD_PLOT_COUNT, RUNE_STONE_COUNT } from './layouts';
import { markCorridor, traceMainRoad } from './mainRoad';
import { SAFE_DISTANCE_FROM_MAIN_ROAD, SAFE_RADIUS_AROUND_HOME, SAFE_RADIUS_AROUND_START } from './population';
import { findReachableTiles, hasReachableNeighbour } from './repair';
import { MAXIMUM_PROPS } from './scenery';
import { JOURNAL_PAGE_COUNT, RADIO_SUPPLIES } from './secrets';
import { MARSH_SHRINE_COUNT } from './sites';
import { FEWEST_VILLAGE_HOUSES } from './town';
import { CHAPTER_COUNT, checkChapters } from './validateChapters';
import { checkCurios, checkRooms } from './validateRooms';
import { checkSolidity, checkStreets } from './validateStreets';

/** Deep water every map edge must have, in tiles. */
const REQUIRED_OCEAN_MARGIN = 8;

interface CountRange {
  minimum: number;
  maximum: number;
}

const CONTAINER_RANGE: CountRange = { minimum: 220, maximum: 270 };
const NOTE_RANGE: CountRange = { minimum: 80, maximum: 125 };
const MONSTER_RANGE: CountRange = { minimum: 85, maximum: 120 };
const SURVIVOR_RANGE: CountRange = { minimum: 8, maximum: 11 };
const HOUSE_RANGE: CountRange = { minimum: FEWEST_VILLAGE_HOUSES, maximum: 12 };
/** Everything beyond the nine landmarks. */
const OPTIONAL_SITE_RANGE: CountRange = { minimum: 15, maximum: 21 };
const PROP_RANGE: CountRange = { minimum: 0, maximum: MAXIMUM_PROPS };
/** Code locks: the crypt chest, the wreck's safe, and two or three household safes. */
const CODE_LOCK_RANGE: CountRange = { minimum: 4, maximum: 5 };
const LANDMARK_COUNT = 9;

const DEVICE_COUNTS: Partial<Record<DeviceSpot['kind'], number>> = {
  generator: 2, radio_transmitter: 1, lighthouse_lamp: 1, rune_stone: RUNE_STONE_COUNT, ritual_altar: 1, uncle_desk: 1,
  ferry_ramp: 1, grave: 1, shrine: MARSH_SHRINE_COUNT,
};

/** Of each part for a radio set. The set takes six; the rest allows for a mistake. */
const FEWEST_RADIO_SUPPLIES = 8;

/** Minimum and maximum of each story item across all containers. */
const GUARANTEED_COUNTS: Partial<Record<ItemId, CountRange>> = {
  ritual_fragment: { minimum: CHAPTER_COUNT, maximum: CHAPTER_COUNT },
  journal_page: { minimum: JOURNAL_PAGE_COUNT, maximum: JOURNAL_PAGE_COUNT },
  church_key: { minimum: 1, maximum: 1 },
  lighthouse_key: { minimum: 1, maximum: 1 },
  cellar_key: { minimum: 1, maximum: 1 },
  radio_part: { minimum: 1, maximum: 1 },
  fuse: { minimum: 3, maximum: 4 },
  fuel_can: { minimum: 3, maximum: 4 },
};

/** Lists every broken rule in plain words. An empty list means the island is playable. */
export function findIslandProblems(island: IslandData): string[] {
  const reachable = findReachableTiles(island.blocked, island.size, island.playerStart);
  return [
    ...checkMapEdge(island),
    ...checkCounts(island),
    ...checkLandmarks(island),
    ...checkBuildings(island),
    ...checkReachability(island, reachable),
    ...checkRoadNetwork(island),
    ...checkStreets(island, reachable),
    ...checkSolidity(island),
    ...checkSpawns(island, reachable),
    ...checkStoryItems(island),
    ...checkRadioSupplies(island),
    ...checkStrays(island),
    ...checkChapters(island),
    ...checkRooms(island),
    ...checkCurios(island),
    ...checkSafes(island),
  ];
}

function containersOf(island: IslandData): ContainerSpot[] {
  return island.interactables.filter((spot): spot is ContainerSpot => spot.type === 'container');
}

function checkRange(label: string, count: number, range: CountRange): string[] {
  const isInRange = count >= range.minimum && count <= range.maximum;
  return isInRange ? [] : [`${label}: ${count} is outside ${range.minimum}..${range.maximum}`];
}

function checkMapEdge(island: IslandData): string[] {
  for (let y = 0; y < island.size; y++) {
    for (let x = 0; x < island.size; x++) {
      const edgeDistance = Math.min(x, y, island.size - 1 - x, island.size - 1 - y);
      if (edgeDistance < REQUIRED_OCEAN_MARGIN && island.terrain[tileIndex(island.size, x, y)] !== Terrain.DeepWater) {
        return [`map edge is not deep water at ${x},${y}`];
      }
    }
  }
  return [];
}

function checkCounts(island: IslandData): string[] {
  const villageHouses = island.buildings.filter((building) =>
    building.kind === 'house' && building.siteId === island.landmarks.village);
  const problems = [
    ...checkRange('containers', containersOf(island).length, CONTAINER_RANGE),
    ...checkRange('notes', island.interactables.filter((spot) => spot.type === 'note').length, NOTE_RANGE),
    ...checkRange('props', island.props.length, PROP_RANGE),
    ...checkRange('monsters', island.monsterSpawns.length, MONSTER_RANGE),
    ...checkRange('survivors', island.survivorSpawns.length, SURVIVOR_RANGE),
    ...checkRange('village houses', villageHouses.length, HOUSE_RANGE),
    ...checkRange('optional sites', island.sites.length - LANDMARK_COUNT, OPTIONAL_SITE_RANGE),
    ...checkRange('build plots', island.buildPlots.length, { minimum: BUILD_PLOT_COUNT, maximum: BUILD_PLOT_COUNT }),
  ];
  for (const [kind, expected] of Object.entries(DEVICE_COUNTS)) {
    const count = island.interactables.filter((spot) => spot.type === 'device' && spot.kind === kind).length;
    if (count !== expected) problems.push(`device ${kind}: found ${count}, expected ${expected}`);
  }
  return problems;
}

function checkLandmarks(island: IslandData): string[] {
  const { landmarks } = island;
  const expected: [number, SiteKind][] = [
    [landmarks.ferryDock, 'ferry_dock'], [landmarks.village, 'village'], [landmarks.familyHome, 'family_home'],
    [landmarks.church, 'church'], [landmarks.cemetery, 'cemetery'], [landmarks.lighthouse, 'lighthouse'],
    [landmarks.ritualSite, 'ritual_site'], [landmarks.standingStones, 'standing_stones'], [landmarks.radioTower, 'radio_tower'],
  ];
  const wrong = expected.filter(([siteId, kind]) => island.sites[siteId]?.kind !== kind).map(([, kind]) => `landmark ${kind} is missing`);
  const requiredBuildings = ['shop', 'tavern', 'church', 'lighthouse', 'radio_station', 'ferry_office'] as const;
  const missing = requiredBuildings.filter((kind) => !island.buildings.some((building) => building.kind === kind));
  if (island.buildings[island.familyHomeBuildingId]?.kind !== 'family_home') wrong.push('family home building is missing');
  return [...wrong, ...missing.map((kind) => `building ${kind} is missing`)];
}

function checkBuildings(island: IslandData): string[] {
  const problems: string[] = [];
  for (const building of island.buildings) {
    const { x: left, y: top, w, h } = building.footprint;
    forEachTile(building.footprint, (x, y) => {
      const tile = tileIndex(island.size, x, y);
      const isDoor = x === building.door.x && y === building.door.y;
      const isRing = x === left || y === top || x === left + w - 1 || y === top + h - 1;
      if (island.buildingAt[tile] !== building.id) problems.push(`building ${building.id} does not own ${x},${y}`);
      if (isDoor && island.blocked[tile] === 1) problems.push(`door of building ${building.id} is blocked`);
      if (isRing && !isDoor && island.blocked[tile] === 0) problems.push(`wall of building ${building.id} is open at ${x},${y}`);
      if (!isRing && island.terrain[tile] !== Terrain.Floor) problems.push(`building ${building.id} lacks floor at ${x},${y}`);
    });
    if (w < 5 || h < 5) problems.push(`building ${building.id} is too small`);
  }
  return problems;
}

function checkReachability(island: IslandData, reachable: Uint8Array): string[] {
  const problems: string[] = [];
  const canStandAt = (tile: GridPoint): boolean => reachable[tileIndex(island.size, tile.x, tile.y)] === 1;
  for (const building of island.buildings) {
    if (!canStandAt(building.door) || !canStandAt(doorstep(building))) problems.push(`door of building ${building.id} is unreachable`);
  }
  for (const spot of island.interactables) {
    if (island.blocked[tileIndex(island.size, spot.tile.x, spot.tile.y)] === 0) problems.push(`interactable ${spot.id} does not block its tile`);
    if (!hasReachableNeighbour(reachable, island.size, spot.tile)) problems.push(`interactable ${spot.id} (${spot.type}) is unreachable`);
  }
  for (const plot of island.buildPlots) {
    forEachTile({ ...plot.tile, w: 2, h: 2 }, (x, y) => {
      if (!canStandAt({ x, y })) problems.push(`build plot ${plot.id} is not walkable at ${x},${y}`);
    });
  }
  for (const site of island.sites) {
    const isReached = island.siteAt.some((siteId, tile) => siteId === site.id && reachable[tile] === 1);
    if (!isReached) problems.push(`site ${site.kind} is unreachable`);
  }
  return problems;
}

/** Every doorstep must be joined to the pier by an unbroken line of road, path or planks. */
function checkRoadNetwork(island: IslandData): string[] {
  const offRoad = island.terrain.map((terrain, tile) => {
    const isRoute = terrain === Terrain.Road || terrain === Terrain.Path || terrain === Terrain.Planks
      || terrain === Terrain.Pavement;
    return isRoute && island.blocked[tile] === 0 ? 0 : 1;
  });
  const onNetwork = findReachableTiles(offRoad, island.size, island.playerStart);
  return island.buildings
    .filter((building) => {
      const { x, y } = doorstep(building);
      return onNetwork[tileIndex(island.size, x, y)] === 0;
    })
    .map((building) => `no road or path joins the ${building.kind} (building ${building.id}) to the dock`);
}

function checkSpawns(island: IslandData, reachable: Uint8Array): string[] {
  const problems: string[] = [];
  const home = island.buildings[island.familyHomeBuildingId];
  for (const spawn of [...island.monsterSpawns, ...island.survivorSpawns]) {
    if (reachable[tileIndex(island.size, spawn.tile.x, spawn.tile.y)] === 0) problems.push(`spawn at ${spawn.tile.x},${spawn.tile.y} is unreachable`);
  }
  for (const { kind, tile } of island.monsterSpawns) {
    if (distance(tile, island.playerStart) < SAFE_RADIUS_AROUND_START) problems.push(`${kind} is too close to the dock`);
    if (home && distanceToRect(home.footprint, tile) < SAFE_RADIUS_AROUND_HOME) problems.push(`${kind} is too close to the family home`);
  }
  const corridor = mainRoadCorridor(island);
  if (!corridor) problems.push('the road from the dock to the family home is broken');
  for (const { kind, tile } of island.monsterSpawns) {
    if (corridor?.[tileIndex(island.size, tile.x, tile.y)] === 1) problems.push(`${kind} is too close to the main road`);
  }
  const { ritualSite, village } = island.landmarks;
  const leaders = island.monsterSpawns.filter((spawn) => spawn.kind === 'unraveled');
  if (leaders.length !== 1 || leaders[0]!.siteId !== ritualSite) problems.push('there must be one unraveled, at the ritual site');
  if (!island.survivorSpawns.some((spawn) => spawn.siteId === village)) problems.push('no survivor in the village');
  if (island.survivorSpawns.some((spawn) => spawn.siteId === ritualSite)) problems.push('a survivor is at the ritual site');
  return problems;
}

/** The strip along the first evening's walk that must stay free of creatures, or null when the road is broken. */
function mainRoadCorridor(island: IslandData): Uint8Array | null {
  const home = island.buildings[island.familyHomeBuildingId];
  const village = island.sites[island.landmarks.village];
  const route = home && village && traceMainRoad(island, island.playerStart, village.centre, doorstep(home));
  return route ? markCorridor(island.size, route, SAFE_DISTANCE_FROM_MAIN_ROAD) : null;
}

function checkStoryItems(island: IslandData): string[] {
  const problems: string[] = [];
  const containers = containersOf(island);
  for (const [item, range] of Object.entries(GUARANTEED_COUNTS)) {
    const count = containers.flatMap((spot) => spot.guaranteed)
      .filter((entry) => entry.item === item)
      .reduce((total, entry) => total + entry.quantity, 0);
    problems.push(...checkRange(item, count, range));
  }
  return [...problems, ...findUnobtainableItems(island)];
}

/** A radio set must be within everyone's means, and whoever is told to try the radio station and the shop must find parts there. */
function checkRadioSupplies(island: IslandData): string[] {
  const countOf = (item: ItemId, accept: (spot: ContainerSpot) => boolean): number => containersOf(island).filter(accept)
    .flatMap((spot) => spot.guaranteed).filter((entry) => entry.item === item)
    .reduce((total, entry) => total + entry.quantity, 0);
  const isInShop = (spot: ContainerSpot): boolean => spot.buildingId !== null && island.buildings[spot.buildingId]?.kind === 'shop';
  return RADIO_SUPPLIES.flatMap(({ item, atRadioTower, inShop }) => [
    ...(countOf(item, () => true) < FEWEST_RADIO_SUPPLIES ? [`too little ${item} on the island`] : []),
    ...(countOf(item, (spot) => spot.siteId === island.landmarks.radioTower) < atRadioTower ? [`too little ${item} at the radio tower`] : []),
    ...(countOf(item, isInShop) < inShop ? [`too little ${item} in the shop`] : []),
  ]);
}

/** Quests mark the site a thing belongs to, so whatever they send the player after must lie inside it. */
function checkStrays(island: IslandData): string[] {
  const strayItems = containersOf(island).filter((spot) => spot.guaranteed.length > 0 && !liesInItsSite(island.sites, spot))
    .flatMap((spot) => spot.guaranteed.map((entry) => `${entry.item} in container ${spot.id} lies outside its site`));
  const strayClues = containersOf(island).filter((spot) => spot.guaranteed.some((entry) => entry.item === 'ritual_fragment'))
    .flatMap((spot) => cluesFor(island, spot)).filter((note) => !liesInItsSite(island.sites, note))
    .map((note) => `clue ${note.id} lies outside its site`);
  return [...strayItems, ...strayClues];
}

/**
 * Plays the key hunt through: starting with only the family home key and never forcing a
 * lock, can every guaranteed item be collected? Code locks open once every clue has been read,
 * and the story is trusted to open its own doors; validateRooms.ts checks that nothing it needs first is behind them.
 */
function findUnobtainableItems(island: IslandData): string[] {
  const heldKeys = new Set<ItemId>(['family_home_key']);
  let waiting = containersOf(island).filter((spot) => spot.guaranteed.length > 0);
  for (;;) {
    const reachable = findReachableTiles(blockLockedDoors(island, heldKeys), island.size, island.playerStart);
    const obtainable = waiting.filter((spot) => {
      const canStandBeside = ({ tile }: { tile: GridPoint }): boolean => hasReachableNeighbour(reachable, island.size, tile);
      const isLockOpenable = spot.lock === null
        || (spot.lock.type === 'key' ? heldKeys.has(spot.lock.item) : cluesFor(island, spot).every(canStandBeside));
      return isLockOpenable && canStandBeside(spot);
    });
    if (obtainable.length === 0) break;
    for (const spot of obtainable) spot.guaranteed.forEach((entry) => heldKeys.add(entry.item));
    waiting = waiting.filter((spot) => !obtainable.includes(spot));
  }
  return waiting.flatMap((spot) => spot.guaranteed.map((entry) => `${entry.item} in container ${spot.id} can never be obtained`));
}

function cluesFor(island: IslandData, container: ContainerSpot): NoteSpot[] {
  return island.interactables.filter((spot): spot is NoteSpot => spot.type === 'note' && spot.revealsCodeFor === container.id);
}

function blockLockedDoors(island: IslandData, heldKeys: ReadonlySet<ItemId>): Uint8Array {
  const blocked = island.blocked.slice();
  for (const { door, keyItem } of island.buildings) {
    if (keyItem !== null && !heldKeys.has(keyItem)) blocked[tileIndex(island.size, door.x, door.y)] = 1;
  }
  for (const { tile, keyItem } of island.innerDoors) {
    if (keyItem !== null && !heldKeys.has(keyItem)) blocked[tileIndex(island.size, tile.x, tile.y)] = 1;
  }
  return blocked;
}

function checkSafes(island: IslandData): string[] {
  const safes = containersOf(island).filter((spot) => spot.lock?.type === 'code');
  const problems = checkRange('safes', safes.length, CODE_LOCK_RANGE);
  for (const safe of safes) {
    const clue = safe.lock?.type === 'code' ? island.interactables[safe.lock.clueNoteId] : undefined;
    if (clue?.type !== 'note' || clue.revealsCodeFor !== safe.id) problems.push(`safe ${safe.id} has no clue`);
    if (safe.kind === 'safe' && safe.lootTable !== 'safe_valuables') problems.push(`safe ${safe.id} is not a proper safe`);
  }
  return problems;
}
