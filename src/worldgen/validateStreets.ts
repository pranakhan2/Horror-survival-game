/**
 * Checks what the player can see and walk on: that the town has a real Main Street, that
 * one unbroken road leads from the pier to the family home, and that solid things (and
 * only solid things) block the way.
 */
import { GridPoint, distance, tileIndex } from '../core/grid';
import { IslandData, PropKind, Terrain } from '../world/types';
import { VEHICLE_FOOTPRINT, deviceFootprint, footprintTiles, propFootprint } from './footprints';
import { findReachableTiles } from './repair';

export const MINIMUM_MAIN_STREET_LENGTH = 28;
const MINIMUM_PAVED_SHARE = 0.7;
export const MINIMUM_MAIN_STREET_LAMPS = 8;
const DOOR_TO_STREET = 2;
/** How near the dock and the family home the trunk road must begin and end. */
const LANDING_REACH = 18;
const HOME_GATE_REACH = 16;

/** Low clutter that is stepped over rather than walked round. */
const WALKABLE_PROPS: ReadonlySet<PropKind> = new Set<PropKind>([
  'rock', 'bush', 'tall_grass', 'reeds', 'mushrooms', 'strange_growth', 'dead_campfire', 'rug', 'candles', 'bones',
]);

export interface MainStreet {
  isHorizontal: boolean;
  /** First of the two road lanes, and the span along the street, in map coordinates. */
  lane: number;
  from: number;
  to: number;
  pavedCount: number;
}

/** Finds the longest straight, two-lane, sidewalk-lined road, or null when the island has none. */
export function findMainStreet(island: IslandData): MainStreet | null {
  let best: MainStreet | null = null;
  for (const isHorizontal of [true, false]) {
    for (let lane = 1; lane < island.size - 2; lane++) {
      const street = longestStreetOnLane(island, isHorizontal, lane);
      if (street && (!best || street.pavedCount > best.pavedCount)) best = street;
    }
  }
  return best;
}

function terrainOn(island: IslandData, isHorizontal: boolean, along: number, across: number): number {
  return island.terrain[isHorizontal ? tileIndex(island.size, along, across) : tileIndex(island.size, across, along)]!;
}

function longestStreetOnLane(island: IslandData, isHorizontal: boolean, lane: number): MainStreet | null {
  let best: MainStreet | null = null;
  let current: MainStreet | null = null;
  for (let along = 0; along < island.size; along++) {
    const at = (across: number): number => terrainOn(island, isHorizontal, along, across);
    if (at(lane) !== Terrain.Road || at(lane + 1) !== Terrain.Road) {
      current = null;
      continue;
    }
    const isPaved = at(lane - 1) === Terrain.Pavement && at(lane + 2) === Terrain.Pavement;
    if (!isPaved) continue;
    const extended: MainStreet = {
      isHorizontal, lane, from: current?.from ?? along, to: along, pavedCount: (current?.pavedCount ?? 0) + 1,
    };
    current = extended;
    if (!best || extended.pavedCount > best.pavedCount) best = extended;
  }
  return best;
}

/** Checks Main Street, the frontages, kerbside cars and the trunk road. */
export function checkStreets(island: IslandData, reachable: Uint8Array): string[] {
  const street = findMainStreet(island);
  if (!street) return ['the town has no Main Street'];
  return [
    ...checkMainStreet(island, street), ...checkFrontages(island), ...checkRoadBlockers(island),
    ...checkTrunkRoad(island), ...checkPlayerCar(island, reachable),
  ];
}

function checkMainStreet(island: IslandData, street: MainStreet): string[] {
  const problems: string[] = [];
  const length = street.to - street.from + 1;
  if (length < MINIMUM_MAIN_STREET_LENGTH) problems.push(`Main Street is only ${length} tiles long`);
  if (street.pavedCount < length * MINIMUM_PAVED_SHARE) problems.push('too little of Main Street has sidewalks');
  if (countStreetLamps(island, street) < MINIMUM_MAIN_STREET_LAMPS) problems.push('too few lamps along Main Street');
  return problems;
}

/** Lampposts on the sidewalks of a street. */
export function countStreetLamps(island: IslandData, street: MainStreet): number {
  return island.props.filter((prop) => {
    const along = Math.floor(street.isHorizontal ? prop.x : prop.y);
    const across = Math.floor(street.isHorizontal ? prop.y : prop.x);
    return prop.kind === 'lamppost' && along >= street.from && along <= street.to
      && (across === street.lane - 1 || across === street.lane + 2);
  }).length;
}

function checkFrontages(island: IslandData): string[] {
  return island.buildings
    .filter((building) => building.siteId === island.landmarks.village && !isNearStreet(island, building.door))
    .map((building) => `the ${building.kind} (building ${building.id}) does not front a street`);
}

function isNearStreet(island: IslandData, door: GridPoint): boolean {
  for (let y = door.y - DOOR_TO_STREET; y <= door.y + DOOR_TO_STREET; y++) {
    for (let x = door.x - DOOR_TO_STREET; x <= door.x + DOOR_TO_STREET; x++) {
      const terrain = island.terrain[tileIndex(island.size, x, y)];
      if (terrain === Terrain.Road || terrain === Terrain.Pavement) return true;
    }
  }
  return false;
}

