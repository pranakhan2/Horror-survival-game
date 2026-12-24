/** Looks inside a stored game without the cost of making its island. */
import { DEBUG_USED_FLAG, deserialiseGameState } from '../sim/gameplay';
import type { GameState, StorytellerState } from '../sim/types';

/** Must match the key in src/game/saveSlot.ts, which offers no way to look inside a save. */
const SAVE_KEY = 'horror-survival-game/save';

/** What a list of saved games says about each. */
export interface SaveSummary {
  playSeconds: number;
  clockMinutes: number;
  storyStage: string;
  usedDebug: boolean;
}

export type SummarisedState = Pick<GameState, 'playSeconds' | 'clockMinutes' | 'flags'> & { storyteller: Pick<StorytellerState, 'mainStoryStage'> };

/** `unreadable` is a game that is damaged, or was saved by a version whose islands were different. */
export type SavedGame = { status: 'none' | 'unreadable' } | { status: 'playable'; summary: SaveSummary };

export function summariseGame({ playSeconds, clockMinutes, storyteller, flags }: SummarisedState): SaveSummary {
  return { playSeconds, clockMinutes, storyStage: storyteller.mainStoryStage, usedDebug: flags[DEBUG_USED_FLAG] === true };
}

/** The game that "Continue" would open. */
export function inspectSavedGame(): SavedGame {
  try {
    const saved = window.localStorage.getItem(SAVE_KEY);
    return saved === null ? { status: 'none' } : { status: 'playable', summary: summariseGame(deserialiseGameState(saved)) };
  } catch {
    return { status: 'unreadable' };
  }
}
