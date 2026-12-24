/**
 * What every simulation system is handed: the changing game state, the static
 * island, a way to announce events, and the gameplay random generator.
 */
import type { EventBus } from '../core/events';
import type { Rng } from '../core/rng';
import type { IslandData } from '../world/types';
import type { GameEventMap } from './events';
import type { GameState } from './types';

export interface SimContext {
  state: GameState;
  island: IslandData;
  events: EventBus<GameEventMap>;
  /** Randomness for play (combat rolls, loot). Its state is saved in `GameState.rngState`. */
  rng: Rng;
}

/**
 * A slice of the simulation. `src/sim/game.ts` owns the list of systems and calls
 * these hooks; each is optional.
 */
export interface SimSystem {
  /** New game only: fill in this system's part of a fresh `GameState`. */
  populate?(context: SimContext): void;
  /** New game and loaded game: subscribe to events. Must not change state. */
  attach?(context: SimContext): void;
  /**
   * Called every frame with the real time elapsed. Systems that should pause during
   * a fight (the clock, roaming, the storyteller) check `state.combat` themselves.
   */
  update?(context: SimContext, seconds: number): void;
}
