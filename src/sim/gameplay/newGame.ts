/** Setting out: the blank state of a new game, and gameplay's share of filling it. */
import { Rng } from '../../core/rng';
import type { IslandData } from '../../world/types';
import type { SimContext } from '../context';
import { DEFAULT_DIFFICULTY, DifficultyLevel } from '../difficulty';
import {
  GameState, PLAYER_MAX_HEALTH, PLAYER_MAX_SANITY, PlayerState, START_MINUTE_OF_DAY,
} from '../types';
import type { GridPoint } from '../../core/grid';
import { ITEMS, stackSizeOf } from '../../content/items';
import { addItem } from '../inventory';
import { revealAround } from './discovery';
import { spawnMonster } from './monsters';
import { chooseMonsterSpawns } from './population';
import { rememberClock } from './scratchState';
import { STARTING_KIT, STARTING_LIGHT, STARTING_WEAPON } from './tuning';

/** A valid state for a new game with every field initialised, before any system has populated it. */
export function createEmptyGameState(
  seed: string, island: IslandData, difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
): GameState {
  return {
    version: 1,
    seed,
    difficulty,
    rngState: new Rng(seed).fork('gameplay').state,
    clockMinutes: START_MINUTE_OF_DAY,
    player: createPlayer(island.playerStart),
    monsters: [],
    survivors: [],
    nextEntityId: 1,
    interactables: {},
    unlockedBuildings: [],
    discoveredSites: [],
    explored: new Uint8Array(island.size * island.size),
    runeSequence: [],
    quests: [],
    storyteller: {
      tension: 0, lastIncidentMinute: START_MINUTE_OF_DAY, history: [], mainStoryStage: 'arrival', nextQuestId: 1,
    },
    journal: [],
    base: { established: false, structures: [], stash: [] },
    combat: null,
    flags: {},
    ending: null,
  };
}

/** Puts the player on the dock with their few belongings, and the monsters where they wait. */
export function populateGameplay(context: SimContext): void {
  const { state, island } = context;
  state.player = createPlayer(island.playerStart);
  state.clockMinutes = START_MINUTE_OF_DAY;
  state.combat = null;
  rememberClock(state);
  equipStartingKit(state.player);
  for (const spawn of chooseMonsterSpawns(context)) spawnMonster(context, spawn.kind, spawn.tile, { siteId: spawn.siteId });
  revealAround(context, state.player.tile);
}

function createPlayer(tile: GridPoint): PlayerState {
  return {
    tile: { ...tile },
    path: [],
    progress: 0,
    facing: 0,
    health: PLAYER_MAX_HEALTH,
    maxHealth: PLAYER_MAX_HEALTH,
    sanity: PLAYER_MAX_SANITY,
    maxSanity: PLAYER_MAX_SANITY,
    inventory: [],
    equippedWeapon: null,
    equippedLight: null,
    lightOn: false,
    lightFuelMinutes: 0,
    followerId: null,
    pendingInteractableId: null,
  };
}

function equipStartingKit(player: PlayerState): void {
  for (const { item, quantity } of STARTING_KIT) addItem(player.inventory, item, quantity, stackSizeOf);
  player.equippedWeapon = STARTING_WEAPON;
  player.equippedLight = STARTING_LIGHT;
  player.lightFuelMinutes = ITEMS[STARTING_LIGHT].light?.fuel?.minutesPerUnit ?? 0;
}
