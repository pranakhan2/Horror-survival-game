/**
 * What people do to a house when they mean to last the night in it: boards over
 * the windows, planks across the door, and the furniture shoved up behind it.
 *
 * Everything is sculpted in a wall's own frame (see walls.ts). Raw, pale wood
 * throughout, so that a barred building is told from an open one at a glance.
 */
import { PALETTE } from '../../palette';
import { sculptCrate } from '../containers';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { WALL_THICKNESS, type WallOpening } from './walls';

const BOARD_THICKNESS = 0.035;
/** In front of window frames, sills and any old boards already there. */
const OUTSIDE_FACE = 0.125;
const INSIDE_FACE = -WALL_THICKNESS - 0.035;
/** The yellow of new timber, which keeps boards legible against pale plaster and white clapboard. */
const FRESH_CUT = PALETTE.hay;
/** Clear of the lintel and jambs. */
const DOOR_OUTSIDE_FACE = 0.09;

/** One rough board with a nail at each end. */
function sculptBoard(sculptor: Sculptor, board: { x: number; y: number; z: number; length: number; width: number; tilt: number }): void {
  const { rng } = sculptor;
  const outward = board.z > 0 ? 1 : -1;
  sculptor.within({ at: [board.x, board.y, board.z], turn: [0, 0, board.tilt] }, () => {
    const colour = shadeColour(mixColours(PALETTE.woodPale, FRESH_CUT, rng.range(0.3, 0.6)), rng.range(1, 1.22));
    sculptor.box([board.length, board.width, BOARD_THICKNESS], colour, { at: [0, -board.width / 2, 0], wobble: 0.008 });
    for (const end of [-1, 1]) {
      const x = end * (board.length / 2 - 0.07);
      const z = outward * (BOARD_THICKNESS / 2 + 0.01);
      const corners: Vec3[] = [[x - 0.018, -0.018, z], [x + 0.018, -0.018, z], [x + 0.018, 0.018, z], [x - 0.018, 0.018, z]];
      sculptor.facet(outward > 0 ? corners : corners.reverse(), PALETTE.metalDark);
    }
  });
}

/** Uneven boards over one window, on both faces of the wall, with gaps left to look through. */
export function sculptWindowBoards(sculptor: Sculptor, opening: WallOpening): void {
  const { rng } = sculptor;
  const height = opening.top - opening.bottom + (opening.isArched ? opening.width * 0.35 : 0);
  for (const z of [OUTSIDE_FACE, INSIDE_FACE]) {
    const count = Math.max(2, Math.round(height / 0.21));
    const gapBoard = rng.int(0, count - 1); // this one was cut narrow, or split
    for (let index = 0; index < count; index++) {
      sculptBoard(sculptor, {
        x: opening.x + rng.range(-0.04, 0.04),
        y: opening.bottom + (height * (index + 0.5)) / count,
        z: z + (index % 2) * 0.012 * Math.sign(z),
        length: opening.width + rng.range(0.16, 0.36),
        width: index === gapBoard ? 0.09 : rng.range(0.14, 0.18),
        tilt: rng.range(-0.11, 0.11),
      });
    }
  }
}

/** Planks across the doorway outside, and a heap of whatever was to hand behind it. */
export function sculptDoorBarricade(sculptor: Sculptor, opening: WallOpening): void {
  const { rng } = sculptor;
  const tilts = [0.1, -0.16, 0.07, -0.09];
  for (const z of [DOOR_OUTSIDE_FACE, INSIDE_FACE]) {
    tilts.forEach((tilt, index) => {
      sculptBoard(sculptor, {
        x: opening.x + rng.range(-0.04, 0.04),
        y: opening.bottom + 0.26 + index * 0.32,
        z: z + (index % 2) * 0.014 * Math.sign(z),
        length: opening.width + rng.range(0.24, 0.42),
        width: rng.range(0.13, 0.18),
        tilt: tilt + rng.range(-0.04, 0.04),
      });
    });
  }
  sculptor.within({ at: [opening.x, 0.02, -WALL_THICKNESS] }, () => sculptFurnitureHeap(sculptor));
}

/** Pushed up against the door from inside; the door is towards +Z. */
function sculptFurnitureHeap(sculptor: Sculptor): void {
  const { rng } = sculptor;
  // A chest of drawers with its back to the door
  sculptor.within({ at: [0.1, 0, -0.32], turn: [0, 0.07, 0] }, () => {
    const wood = shadeColour(PALETTE.woodWeathered, 1.15);
    sculptor.box([0.78, 0.74, 0.38], wood);
    sculptor.box([0.86, 0.05, 0.44], PALETTE.woodPale, { at: [0, 0.74, 0] });
    for (let drawer = 0; drawer < 3; drawer++) {
      sculptor.box([0.68, 0.19, 0.03], shadeColour(wood, 1.2), { at: [0, 0.06 + drawer * 0.225, -0.2] });
      for (const side of [-1, 1]) sculptor.box([0.05, 0.035, 0.03], PALETTE.brass, { at: [side * 0.2, 0.14 + drawer * 0.225, -0.225], surface: 'gloss' });
    }
  });
  // Crates in front and on top
  sculptor.within({ at: [0.32, 0, -0.76], turn: [0, 0.3, 0] }, () => sculptCrate(sculptor, 0.42, 0.38, PALETTE.woodPale));
  sculptor.within({ at: [-0.08, 0.79, -0.32], turn: [0, -0.25, 0] }, () => sculptCrate(sculptor, 0.34, 0.28, PALETTE.woodPale));
  // A chair wedged on its side against the lot
  sculptor.within({ at: [-0.24, 0.24, -0.72], turn: [0.5, 0.5, 1.35] }, () => {
    sculptor.box([0.34, 0.045, 0.34], PALETTE.woodPale);
    for (const x of [-0.14, 0.14]) {
      for (const z of [-0.14, 0.14]) sculptor.box([0.04, 0.3, 0.04], PALETTE.woodWeathered, { at: [x, -0.3, z] });
      sculptor.box([0.04, 0.42, 0.04], PALETTE.woodWeathered, { at: [x, 0.04, -0.15] });
    }
    for (const y of [0.2, 0.36]) sculptor.box([0.3, 0.07, 0.025], PALETTE.woodPale, { at: [0, y, -0.15] });
  });
  // Two props braced between the floor and the door
  for (const side of [-1, 1]) {
    sculptor.strut([side * 0.5, 0, -0.85 - rng.range(0, 0.12)], [side * 0.38, 1.12, -0.05], 0.042, 0.036, shadeColour(PALETTE.woodPale, 1.12));
  }
}
