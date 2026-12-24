/** Setting out: the blank state of a new game, and gameplay's share of filling it. */
import { Rng } from '../../core/rng';
import type { IslandData } from '../../world/types';
import type { SimContext } from '../context';
import { DEFAULT_DIFFICULTY, DifficultyLevel } from '../difficulty';
import {
  GameState, PLAYER_MAX_HEALTH, PLAYER_MAX_SANITY, PlayerState, START_MINUTE_OF_DAY,
} from '../types';
import type { GridPoint } from '../../core/grid';
import { BACKGROUNDS } from '../../content/backgrounds';
import type { BackgroundId } from '../../content/ids';
import { ITEMS, stackSizeOf } from '../../content/items';
import { addItem } from '../inventory';
import { revealAround } from './discovery';
import { spawnMonster } from './monsters';
import { chooseMonsterSpawns } from './population';
import { rememberClock } from './scratchState';
import { SEAMAN_EXTRA_HEALTH, STARTING_KIT, STARTING_LIGHT, STARTING_WEAPON } from './tuning';

/** Who the nephew was, when the player does not say. */
export const DEFAULT_BACKGROUND: BackgroundId = 'merchant_seaman';

/** Where everyone starts, and what saves from before levels existed are given. */
export const STARTING_PROGRESSION: Pick<PlayerState, 'background' | 'level' | 'experience' | 'unspentPerkPoints'> = {
  background: DEFAULT_BACKGROUND, level: 1, experience: 0, unspentPerkPoints: 0,
};

/** A valid state for a new game with every field initialised, before any system has populated it. */
export function createEmptyGameState(
  seed: string, island: IslandData, difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
  background: BackgroundId = DEFAULT_BACKGROUND,
): GameState {
  return {
    version: 1,
    seed,
    difficulty,
    rngState: new Rng(seed).fork('gameplay').state,
    clockMinutes: START_MINUTE_OF_DAY,
    player: createPlayer(island.playerStart, background),
    monsters: [],
    survivors: [],
    nextEntityId: 1,
    interactables: {},
    unlockedBuildings: [],
    discoveredSites: [],
    fortifications: {},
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

/** Puts the player on the dock with his few belongings and his past, and the monsters where they wait. */
export function populateGameplay(context: SimContext): void {
  const { state, island } = context;
  state.player = createPlayer(island.playerStart, state.player.background);
  state.clockMinutes = START_MINUTE_OF_DAY;
  state.combat = null;
  rememberClock(state);
  equipStartingKit(state.player);
  for (const spawn of chooseMonsterSpawns(context)) spawnMonster(context, spawn.kind, spawn.tile, { siteId: spawn.siteId });
  revealAround(context, state.player.tile);
}

function createPlayer(tile: GridPoint, background: BackgroundId): PlayerState {
  const health = PLAYER_MAX_HEALTH + (background === 'merchant_seaman' ? SEAMAN_EXTRA_HEALTH : 0);
  return {
    tile: { ...tile },
    path: [],
    progress: 0,
    facing: 0,
    health,
    maxHealth: health,
    sanity: PLAYER_MAX_SANITY,
    maxSanity: PLAYER_MAX_SANITY,
    inventory: [],
    equippedWeapon: null,
    equippedLight: null,
    lightOn: false,
    lightFuelMinutes: 0,
    followerId: null,
    pendingInteractableId: null,
    ...STARTING_PROGRESSION,
    perks: [],
    background,
  };
}

function equipStartingKit(player: PlayerState): void {
  for (const { item, quantity } of [...STARTING_KIT, ...BACKGROUNDS[player.background].startingItems]) addItem(player.inventory, item, quantity, stackSizeOf);
  player.equippedWeapon = STARTING_WEAPON;
  player.equippedLight = STARTING_LIGHT;
  player.lightFuelMinutes = ITEMS[STARTING_LIGHT].light?.fuel?.minutesPerUnit ?? 0;
}
