/**
 * A small hand-made island for gameplay tests: flat road in every direction, a
 * family home and a locked shed, a row of containers, a strip of marsh and a wall
 * to hide behind. Tests place their own monsters.
 */
import { EventBus } from '../../src/core/events';
import { GridPoint, Rect, tileIndex } from '../../src/core/grid';
import { Rng } from '../../src/core/rng';
import type { BackgroundId } from '../../src/content/ids';
import type { DifficultyLevel } from '../../src/sim/difficulty';
import type { GameEventMap } from '../../src/sim/events';
import type { SimContext } from '../../src/sim/context';
import { MINUTES_PER_DAY, MonsterState, PLAYER_WALK_SPEED, SurvivorState } from '../../src/sim/types';
import { createEmptyGameState, gameplaySystem } from '../../src/sim/gameplay';
import { Building, ContainerSpot, DeviceSpot, InnerDoor, IslandData, LockSpec, Terrain } from '../../src/world/types';

export const FIXTURE_SIZE = 64;
export const PLAYER_START: GridPoint = { x: 20, y: 20 };
export const HOME_BUILDING_ID = 0;
export const SHED_BUILDING_ID = 1;
/** Interactable ids, matching their order in `createFixtureIsland`. */
export const SPOTS = { openCrate: 0, codeSafe: 1, pickableChest: 2, keyLocker: 3, shedChest: 4, note: 5 } as const;
export const SAFE_CODE = '1928';
export const MARSH: Rect = { x: 4, y: 4, w: 6, h: 6 };
/** An opaque, impassable wall running north to south. */
export const WALL: Rect = { x: 40, y: 8, w: 1, h: 16 };

const HOME: Rect = { x: 30, y: 30, w: 8, h: 8 };
const SHED: Rect = { x: 10, y: 30, w: 6, h: 6 };

export function createFixtureIsland(): IslandData {
  const tiles = FIXTURE_SIZE * FIXTURE_SIZE;
  const island: IslandData = {
    seed: 'fixture', size: FIXTURE_SIZE, name: 'Fixture Rock',
    elevation: new Float32Array(tiles).fill(1),
    terrain: new Uint8Array(tiles).fill(Terrain.Road),
    blocked: new Uint8Array(tiles), opaque: new Uint8Array(tiles),
    siteAt: new Int16Array(tiles).fill(-1), buildingAt: new Int16Array(tiles).fill(-1),
    sites: [
      { id: 0, kind: 'ferry_dock', name: 'The Dock', centre: { ...PLAYER_START }, radius: 3, danger: 0 },
      { id: 1, kind: 'village', name: 'Harrow\'s Rest', centre: { x: 32, y: 14 }, radius: 4, danger: 0.3 },
      { id: 2, kind: 'ritual_site', name: 'The Ring', centre: { x: 57, y: 57 }, radius: 4, danger: 1 },
      { id: 3, kind: 'family_home', name: 'The House', centre: { x: 34, y: 34 }, radius: 6, danger: 0 },
    ],
    buildings: [
      building(HOME_BUILDING_ID, 3, 'family_home', HOME, { x: 34, y: 37 }, 'family_home_key'),
      building(SHED_BUILDING_ID, 1, 'shed', SHED, { x: 13, y: 35 }, 'cellar_key'),
    ],
    props: [],
    interactables: [
      container(SPOTS.openCrate, { x: 24, y: 20 }, null, [{ item: 'rope', quantity: 1 }]),
      container(SPOTS.codeSafe, { x: 26, y: 24 }, { type: 'code', digits: SAFE_CODE, clueNoteId: SPOTS.note }),
      container(SPOTS.pickableChest, { x: 28, y: 24 }, { type: 'pickable' }),
      container(SPOTS.keyLocker, { x: 30, y: 24 }, { type: 'key', item: 'church_key' }),
      container(SPOTS.shedChest, { x: 12, y: 31 }, null, [{ item: 'crowbar', quantity: 1 }], SHED_BUILDING_ID),
      { id: SPOTS.note, type: 'note', tile: { x: 16, y: 16 }, siteId: 0, buildingId: null, rotation: 0, theme: 'villager', revealsCodeFor: SPOTS.codeSafe },
    ],
    monsterSpawns: [], survivorSpawns: [], buildPlots: [{ id: 0, tile: { x: 40, y: 34 } }],
    landmarks: {
      ferryDock: 0, village: 1, familyHome: 3, church: 1, cemetery: 1, lighthouse: 1, ritualSite: 2, standingStones: 2, radioTower: 1,
    },
    familyHomeBuildingId: HOME_BUILDING_ID,
    playerStart: { ...PLAYER_START }, ferryBerth: { x: 20, y: 18, rotation: 0 }, innerDoors: [], playerCar: { x: 20.5, y: 16.5, rotation: 0 }, runeOrder: [0, 1, 2, 3, 4],
  };
  for (const each of island.buildings) raiseWalls(island, each);
  fillRect(MARSH, (index) => { island.terrain[index] = Terrain.Marsh; });
  fillRect(WALL, (index) => { island.blocked[index] = 1; island.opaque[index] = 1; });
  for (const spot of island.interactables) island.blocked[tileIndex(FIXTURE_SIZE, spot.tile.x, spot.tile.y)] = 1;
  return island;
}

