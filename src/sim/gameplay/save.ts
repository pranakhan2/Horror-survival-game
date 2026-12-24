/**
 * Turning a game into text and back. The state is already plain data; only the
 * explored map, a byte array, needs encoding.
 */
import { DEFAULT_DIFFICULTY, DIFFICULTY_LEVELS, DifficultyLevel } from '../difficulty';
import type { CombatState, GameState, PlayerState } from '../types';
import { STARTING_PROGRESSION } from './newGame';

const SAVE_VERSION: GameState['version'] = 1;
/** `String.fromCharCode` takes its bytes as arguments, so long arrays are fed to it in pieces. */
const ENCODE_CHUNK_BYTES = 8192;

type SavedGame = Omit<GameState, 'explored'> & { explored: string };

/**
 * Encodes a game for storage. Copy the live generator's state into `state.rngState`
 * first (gameplay does so at the end of every update).
 */
export function serialiseGameState(state: GameState): string {
  const saved: SavedGame = { ...state, explored: bytesToBase64(state.explored) };
  return JSON.stringify(saved);
}

/** Decodes a saved game. Throws a readable error when the text is not one this version can load. */
export function deserialiseGameState(json: string): GameState {
  const parsed = parseSave(json);
  // Spread first, so whatever the save does contain wins over them.
  const progressionDefaults: Partial<PlayerState> = { ...STARTING_PROGRESSION, perks: [] };
  return {
    ...parsed,
    difficulty: knownDifficulty(parsed.difficulty),
    explored: base64ToBytes(parsed.explored),
    fortifications: parsed.fortifications ?? {},
    player: { ...progressionDefaults, ...parsed.player },
    combat: parsed.combat ? { ...noTacticsYet(), ...parsed.combat } : null,
  };
}

/** What a fight saved before stances, conditions and fire existed is taken to contain. */
function noTacticsYet(): Pick<CombatState, 'stances' | 'conditions' | 'burningTiles'> {
  return { stances: [], conditions: [], burningTiles: [] };
}

/** Saves from before difficulty existed play on at the default level. */
function knownDifficulty(saved: DifficultyLevel | undefined): DifficultyLevel {
  return DIFFICULTY_LEVELS.find((level) => level === saved) ?? DEFAULT_DIFFICULTY;
}

function parseSave(json: string): SavedGame {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error('This save is damaged and cannot be read.');
  }
  if (typeof parsed !== 'object' || parsed === null) throw new Error('This is not a saved game.');
  const candidate = parsed as Partial<SavedGame>;
  if (candidate.version !== SAVE_VERSION) {
    throw new Error(`This save is from another version of the game (${String(candidate.version)}).`);
  }
  if (typeof candidate.seed !== 'string' || typeof candidate.explored !== 'string' || !candidate.player) {
    throw new Error('This save is incomplete.');
  }
  return candidate as SavedGame;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let start = 0; start < bytes.length; start += ENCODE_CHUNK_BYTES) {
    binary += String.fromCharCode(...bytes.subarray(start, start + ENCODE_CHUNK_BYTES));
  }
  return btoa(binary);
}

function base64ToBytes(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
}
