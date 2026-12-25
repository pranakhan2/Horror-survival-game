/** Finds a fitting place for each kind of omen near the player, or finds that there is none. */
import type { GridPoint } from '../../../core/grid';
import type { SimContext } from '../../context';
import type { OmenKind } from '../../events';
import { stageFootsteps, stageWhisper } from './closeBehind';
import { stageCrossing } from './crossing';
import { stageFigure } from './figures';
import { stageBell, stageDoor, stageWatcher } from './houses';
import { stageBirds, stageCry, stageLamps, stageShape } from './nature';
import { Surroundings, lookAround } from './surroundings';

/** Where an omen happens, and where it is going. */
export interface Placement {
  tile: GridPoint | null;
  towards: GridPoint | null;
}

const STAGERS: Readonly<Record<OmenKind, (scene: Surroundings) => Placement | null>> = {
  figure_in_fog: stageFigure, crossing: stageCrossing, watcher_at_window: stageWatcher, shape_in_water: stageShape, birds_rise: stageBirds,
  lamps_flicker: stageLamps, door_slams: stageDoor, distant_cry: stageCry, bell_tolls: stageBell, footsteps_behind: stageFootsteps,
  whisper_close: stageWhisper,
};

export const OMEN_KINDS = Object.keys(STAGERS) as OmenKind[];

/** A place for this kind of omen here and now, or null when it would make no sense. */
export function findPlace(context: SimContext, kind: OmenKind): Placement | null {
  return STAGERS[kind](lookAround(context));
}
