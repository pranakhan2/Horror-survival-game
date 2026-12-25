/** Which of the steps that can be got on with is put before the player, and how the rest are spoken of. */
import type { OpenStep } from '../sim/story';
import type { QuestObjective } from '../sim/types';

/** How much nearer another step must be, in tiles, before it is spoken of instead of the last one: the words should not change with every turn of the road. */
const WORTH_CHANGING_FOR = 8;

/** The step to put before the player, given the one he was shown last. */
export function stepToShow(steps: readonly OpenStep[], shownLast: QuestObjective | null): OpenStep | undefined {
  const [nearest] = steps;
  const last = steps.find(({ objective }) => objective === shownLast);
  return last && nearest && last.distance - nearest.distance < WORTH_CHANGING_FOR ? last : nearest;
}

/** "and 3 more", or nothing. */
export function andMore(count: number): string {
  return count > 0 ? `and ${count} more` : '';
}
