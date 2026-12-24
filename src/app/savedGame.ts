/** Finds out whether the stored game can still be opened, without the cost of making its island. */
import { deserialiseGameState } from '../sim/gameplay';

/** Must match the key in src/game/saveSlot.ts, which offers no way to look inside a save. */
const SAVE_KEY = 'horror-survival-game/save';

/** `unreadable` is a game that is damaged, or was saved by a version whose islands were different. */
export type SavedGameStatus = 'none' | 'playable' | 'unreadable';

export function savedGameStatus(): SavedGameStatus {
  try {
    const saved = window.localStorage.getItem(SAVE_KEY);
    if (saved === null) return 'none';
    deserialiseGameState(saved);
    return 'playable';
  } catch {
    return 'unreadable';
  }
}
