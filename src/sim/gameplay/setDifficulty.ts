/** Changing the difficulty of a game in progress. */
import type { SimContext } from '../context';
import { DIFFICULTY_SETTINGS, DifficultyLevel } from '../difficulty';

/**
 * Switches level. Everything that reads `difficultyOf` follows at once; monsters
 * already placed and containers already opened stay as they are.
 */
export function setDifficulty(context: SimContext, level: DifficultyLevel): void {
  if (context.state.difficulty === level) return;
  context.state.difficulty = level;
  const { name, summary } = DIFFICULTY_SETTINGS[level];
  context.events.emit('log', { text: `Difficulty: ${name}. ${summary}`, tone: 'neutral' });
}
