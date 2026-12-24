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

/** Backs the ferry away from the dock into the fog. Call `update` each frame until it returns true. */
export class FerryDeparture {
  private elapsed = 0;

  constructor(private readonly island: IslandData) {}

  update(view: WorldView, seconds: number): boolean {
    this.elapsed += seconds;
    const { ferryBerth: berth, playerStart } = this.island;
    const length = Math.hypot(berth.x - playerStart.x, berth.y - playerStart.y) || 1;
    // It gathers way slowly, as heavy things do.
    const distance = DEPARTURE_TILES * Math.min(1, this.elapsed / DEPARTURE_SECONDS) ** 2;
    view.setFerryPose(
      berth.x + ((berth.x - playerStart.x) / length) * distance,
      berth.y + ((berth.y - playerStart.y) / length) * distance,
      berth.rotation,
    );
    return this.elapsed >= DEPARTURE_SECONDS;
  }
}
