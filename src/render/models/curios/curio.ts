/**
 * The shape shared by every curio recipe. A curio is drawn like any other static model;
 * one that opens, tips or swings also describes its moving part, which becomes a named
 * child hinged at its own origin and turning about its own x axis.
 */
import type { PropSculpt } from '../props/propSculpt';
import type { Sculptor, Vec3 } from '../geometry';

/** The part the world view swings open. Shared with containers, which use the same name and angle. */
export const LID_NAME = 'lid';
/** What the view turns a lid by, about its local x axis. Moving parts are designed around this angle. */
export const LID_OPEN_ANGLE = -1.25;

export interface MovingPart {
  name: string;
  /** Where the hinge is. */
  at: Vec3;
  /** Orientation at rest; the part then turns about its own x axis. */
  turn?: Vec3;
  /** `rotation.x` once used, for `userData.openAngle`. */
  openAngle: number;
  sculpt: (sculptor: Sculptor) => void;
}

export interface CurioRecipe {
  sculpt: PropSculpt;
  moving?: MovingPart;
}