/** The door between the shed's two rooms. */
export const INNER_DOOR: GridPoint = { x: 13, y: 33 };
export const CURIO_ID = 6;

/**
 * The fixture island with the shed unlocked and divided: a front room behind the outer
 * door, one tile deep, and a back room holding the chest and a curio.
 */
export function createTwoRoomIsland(door: Partial<InnerDoor> = {}): IslandData {
  const island = createFixtureIsland();
  const shed = island.buildings[SHED_BUILDING_ID]!;
  shed.keyItem = null;
  const curio: DeviceSpot = {
    id: CURIO_ID, type: 'device', kind: 'curio', look: 'mirror', tile: { x: 14, y: 31 }, siteId: 1, buildingId: SHED_BUILDING_ID, rotation: 0,
  };
  island.interactables.push(curio);
  island.blocked[tileIndex(FIXTURE_SIZE, curio.tile.x, curio.tile.y)] = 1;
  fillRect({ x: 11, y: INNER_DOOR.y, w: 4, h: 1 }, (index, x) => {
    if (x !== INNER_DOOR.x) island.blocked[index] = island.opaque[index] = 1;
  });
  island.innerDoors.push({ id: 0, buildingId: SHED_BUILDING_ID, tile: { ...INNER_DOOR }, keyItem: null, storyLocked: false, ...door });
  return island;
}

function building(
  id: number, siteId: number, kind: Building['kind'], footprint: Rect, door: GridPoint, keyItem: Building['keyItem'],
): Building {
  return { id, siteId, kind, footprint, door, doorFacing: 'south', keyItem, styleSeed: 1, ruined: false };
}

function container(
  id: number, tile: GridPoint, lock: LockSpec | null, guaranteed: ContainerSpot['guaranteed'] = [], buildingId: number | null = null,
): ContainerSpot {
  return {
    id, type: 'container', kind: 'crate', tile, siteId: 0, buildingId, rotation: 0,
    lootTable: 'safe_valuables', richness: 0.5, lock, guaranteed,
  };
}

function raiseWalls(island: IslandData, { id, footprint, door }: Building): void {
  fillRect(footprint, (index, x, y) => {
    island.buildingAt[index] = id;
    const isEdge = x === footprint.x || y === footprint.y || x === footprint.x + footprint.w - 1 || y === footprint.y + footprint.h - 1;
    const isDoor = x === door.x && y === door.y;
    island.terrain[index] = Terrain.Floor;
    if (isEdge && !isDoor) { island.blocked[index] = 1; island.opaque[index] = 1; }
  });
}

function fillRect(rect: Rect, visit: (index: number, x: number, y: number) => void): void {
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) visit(tileIndex(FIXTURE_SIZE, x, y), x, y);
  }
}

/** Everything announced on the bus, in order. */
export type RecordedEvent = { [Name in keyof GameEventMap]: { name: Name; payload: GameEventMap[Name] } }[keyof GameEventMap];

export interface TestGame {
  context: SimContext;
  recorded: RecordedEvent[];
}

