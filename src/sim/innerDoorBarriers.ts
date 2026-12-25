/**
 * The story may say why an inner door will not open. A `storyLocked` door stays shut
 * with or without a rule; the rule supplies the words. A rule may also hold an
 * ordinary door shut for a while. The story opens doors with gameplay's `openInnerDoor`.
 */
import { Barrier, createBarrierRegistry } from './barriers';
import type { SimContext } from './context';

/** Answers why an inner door will not open, in words for the player, or null when it has nothing to say. */
export type InnerDoorBarrier = Barrier;

const innerDoors = createBarrierRegistry();

/** Adds a rule that can hold an inner door shut. Registering the same rule twice has no further effect. */
export function registerInnerDoorBarrier(barrier: InnerDoorBarrier): void {
  innerDoors.register(barrier);
}

/** The first reason any rule gives for this door staying shut, or null when none does. */
export function innerDoorBarredReason(context: SimContext, innerDoorId: number): string | null {
  return innerDoors.reasonFor(context, innerDoorId);
}
