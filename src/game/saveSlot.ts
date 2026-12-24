/**
 * Keeps the current game in the browser's local storage so closing the tab
 * (or the iPad putting Safari to sleep) never loses progress.
 */
import { Game } from './game';

const SAVE_KEY = 'horror-survival-game/save';

export function hasSavedGame(): boolean {
  return window.localStorage.getItem(SAVE_KEY) !== null;
}

/** Writes the game to storage. Returns false when storage is full or unavailable (private browsing). */
export function storeGame(game: Game): boolean {
  try {
    window.localStorage.setItem(SAVE_KEY, game.save());
    return true;
  } catch {
    return false;
  }
}

/** Loads the stored game, or returns null when there is none or it cannot be read. */
export function loadStoredGame(): Game | null {
  const saved = window.localStorage.getItem(SAVE_KEY);
  if (saved === null) return null;
  try {
    return Game.resume(saved);
  } catch {
    return null;
  }
}

export function deleteStoredGame(): void {
  window.localStorage.removeItem(SAVE_KEY);
}