const RECORDED_EVENTS: readonly (keyof GameEventMap)[] = [
  'log', 'playerArrived', 'siteDiscovered', 'buildingEntered', 'buildingLeft', 'doorUnlocked', 'innerDoorOpened', 'dayBegan', 'nightFell',
  'itemAcquired', 'itemLost', 'itemUsed', 'itemCrafted', 'containerOpened', 'interactableUsed', 'codeLockPrompt',
  'combatStarted', 'combatEnded', 'turnStarted', 'attackResolved', 'monsterNoticedPlayer', 'monsterKilled',
  'monsterSpawned', 'hallucinationDispelled', 'survivorDied', 'playerCollapsed', 'gameEnded',
  'barricadeBuilt', 'barricadeRemoved', 'barricadeBattered', 'barricadeBroken', 'experienceGained', 'levelGained', 'perkChosen',
];

/**
 * A new game on the fixture island, populated by the gameplay system, with its events
 * recorded. Unless told otherwise it is at `islander`, where every multiplier is 1, and
 * the family home was found long ago (so monsters behave as they do for most of the
 * game), and the player was a mechanic, which changes nothing about fighting, health or sanity.
 */
export function createTestGame(
  seed = 'test', island = createFixtureIsland(), difficulty: DifficultyLevel = 'islander',
  background: BackgroundId = 'mechanic',
): TestGame {
  const state = createEmptyGameState(seed, island, difficulty, background);
  const context: SimContext = { state, island, events: new EventBus<GameEventMap>(), rng: new Rng(state.rngState) };
  gameplaySystem.populate?.(context);
  state.base.established = true;
  state.flags['gameplay.establishedAtMinute'] = -10 * MINUTES_PER_DAY;
  gameplaySystem.attach?.(context);
  const recorded: RecordedEvent[] = [];
  for (const name of RECORDED_EVENTS) {
    context.events.on(name, (payload) => recorded.push({ name, payload } as RecordedEvent));
  }
  return { context, recorded };
}

/** The payloads of every recorded event with this name. */
export function eventsNamed<Name extends keyof GameEventMap>(game: TestGame, name: Name): GameEventMap[Name][] {
  return game.recorded.filter((event) => event.name === name).map((event) => event.payload as GameEventMap[Name]);
}

export function logText(game: TestGame): string {
  return eventsNamed(game, 'log').map((line) => line.text).join('\n');
}

/** Goes back to before the player had found the family home. */
export function beforeFindingHome({ context }: TestGame): void {
  context.state.base.established = false;
  delete context.state.flags['gameplay.establishedAtMinute'];
}

/** Lets exploration run for a while, frame by frame. */
export function runFor({ context }: TestGame, seconds: number, frameSeconds = 0.1): void {
  const frames = Math.round(seconds / frameSeconds);
  for (let frame = 0; frame < frames; frame++) gameplaySystem.update?.(context, frameSeconds);
}

/** Seconds the player takes to walk this many tiles of road, with a moment over for rounding. */
export function secondsToWalk(tiles: number): number {
  return tiles / PLAYER_WALK_SPEED + 0.1;
}

export function placePlayer({ context }: TestGame, x: number, y: number): void {
  context.state.player.tile = { x, y };
}

/** A capable friend standing beside the player and following them. */
export function addFollower({ context }: TestGame, overrides: Partial<SurvivorState> = {}): SurvivorState {
  const { state } = context;
  const survivor: SurvivorState = {
    id: state.nextEntityId++, name: 'Ada Pike', profession: 'fisher', traits: ['steady'], backstory: '', appearanceSeed: 1,
    status: 'follower', job: 'idle', health: 70, maxHealth: 70, trust: 60, morale: 60, weapon: 'hatchet', homeSiteId: 1, toldTopics: [],
    tile: { x: state.player.tile.x, y: state.player.tile.y + 1 }, path: [], progress: 0, facing: 0,
    ...overrides,
  };
  state.survivors.push(survivor);
  state.player.followerId = survivor.id;
  return survivor;
}

export function monsterRef(monster: MonsterState): { type: 'monster'; id: number } {
  return { type: 'monster', id: monster.id };
}
