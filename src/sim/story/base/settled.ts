/** How long the player has had a house to come home to. Dangers and requests are counted from that day, not from the ferry. */
import type { SimContext } from '../../context';
import { dayNumber } from '../../queries';
import { FLAGS, flagNumber } from '../flags';

/** Whole days since the house was reached: 0 on that day, and until then. */
export function daysAtHouse(ctx: SimContext, day = dayNumber(ctx.state)): number {
  if (!ctx.state.base.established) return 0;
  return Math.max(0, day - flagNumber(ctx.state, FLAGS.houseReachedDay, 1));
}

/** A fire in the yard is what tells people that the house is somewhere to come to. */
export function hasCampfire(ctx: SimContext): boolean {
  return ctx.state.base.structures.some((structure) => structure.kind === 'campfire');
}
