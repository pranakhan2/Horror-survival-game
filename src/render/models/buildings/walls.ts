/**
 * Walls: cladding, windows and door openings.
 *
 * A wall is sculpted in its own frame: x runs along it, y is up, the outer face
 * lies on z = 0 with the outdoors towards +Z, and the thickness goes back to
 * z = -WALL_THICKNESS. `buildings/index.ts` turns that frame to face each side.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';

export const WALL_THICKNESS = 0.24;
export const DOOR_WIDTH = 0.8;
export const DOOR_HEIGHT = 1.42;

export type Cladding = 'clapboard' | 'shingle' | 'stone' | 'brick' | 'log' | 'board' | 'concrete';

export interface WallLook {
  cladding: Cladding;
  colour: number;
  trim: number;
  height: number;
  /** Colour of the plaster or boards inside. */
  interior: number;
  /** A broken wall loses its top in ragged steps. */
  isBroken: boolean;
}

export interface WallOpening {
  type: 'window' | 'door';
  /** Centre along the wall. */
  x: number;
  width: number;
  bottom: number;
  top: number;
  isBoarded?: boolean;
  /** Pointed top, for the chapel. */
  isArched?: boolean;
}

interface Panel {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** Sculpts one straight wall, centred on x = 0, around its openings. */
export function sculptWall(sculptor: Sculptor, length: number, openings: readonly WallOpening[], look: WallLook): void {
  const half = length / 2;
  const sorted = [...openings].sort((a, b) => a.x - b.x);
  let cursor = -half;
  for (const opening of sorted) {
    const left = opening.x - opening.width / 2;
    const right = opening.x + opening.width / 2;
    sculptPanel(sculptor, { left: cursor, right: left, bottom: 0, top: look.height }, look);
    const isOpenTopped = look.isBroken && sculptor.rng.chance(0.7);
    if (opening.bottom > 0) sculptPanel(sculptor, { left, right, bottom: 0, top: opening.bottom }, { ...look, isBroken: false });
    if (!isOpenTopped && opening.top < look.height) sculptPanel(sculptor, { left, right, bottom: opening.top, top: look.height }, { ...look, isBroken: false });
    cursor = right;
  }
  sculptPanel(sculptor, { left: cursor, right: half, bottom: 0, top: look.height }, look);
  if (look.cladding !== 'log') sculptCornerPosts(sculptor, half, look);
}

function sculptPanel(sculptor: Sculptor, panel: Panel, look: WallLook): void {
  const width = panel.right - panel.left;
  if (width < 0.02) return;
  if (look.isBroken) {
    const pieces = Math.max(1, Math.round(width / 0.45));
    let remaining = sculptor.rng.range(0.4, 1);
    for (let piece = 0; piece < pieces; piece++) {
      remaining = Math.min(1, Math.max(0.2, remaining + sculptor.rng.range(-0.38, 0.38)));
      const left = panel.left + (width * piece) / pieces;
      sculptCladPanel(sculptor, { left, right: left + width / pieces, bottom: panel.bottom, top: panel.top * remaining }, look);
    }
    return;
  }
  sculptCladPanel(sculptor, panel, look);
}

function sculptCladPanel(sculptor: Sculptor, panel: Panel, look: WallLook): void {
  if (look.cladding !== 'log') {
    // The structural core; its back is the interior wall and its top shows when the roof is lifted.
    const core = look.cladding === 'stone' || look.cladding === 'brick' || look.cladding === 'concrete' ? look.colour : look.interior;
    sculptor.box([panel.right - panel.left, panel.top - panel.bottom, WALL_THICKNESS - 0.03], mixColours(core, look.interior, 0.5), {
      at: [(panel.left + panel.right) / 2, panel.bottom, -WALL_THICKNESS / 2 - 0.015], mottle: 0.04,
    });
  }
  CLADDING_SCULPTS[look.cladding](sculptor, panel, look);
}

const CLADDING_SCULPTS: Record<Cladding, (sculptor: Sculptor, panel: Panel, look: WallLook) => void> = {
  clapboard: (sculptor, panel, look) => sculptCourses(sculptor, panel, { courseHeight: 0.135, pieceWidth: Infinity, colour: look.colour, contrast: 0.07 }),
  shingle: (sculptor, panel, look) => sculptCourses(sculptor, panel, { courseHeight: 0.17, pieceWidth: 0.34, colour: look.colour, contrast: 0.15 }),

  board: (sculptor, panel, look) => {
    const width = panel.right - panel.left;
    const boards = Math.max(1, Math.round(width / 0.17));
    for (let board = 0; board < boards; board++) {
      const left = panel.left + (width * board) / boards;
      const right = left + width / boards - 0.012;
      const proud = sculptor.rng.range(-0.004, 0.018);
      const ragged = panel.bottom === 0 ? sculptor.rng.range(-0.02, 0.05) : 0;
      const colour = mixColours(look.colour, PALETTE.woodWeathered, sculptor.rng.range(0, 0.4));
      sculptor.facet([[left, panel.bottom + ragged, proud], [right, panel.bottom + ragged, proud], [right, panel.top, proud], [left, panel.top, proud]], colour, { mottle: 0.12 });
    }
  },

  stone: (sculptor, panel, look) => sculptMasonry(sculptor, panel, look.colour, { courseHeight: 0.24, stoneWidth: 0.4, roughness: 0.035 }),
  brick: (sculptor, panel, look) => sculptMasonry(sculptor, panel, look.colour, { courseHeight: 0.15, stoneWidth: 0.34, roughness: 0.012 }),

  log: (sculptor, panel, look) => {
    const radius = 0.115;
    const logs = Math.max(1, Math.round((panel.top - panel.bottom) / (radius * 1.8)));
    const spacing = (panel.top - panel.bottom) / logs;
    for (let log = 0; log < logs; log++) {
      const height = panel.bottom + spacing * (log + 0.5);
      const colour = shadeColour(look.colour, sculptor.rng.range(0.82, 1.12));
      sculptor.strut([panel.left, height, -WALL_THICKNESS / 2], [panel.right, height, -WALL_THICKNESS / 2], radius, radius, colour, { sides: 6 });
    }
  },

  concrete: (sculptor, panel, look) => {
    const width = panel.right - panel.left;
    const slabs = Math.max(1, Math.round(width / 0.95));
    for (let slab = 0; slab < slabs; slab++) {
      const left = panel.left + (width * slab) / slabs;
      const right = left + width / slabs - 0.015;
      sculptor.facet([[left, panel.bottom, 0], [right, panel.bottom, 0], [right, panel.top, 0], [left, panel.top, 0]], look.colour, { mottle: 0.05 });
      if (sculptor.rng.chance(0.6)) { // damp running down from the coping
        const x = sculptor.rng.range(left + 0.08, Math.max(left + 0.09, right - 0.08));
        const length = (panel.top - panel.bottom) * sculptor.rng.range(0.3, 0.85);
        sculptor.facet([[x - 0.02, panel.top - length, 0.006], [x + 0.03, panel.top - length, 0.006], [x + 0.08, panel.top, 0.006], [x - 0.07, panel.top, 0.006]], shadeColour(look.colour, 0.74));
      }
    }
  },
};

/** Overlapping horizontal courses: each one leans out at the bottom and shadows the one beneath. */
function sculptCourses(sculptor: Sculptor, panel: Panel, course: { courseHeight: number; pieceWidth: number; colour: number; contrast: number }): void {
  const height = panel.top - panel.bottom;
  const width = panel.right - panel.left;
  const courses = Math.max(1, Math.round(height / course.courseHeight));
  const pieces = Number.isFinite(course.pieceWidth) ? Math.max(1, Math.round(width / course.pieceWidth)) : Math.max(1, Math.round(width / 1.7));
  const lap = 0.032;
  for (let row = 0; row < courses; row++) {
    const low = panel.bottom + (height * row) / courses;
    const high = panel.bottom + (height * (row + 1)) / courses;
    for (let piece = 0; piece < pieces; piece++) {
      const left = panel.left + (width * piece) / pieces;
      const right = panel.left + (width * (piece + 1)) / pieces;
      const colour = shadeColour(course.colour, 1 + sculptor.rng.range(-course.contrast, course.contrast));
      sculptor.facet([[left, low, lap], [right, low, lap], [right, high, 0], [left, high, 0]], colour, { mottle: 0.02 });
    }
    sculptor.facet([[panel.left, low, 0], [panel.right, low, 0], [panel.right, low, lap], [panel.left, low, lap]], shadeColour(course.colour, 0.55));
  }
}

/** Staggered courses of separate stones, some standing proud of the wall. */
function sculptMasonry(sculptor: Sculptor, panel: Panel, colour: number, bond: { courseHeight: number; stoneWidth: number; roughness: number }): void {
  const { rng } = sculptor;
  const courses = Math.max(1, Math.round((panel.top - panel.bottom) / bond.courseHeight));
  const height = (panel.top - panel.bottom) / courses;
  for (let row = 0; row < courses; row++) {
    let left = panel.left;
    while (left < panel.right - 0.01) {
      const wanted = bond.stoneWidth * rng.range(0.65, 1.3);
      const right = panel.right - left - wanted < bond.stoneWidth * 0.5 ? panel.right : left + wanted;
      const gap = 0.012;
      const proud = 0.008 + rng.range(0, bond.roughness);
      const tone = mixColours(shadeColour(colour, rng.range(0.82, 1.14)), PALETTE.stoneMossy, row === 0 ? 0.4 : rng.range(0, 0.18));
      const low = panel.bottom + row * height + gap;
      const high = panel.bottom + (row + 1) * height;
      const face: Vec3[] = [[left + gap, low, proud], [right, low, proud], [right, high, proud], [left + gap, high, proud]];
      sculptor.facet(face, tone, { wobble: bond.roughness * 0.3 });
      left = right;
    }
  }
}

function sculptCornerPosts(sculptor: Sculptor, half: number, look: WallLook): void {
  const isMasonry = look.cladding === 'stone' || look.cladding === 'brick' || look.cladding === 'concrete';
  if (isMasonry || look.isBroken) return;
  for (const side of [-1, 1]) {
    sculptor.box([0.1, look.height, 0.055], look.trim, { at: [side * (half - 0.03), 0, 0.015] });
  }
  sculptor.box([half * 2, 0.08, 0.05], look.trim, { at: [0, look.height - 0.08, 0.015] });
}

/** Frame, dark glass and glazing bars; or the boards nailed over them. */
export function sculptWindow(sculptor: Sculptor, opening: WallOpening, look: WallLook): void {
  const { rng } = sculptor;
  const { x, width, bottom, top } = opening;
  const height = top - bottom;
  sculptor.box([width, height, 0.05], PALETTE.glassDark, { at: [x, bottom, -WALL_THICKNESS * 0.45], surface: 'windows', mottle: 0.12 });
  const frame = 0.055;
  for (const side of [-1, 1]) sculptor.box([frame, height, 0.1], look.trim, { at: [x + side * (width / 2 - frame / 2), bottom, 0.005] });
  sculptor.box([width + 0.12, 0.05, 0.16], look.trim, { at: [x, bottom - 0.035, 0.02] });
  sculptor.box([width + 0.08, 0.07, 0.12], look.trim, { at: [x, top - 0.03, 0.01] });
  sculptor.box([0.028, height, 0.04], look.trim, { at: [x, bottom, -0.06] });
  sculptor.box([width, 0.03, 0.04], look.trim, { at: [x, bottom + height * 0.5, -0.06] });
  if (opening.isArched) {
    sculptor.extrude([[x - width / 2 - 0.04, top], [x + width / 2 + 0.04, top], [x, top + width * 0.6]], 0.08, look.trim, { at: [0, 0, 0.02] });
    sculptor.extrude([[x - width / 2 + 0.06, top + 0.02], [x + width / 2 - 0.06, top + 0.02], [x, top + width * 0.45]], 0.09, PALETTE.glassDark, { at: [0, 0, 0.025], surface: 'windows' });
  }
  if (opening.isBoarded) {
    for (let plank = 0; plank < 3; plank++) {
      sculptor.box([width + rng.range(0.12, 0.25), 0.1, 0.03], shadeColour(PALETTE.woodWeathered, rng.range(0.85, 1.15)), {
        at: [x + rng.range(-0.03, 0.03), bottom + height * (0.12 + plank * 0.3), 0.075], turn: [0, 0, rng.range(-0.2, 0.2)],
      });
    }
  }
}

/** Jambs, lintel and a worn step. The leaf itself is a separate swinging mesh. */
export function sculptDoorway(sculptor: Sculptor, opening: WallOpening, look: WallLook): void {
  const { x, width, top } = opening;
  const jamb = 0.08;
  for (const side of [-1, 1]) {
    sculptor.box([jamb, top, WALL_THICKNESS + 0.08], look.trim, { at: [x + side * (width / 2 + jamb / 2 - 0.02), 0, -WALL_THICKNESS / 2] });
  }
  sculptor.box([width + jamb * 2 + 0.1, 0.12, WALL_THICKNESS + 0.12], look.trim, { at: [x, top, -WALL_THICKNESS / 2] });
  sculptor.box([width + 0.22, 0.07, 0.34], PALETTE.stone, { at: [x, 0, 0.16], wobble: 0.012 });
}
