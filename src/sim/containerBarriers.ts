/**
 * A meeting point between the systems: the story may say that a container cannot be
 * opened yet (a plank not laid, shrines not cleansed) without gameplay knowing why.
 */
import type { SimContext } from './context';

/** Answers why a container is out of reach, in words for the player, or null when it is not. */
export type ContainerBarrier = (context: SimContext, interactableId: number) => string | null;

const barriers = new Set<ContainerBarrier>();

/** Adds a rule that can hold a container shut. Registering the same rule twice has no further effect. */
export function registerContainerBarrier(barrier: ContainerBarrier): void {
  barriers.add(barrier);
}

/** The first reason any rule gives for this container staying shut, or null when it may be opened. */
export function containerBarredReason(context: SimContext, interactableId: number): string | null {
  for (const barrier of barriers) {
    const reason = barrier(context, interactableId);
    if (reason !== null) return reason;
  }
  return null;
}
