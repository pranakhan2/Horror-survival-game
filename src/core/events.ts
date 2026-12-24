/**
 * A small typed publish/subscribe bus.
 *
 * Simulation systems announce what happened ("monsterKilled", "questCompleted");
 * the UI, renderer, audio and other systems react. Nobody calls each other directly,
 * which keeps the game logic independent of how it is presented.
 */
export class EventBus<EventMap extends object> {
  private readonly listeners = new Map<keyof EventMap, Set<(payload: never) => void>>();

  /** Subscribes to an event. Returns a function that unsubscribes. */
  on<Name extends keyof EventMap>(name: Name, listener: (payload: EventMap[Name]) => void): () => void {
    let set = this.listeners.get(name);
    if (!set) this.listeners.set(name, (set = new Set()));
    set.add(listener as (payload: never) => void);
    return () => set.delete(listener as (payload: never) => void);
  }

  emit<Name extends keyof EventMap>(name: Name, payload: EventMap[Name]): void {
    const set = this.listeners.get(name);
    if (!set) return;
    for (const listener of [...set]) (listener as (payload: EventMap[Name]) => void)(payload);
  }

  /** Drops every subscription. Called when a game is torn down. */
  clear(): void {
    this.listeners.clear();
  }
}
