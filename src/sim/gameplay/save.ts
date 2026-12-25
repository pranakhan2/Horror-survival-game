/**
 * Turning a game into text and back. The state is already plain data; only the
 * explored map, a byte array, needs encoding.
 */
import { MAP_SIZE } from '../../world/types';
import type { GameState } from '../types';

const DAMAGED = 'This save is damaged and cannot be read.';
const SAVE_VERSION: GameState['version'] = 4;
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

/**
 * Decodes a saved game. Throws an error fit to show the player when the text is not a
 * game this version can load. `mapSize` is the size of island it must belong to.
 */
export function deserialiseGameState(json: string, mapSize = MAP_SIZE): GameState {
  const parsed = parseSave(json);
  const explored = decodeExplored(parsed.explored);
  if (explored.length !== mapSize * mapSize) throw new Error('This save belongs to an older, smaller island and cannot be continued.');
  return { ...parsed, playSeconds: parsed.playSeconds ?? 0, openInnerDoors: parsed.openInnerDoors ?? [], explored };
}

function parseSave(json: string): SavedGame {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new Error(DAMAGED);
  }
  if (typeof parsed !== 'object' || parsed === null) throw new Error('This is not a saved game.');
  const candidate = parsed as Partial<SavedGame>;
  if (candidate.version !== SAVE_VERSION) {
    throw new Error('This save is from another version of the game and cannot be continued.');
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

function decodeExplored(text: string): Uint8Array {
  try {
    return Uint8Array.from(atob(text), (character) => character.charCodeAt(0));
  } catch {
    throw new Error(DAMAGED);
  }
}
