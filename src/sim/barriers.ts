/**
 * A meeting point between the systems: rules by which the story holds something shut,
 * without gameplay knowing why. See containerBarriers.ts and innerDoorBarriers.ts.
 */
import type { SimContext } from './context';

/** Answers why a thing is out of reach, in words for the player, or null when it is not. */
export type Barrier = (context: SimContext, id: number) => string | null;

export interface BarrierRegistry {
  /** Adds a rule. Registering the same rule twice has no further effect. */
  register(barrier: Barrier): void;
  /** The first reason any rule gives, or null when nothing holds the thing shut. */
  reasonFor(context: SimContext, id: number): string | null;
}

export function createBarrierRegistry(): BarrierRegistry {
  const barriers = new Set<Barrier>();
  return {
    register: (barrier) => void barriers.add(barrier),
    reasonFor(context, id) {
      for (const barrier of barriers) {
        const reason = barrier(context, id);
        if (reason !== null) return reason;
      }
      return null;
    },
  };
}