/** Only kerbside cars may stand on a road, and always with an open lane beside them. */
function checkRoadBlockers(island: IslandData): string[] {
  const { size, terrain, blocked } = island;
  const carTiles = new Set(island.props.filter((prop) => prop.kind === 'wrecked_car')
    .flatMap((car) => footprintTiles(VEHICLE_FOOTPRINT, car.x, car.y, car.rotation))
    .map((tile) => tileIndex(size, tile.x, tile.y)));
  for (const spot of island.interactables) {
    if (spot.type === 'container' && spot.kind === 'car_trunk') carTiles.add(tileIndex(size, spot.tile.x, spot.tile.y));
  }
  const problems: string[] = [];
  terrain.forEach((surface, tile) => {
    if (surface !== Terrain.Road || blocked[tile] === 0) return;
    const place = `${tile % size},${Math.floor(tile / size)}`;
    if (!carTiles.has(tile)) problems.push(`something blocks the road at ${place}`);
    const hasOpenLane = [1, -1, size, -size].some((step) => terrain[tile + step] === Terrain.Road && blocked[tile + step] === 0);
    if (!hasOpenLane) problems.push(`a car closes the road at ${place}`);
  });
  return problems;
}

/** The pier and the family home must share one road that is two tiles wide all the way. */
function checkTrunkRoad(island: IslandData): string[] {
  const { size, terrain } = island;
  const isRoad = (x: number, y: number): boolean => terrain[tileIndex(size, x, y)] === Terrain.Road;
  const narrow = new Uint8Array(size * size).fill(1);
  const wideTiles: GridPoint[] = [];
  for (let y = 0; y < size - 1; y++) {
    for (let x = 0; x < size - 1; x++) {
      if (!isRoad(x, y) || !isRoad(x + 1, y) || !isRoad(x, y + 1) || !isRoad(x + 1, y + 1)) continue;
      narrow[tileIndex(size, x, y)] = 0;
      wideTiles.push({ x, y });
    }
  }
  const home = island.sites[island.landmarks.familyHome]!.centre;
  const landing = wideTiles.find((tile) => distance(tile, island.playerStart) <= LANDING_REACH);
  if (!landing) return ['no road begins at the dock'];
  const onTrunk = findReachableTiles(narrow, size, landing);
  const arrives = wideTiles.some((tile) => distance(tile, home) <= HOME_GATE_REACH && onTrunk[tileIndex(size, tile.x, tile.y)] === 1);
  return arrives ? [] : ['the two-lane road does not run unbroken from the dock to the family home'];
}

function checkPlayerCar(island: IslandData, reachable: Uint8Array): string[] {
  const { size, playerCar, playerStart } = island;
  const problems: string[] = [];
  const covered = footprintTiles(VEHICLE_FOOTPRINT, playerCar.x, playerCar.y, playerCar.rotation);
  if (covered.some(({ x, y }) => island.blocked[tileIndex(size, x, y)] === 0)) problems.push('the player\'s car can be walked through');
  if (covered.some(({ x, y }) => island.opaque[tileIndex(size, x, y)] === 1)) problems.push('the player\'s car hides what is behind it');
  if (covered.some(({ x, y }) => x === playerStart.x && y === playerStart.y)) problems.push('the player starts inside the car');
  if (reachable[tileIndex(size, playerStart.x, playerStart.y)] === 0) problems.push('the player start is blocked');
  const reachesShore = island.siteAt.some((siteId, tile) => siteId === island.landmarks.village && reachable[tile] === 1);
  if (!reachesShore) problems.push('the player cannot leave the pier');
  return problems;
}

/** Everything that looks solid must block, and everything that blocks must be visible. */
export function checkSolidity(island: IslandData): string[] {
  const { size, blocked, terrain, buildingAt } = island;
  const explained = new Uint8Array(size * size);
  const problems: string[] = [];
  const claim = (label: string, tiles: readonly GridPoint[]): void => {
    for (const { x, y } of tiles) {
      const tile = tileIndex(size, x, y);
      explained[tile] = 1;
      if (blocked[tile] === 0) problems.push(`${label} can be walked through at ${x},${y}`);
    }
  };
  for (const prop of island.props) {
    if (WALKABLE_PROPS.has(prop.kind)) continue;
    claim(prop.kind, footprintTiles(propFootprint(prop.kind, prop.scale), prop.x, prop.y, prop.rotation));
  }
  for (const spot of island.interactables) {
    if (spot.type === 'device') claim(spot.kind, footprintTiles(deviceFootprint(spot.kind), spot.tile.x + 0.5, spot.tile.y + 0.5, spot.rotation));
    else claim(spot.type, [spot.tile]);
  }
  const { x, y, rotation } = island.playerCar;
  claim('the player\'s car', footprintTiles(VEHICLE_FOOTPRINT, x, y, rotation));

  const naturalBarriers: ReadonlySet<number> = new Set([Terrain.DeepWater, Terrain.ShallowWater, Terrain.Cliff]);
  blocked.forEach((isBlocked, tile) => {
    const isInvisible = isBlocked === 1 && explained[tile] === 0 && buildingAt[tile] === -1 && !naturalBarriers.has(terrain[tile]!);
    if (isInvisible) problems.push(`something invisible blocks ${tile % size},${Math.floor(tile / size)}`);
  });
  return problems;
}
