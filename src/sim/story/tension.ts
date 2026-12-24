/** How frightened the last hour has been. The storyteller reads it; everything unpleasant raises it. */
import type { SimContext } from '../context';
import { TENSION_DECAY_PER_MINUTE } from './tuning';

export function raiseTension(ctx: SimContext, amount: number): void {
  const { storyteller } = ctx.state;
  storyteller.tension = Math.min(100, Math.max(0, storyteller.tension + amount));
}

/** Quiet minutes wear it away. */
export function easeTension(ctx: SimContext, minutes: number): void {
  raiseTension(ctx, -TENSION_DECAY_PER_MINUTE * minutes);
}
