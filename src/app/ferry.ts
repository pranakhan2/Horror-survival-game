/** Where the ferry is: whether it lies at the dock, and its going away. */
import { FLAGS } from '../sim/story';
import type { GameState } from '../sim/types';
import type { WorldView } from '../render/api';
import type { IslandData } from '../world/types';

/** How long the ferry takes to be lost in the fog, in seconds, and how far that is, in tiles. */
const DEPARTURE_SECONDS = 7;
const DEPARTURE_TILES = 34;

/** Whether the ferry should be drawn at its berth. It leaves on arrival, and may be called back. */
export function isFerryAtDock(state: GameState): boolean {
  return state.flags[FLAGS.ferryArrived] === true;
}

/** Backs the ferry away from the dock into the fog. Play goes on meanwhile. Call `update` each frame until it returns true. */
export class FerryDeparture {
  private elapsed = 0;

  constructor(private readonly island: IslandData) {}

  update(view: WorldView, seconds: number): boolean {
    this.elapsed += seconds;
    const { x, y, rotation } = this.island.ferryBerth;
    // It gathers way slowly, as heavy things do.
    const distance = DEPARTURE_TILES * Math.min(1, this.elapsed / DEPARTURE_SECONDS) ** 2;
    // The bow points along the heading, towards the shore, so it goes out stern first.
    view.setFerryPose(x - Math.sin(rotation) * distance, y - Math.cos(rotation) * distance, rotation);
    return this.elapsed >= DEPARTURE_SECONDS;
  }
}
