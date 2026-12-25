/** Things that open, throw, ring or hum: the curios with something to do to them. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Vec3 } from '../geometry';
import type { PropSculpt } from '../props/propSculpt';
import { LID_NAME, LID_OPEN_ANGLE, type CurioRecipe } from './curio';

const TAU = Math.PI * 2;
const GLOSS = { surface: 'gloss' } as const;
const FACING_FRONT: Vec3 = [Math.PI / 2, 0, 0];

// ---------------------------------------------------------------------------
// Strongbox
// ---------------------------------------------------------------------------

const boxIron = mixColours(PALETTE.metalDark, PALETTE.metalRust, 0.22);
const BOX: Vec3 = [0.56, 0.28, 0.36];

const strongbox: CurioRecipe = {
  sculpt: (sculptor) => {
    const [width, height, depth] = BOX;
    const wall = 0.03;
    sculptor.box([width, 0.05, depth], boxIron, { at: [0, 0.02, 0], ...GLOSS });
    for (const side of [-1, 1]) {
      sculptor.box([width, height, wall], boxIron, { at: [0, 0.02, side * (depth - wall) / 2], ...GLOSS });
      sculptor.box([wall, height, depth], boxIron, { at: [side * (width - wall) / 2, 0.02, 0], ...GLOSS });
      sculptor.box([0.045, height + 0.01, depth + 0.02], PALETTE.metalDark, { at: [side * 0.17, 0.015, 0], ...GLOSS });
      sculptor.limb([[side * (width / 2), 0.2, -0.07], [side * (width / 2 + 0.05), 0.15, -0.06], [side * (width / 2 + 0.05), 0.15, 0.06], [side * (width / 2), 0.2, 0.07]], 0.012, 0.012, PALETTE.metalPale, GLOSS);
      for (let rivet = 0; rivet < 3; rivet++) sculptor.lump([0.011, 0.011, 0.009], PALETTE.metalPale, { at: [side * 0.17, 0.06 + rivet * 0.09, depth / 2 + 0.012], ...GLOSS });
    }
    // Seen once the lid is up: lining, papers tied in tape, and something wrapped
    sculptor.box([width - 0.08, 0.1, depth - 0.08], PALETTE.monsterDark, { at: [0, 0.07, 0] });
    sculptor.box([0.2, 0.05, 0.15], PALETTE.paper, { at: [-0.1, 0.17, 0.02], turn: [0, 0.2, 0] });
    sculptor.box([0.022, 0.056, 0.155], PALETTE.crossRed, { at: [-0.1, 0.17, 0.02], turn: [0, 0.2, 0] });
    sculptor.lump([0.075, 0.05, 0.06], PALETTE.cultRobeDark, { at: [0.12, 0.19, 0] });
    sculptor.lump([0.03, 0.024, 0.026], PALETTE.innsmouthGold, { at: [0.12, 0.225, 0.02], ...GLOSS });
    // Lock
    sculptor.box([0.12, 0.13, 0.02], PALETTE.brass, { at: [0, 0.13, depth / 2 + 0.008], ...GLOSS });
    sculptor.box([0.018, 0.045, 0.008], PALETTE.soot, { at: [0, 0.16, depth / 2 + 0.02] });
  },
  moving: {
    name: LID_NAME, at: [0, 0.3, -0.18], openAngle: LID_OPEN_ANGLE,
    sculpt: (sculptor) => {
      const [width, , depth] = BOX;
      sculptor.box([width + 0.03, 0.045, depth + 0.02], shadeColour(boxIron, 1.25), { at: [0, 0, depth / 2], taper: [0.95, 0.93], ...GLOSS });
      for (const x of [-0.17, 0.17]) sculptor.box([0.045, 0.055, depth + 0.03], PALETTE.metalDark, { at: [x, 0, depth / 2], taper: [1, 0.95], ...GLOSS });
      sculptor.box([0.07, 0.075, 0.018], PALETTE.brass, { at: [0, -0.045, depth + 0.024], ...GLOSS });
      sculptor.box([width - 0.08, 0.004, depth - 0.08], PALETTE.soot, { at: [0, -0.004, depth / 2] });
    },
  },
};

// ---------------------------------------------------------------------------
// Floorboards and trapdoor
// ---------------------------------------------------------------------------

/** Five short boards that were taken up and never nailed down again. The middle one lifts right out of the way. */
const BOARD_PITCH = 0.165;
const looseBoards: CurioRecipe = {
  sculpt: (sculptor) => {
    const { rng } = sculptor;
    // The gap beneath: a flat darkness just above the floor, with an oilcloth parcel in it
    sculptor.box([0.62, 0.012, 0.84], PALETTE.monsterDark);
    sculptor.box([0.12, 0.03, 0.24], PALETTE.canvas, { at: [0, 0.012, 0.05], turn: [0, 0.1, 0], wobble: 0.006 });
    sculptor.box([0.126, 0.034, 0.018], PALETTE.crossRed, { at: [0, 0.011, 0.05], turn: [0, 0.1, 0] });
    const lifts: readonly (readonly [height: number, tilt: number, yaw: number])[] = [[0.02, 0, 0], [0.03, 0.035, 0.03], [0, 0, 0], [0.028, -0.05, -0.045], [0.02, 0, 0]];
    lifts.forEach(([height, tilt, yaw], index) => {
      if (index === 2) return;
      const x = (index - 2) * BOARD_PITCH;
      const length = rng.range(0.88, 0.98);
      sculptor.box([BOARD_PITCH - 0.018, 0.026, length], shadeColour(PALETTE.woodWeathered, rng.range(1.0, 1.25)), { at: [x, height, rng.range(-0.02, 0.02)], turn: [tilt, yaw, 0], wobble: 0.003 });
      for (const z of [-0.4, 0.4]) sculptor.lump([0.01, 0.008, 0.01], PALETTE.metalRust, { at: [x + 0.03, height + 0.028 - Math.sin(tilt) * z, z] });
    });
    // Drawn nails left lying
    for (const [x, z] of [[0.42, 0.25], [0.44, 0.31], [-0.42, -0.2]] as const) sculptor.strut([x, 0.012, z], [x + 0.05, 0.012, z + 0.03], 0.006, 0.004, PALETTE.metalRust, { sides: 3 });
  },
  moving: {
    name: LID_NAME, at: [0, 0.03, -0.45], turn: [-0.1, 0.02, 0], openAngle: LID_OPEN_ANGLE,
    sculpt: (sculptor) => {
      sculptor.box([BOARD_PITCH - 0.01, 0.026, 0.92], shadeColour(PALETTE.woodPale, 0.95), { at: [0, 0, 0.46], wobble: 0.003 });
      sculptor.box([0.07, 0.029, 0.03], shadeColour(PALETTE.woodPale, 0.5), { at: [0.03, 0, 0.9] }); // splintered where the bar went in
    },
  },
};

const HATCH = 0.74;
const trapdoor: CurioRecipe = {
  sculpt: (sculptor) => {
    const frame = shadeColour(PALETTE.woodDark, 1.1);
    const reach = HATCH / 2 + 0.05;
    sculptor.box([HATCH, 0.014, HATCH], PALETTE.monsterDark);
    // A ladder going down, drawn smaller and darker with every rung
    for (let rung = 0; rung < 4; rung++) {
      const fade = 1 - rung * 0.2;
      sculptor.box([0.34 * (1 - rung * 0.1), 0.006, 0.035], shadeColour(PALETTE.woodPale, fade * 0.75), { at: [0, 0.013, -0.24 + rung * 0.11] });
    }
    for (const side of [-1, 1]) {
      sculptor.strut([side * 0.17, 0.018, -0.34], [side * 0.11, 0.018, 0.16], 0.016, 0.01, shadeColour(PALETTE.woodPale, 0.6));
      sculptor.box([0.1, 0.05, HATCH + 0.2], frame, { at: [side * reach, 0, 0], wobble: 0.004 });
      sculptor.box([HATCH, 0.05, 0.1], frame, { at: [0, 0, side * reach], wobble: 0.004 });
    }
  },
  moving: {
    name: LID_NAME, at: [0, 0.035, -HATCH / 2], openAngle: LID_OPEN_ANGLE,
    sculpt: (sculptor) => {
      const planks = 4;
      for (let plank = 0; plank < planks; plank++) {
        const x = -HATCH / 2 + (HATCH * (plank + 0.5)) / planks;
        sculptor.box([HATCH / planks - 0.012, 0.035, HATCH - 0.02], shadeColour(PALETTE.woodWeathered, sculptor.rng.range(0.95, 1.2)), { at: [x, 0, HATCH / 2] });
      }
      for (const x of [-0.24, 0.24]) {
        sculptor.box([0.055, 0.012, 0.5], PALETTE.metalDark, { at: [x, 0.034, 0.26], ...GLOSS });
        sculptor.strut([x - 0.045, 0.036, 0], [x + 0.045, 0.036, 0], 0.024, 0.024, PALETTE.metalDark, { sides: 6, ...GLOSS });
        for (const z of [0.12, 0.28, 0.44]) sculptor.lump([0.014, 0.01, 0.014], PALETTE.metalPale, { at: [x, 0.048, z], ...GLOSS });
      }
      for (const z of [0.16, 0.58]) sculptor.box([HATCH - 0.08, 0.02, 0.06], shadeColour(PALETTE.woodWeathered, 0.6), { at: [0, -0.019, z] }); // battens beneath
      // The ring, lying to one side of its staple
      sculptor.box([0.09, 0.012, 0.05], PALETTE.metalDark, { at: [0, 0.034, 0.56], ...GLOSS });
      const ring = Array.from({ length: 9 }, (_, index): Vec3 => {
        const angle = (index / 8) * TAU;
        return [Math.sin(angle) * 0.065, 0.054 + (1 + Math.cos(angle)) * 0.012, 0.615 - Math.cos(angle) * 0.065];
      });
      sculptor.limb(ring, 0.012, 0.012, PALETTE.metalPale, { sides: 5, ...GLOSS });
    },
  },
};

// ---------------------------------------------------------------------------
// Lever
// ---------------------------------------------------------------------------

const PIVOT_HEIGHT = 0.4;
/** Rest and thrown positions lie equally either side of upright. */
const LEVER_LEAN = -LID_OPEN_ANGLE / 2;
const lever: CurioRecipe = {
  sculpt: (sculptor) => {
    const iron = mixColours(PALETTE.metalDark, PALETTE.pine, 0.3);
    sculptor.box([0.52, 0.09, 0.6], PALETTE.stoneDark, { wobble: 0.012, taper: [0.95, 0.95] });
    for (const x of [-0.2, 0.2]) for (const z of [-0.23, 0.23]) sculptor.tube(0.026, 0.026, 0.022, 6, PALETTE.metalPale, { at: [x, 0.09, z], ...GLOSS });
    // Two cheeks with a toothed brass quadrant between them
    for (const side of [-1, 1]) {
      sculptor.within({ at: [side * 0.085, 0.09, 0], turn: [0, Math.PI / 2, 0] }, () =>
        sculptor.extrude([[-0.24, 0], [0.24, 0], [0.2, 0.16], [0.09, 0.36], [-0.09, 0.36], [-0.2, 0.16]], 0.035, iron, GLOSS));
    }
    sculptor.strut([-0.14, PIVOT_HEIGHT, 0], [0.14, PIVOT_HEIGHT, 0], 0.036, 0.036, PALETTE.brass, { sides: 8, ...GLOSS });
    const arc = Array.from({ length: 9 }, (_, index): Vec3 => {
      const angle = -0.95 + (index / 8) * 1.9;
      return [0.135, PIVOT_HEIGHT + Math.cos(angle) * 0.25, Math.sin(angle) * 0.25];
    });
    sculptor.limb(arc, 0.018, 0.018, PALETTE.brass, GLOSS);
    for (const point of [arc[0]!, arc[8]!]) sculptor.strut(point, [0.12, PIVOT_HEIGHT - 0.06, point[2] * 0.6], 0.014, 0.014, PALETTE.brass, GLOSS);
    arc.forEach((point) => sculptor.box([0.02, 0.022, 0.014], PALETTE.brass, { at: [point[0], point[1] + 0.008, point[2]], ...GLOSS }));
    // What it works: a chain running down through the floor
    for (let link = 0; link < 5; link++) sculptor.box([link % 2 ? 0.012 : 0.034, 0.055, link % 2 ? 0.034 : 0.012], PALETTE.metalPale, { at: [-0.17, 0.09 + link * 0.045, 0.05], ...GLOSS });
  },
  moving: {
    name: LID_NAME, at: [0, PIVOT_HEIGHT, 0], turn: [-LEVER_LEAN, Math.PI, 0], openAngle: LID_OPEN_ANGLE,
    sculpt: (sculptor) => {
      sculptor.strut([0, -0.08, 0], [0, 0.56, 0], 0.024, 0.018, PALETTE.metalPale, { sides: 6, ...GLOSS });
      sculptor.lathe([[0.024, 0.5], [0.036, 0.54], [0.034, 0.68], [0.022, 0.715]], 7, PALETTE.lighthouseRed, GLOSS);
      sculptor.strut([0, 0.3, 0.035], [0, 0.55, 0.06], 0.009, 0.009, PALETTE.brass, { ...GLOSS, sides: 3 });
    },
  },
};

// ---------------------------------------------------------------------------
// The uncle's machine
// ---------------------------------------------------------------------------

/** After a design he found among a dead man's papers. It does not make things appear; it lets you see them. */
const machine: PropSculpt = (sculptor) => {
  const glass = mixColours(PALETTE.foam, PALETTE.seaShallow, 0.4);
  for (const x of [-0.36, 0.36]) for (const z of [-0.24, 0.24]) sculptor.lathe([[0.03, 0], [0.022, 0.05], [0.034, 0.2], [0.03, 0.32]], 6, PALETTE.woodDark, { at: [x, 0, z] });
  sculptor.box([0.86, 0.16, 0.62], mixColours(PALETTE.woodDark, PALETTE.roofTile, 0.35), { at: [0, 0.3, 0] });
  sculptor.box([0.9, 0.025, 0.66], PALETTE.brass, { at: [0, 0.46, 0], ...GLOSS });
  const deck = 0.485;
  // Dial, switches and a crank on the front
  sculptor.tube(0.095, 0.095, 0.025, 12, PALETTE.brass, { at: [-0.23, 0.38, 0.31], turn: FACING_FRONT, ...GLOSS });
  sculptor.tube(0.078, 0.078, 0.03, 12, PALETTE.salt, { at: [-0.23, 0.38, 0.31], turn: FACING_FRONT, mottle: 0.02 });
  sculptor.strut([-0.23, 0.37, 0.344], [-0.18, 0.42, 0.344], 0.007, 0.003, PALETTE.crossRed, { sides: 3 });
  for (let knob = 0; knob < 3; knob++) sculptor.tube(0.026, 0.02, 0.03, 7, knob === 1 ? PALETTE.lighthouseRed : PALETTE.soot, { at: [-0.03 + knob * 0.09, 0.38, 0.31], turn: FACING_FRONT, ...GLOSS });
  sculptor.limb([[0.43, 0.38, 0.05], [0.49, 0.38, 0.05], [0.49, 0.5, 0.05], [0.5, 0.5, 0.05]], 0.013, 0.013, PALETTE.metalPale, GLOSS);
  // Three valves, which light when it runs
  for (let valve = 0; valve < 3; valve++) {
    const at: Vec3 = [-0.32, deck, -0.2 + valve * 0.19];
    sculptor.tube(0.05, 0.045, 0.045, 8, PALETTE.soot, { at });
    sculptor.lathe([[0.016, 0.045], [0.022, 0.09], [0.014, 0.17]], 6, PALETTE.lamplight, { at, surface: 'glow' });
    for (let wire = 0; wire < 4; wire++) {
      const angle = (wire / 4) * TAU + 0.4;
      const around = (radius: number, y: number): Vec3 => [at[0] + Math.sin(angle) * radius, at[1] + y, at[2] + Math.cos(angle) * radius];
      sculptor.limb([around(0.038, 0.04), around(0.05, 0.13), around(0.03, 0.205), [at[0], at[1] + 0.235, at[2]]], 0.006, 0.005, glass, { sides: 3, ...GLOSS });
    }
  }
  // The heart of it: nested rings, no two in the same plane, round a light that is the wrong colour
  const heart: Vec3 = [0.12, deck + 0.4, -0.02];
  sculptor.lathe([[0.17, 0], [0.12, 0.04], [0.035, 0.07], [0.028, 0.14]], 10, PALETTE.brass, { at: [heart[0], deck, heart[2]], ...GLOSS });
  ([[0.27, [0, 0, 0]], [0.225, [1.05, 0.3, 0]], [0.18, [0.4, 1.25, 0.5]]] as const).forEach(([radius, turn], ringIndex) => {
    sculptor.within({ at: heart, turn: turn as Vec3 }, () => {
      const sides = 14;
      const at = (index: number): Vec3 => [Math.sin((index / sides) * TAU) * radius, Math.cos((index / sides) * TAU) * radius, 0];
      for (let index = 0; index < sides; index++) sculptor.strut(at(index), at(index + 1), 0.015, 0.015, ringIndex === 1 ? PALETTE.metalPale : PALETTE.brass, { sides: 4, ...GLOSS });
      for (const index of [0, 7]) sculptor.lump([0.024, 0.024, 0.024], PALETTE.innsmouthGold, { at: at(index), ...GLOSS });
    });
  });
  sculptor.lump([0.07, 0.085, 0.07], PALETTE.eldritch, { at: heart, surface: 'eldritch', wobble: 0.004 });
  // Coil, cable and pinned-down notes
  for (let turn = 0; turn < 6; turn++) sculptor.tube(0.048, 0.048, 0.017, 8, turn % 2 ? PALETTE.metalRust : PALETTE.brass, { at: [-0.13, deck + turn * 0.02, -0.21], ...GLOSS });
  sculptor.limb([[-0.13, deck + 0.12, -0.21], [-0.08, deck + 0.25, -0.18], [0.02, deck + 0.14, -0.1], [heart[0], deck + 0.12, heart[2]]], 0.009, 0.009, PALETTE.crossRed, { sides: 4 });
  sculptor.limb([[0.3, 0.36, -0.31], [0.34, 0.1, -0.38], [0.2, 0.02, -0.42], [-0.15, 0.02, -0.4]], 0.018, 0.018, PALETTE.tyre, { sides: 5 });
  sculptor.box([0.13, 0.005, 0.17], PALETTE.paper, { at: [-0.1, deck, 0.18], turn: [0, 0.3, 0] });
};

// ---------------------------------------------------------------------------
// Off ships
// ---------------------------------------------------------------------------

/** Salved whole, pedestal and all. */
const shipWheel: PropSculpt = (sculptor) => {
  const wood = mixColours(PALETTE.woodDark, PALETTE.roofTile, 0.35);
  sculptor.box([0.62, 0.05, 0.52], PALETTE.woodWeathered, { wobble: 0.006 });
  sculptor.box([0.26, 0.6, 0.2], wood, { at: [0, 0.05, -0.12], taper: [0.8, 0.85] });
  sculptor.box([0.3, 0.05, 0.25], PALETTE.brass, { at: [0, 0.05, -0.12], ...GLOSS });
  sculptor.box([0.24, 0.22, 0.2], wood, { at: [0, 0.65, -0.12], taper: [0.8, 0.8] });
  const centre: Vec3 = [0, 0.76, 0.1];
  sculptor.strut([0, 0.76, -0.12], [0, 0.76, 0.17], 0.035, 0.035, PALETTE.brass, { sides: 8, ...GLOSS });
  sculptor.within({ at: centre, turn: [-0.08, 0, 0.16] }, () => {
    const spokes = 8;
    const sides = 16;
    const at = (angle: number, radius: number): Vec3 => [Math.sin(angle) * radius, Math.cos(angle) * radius, 0];
    for (let index = 0; index < sides; index++) {
      const [from, to] = [(index / sides) * TAU, ((index + 1) / sides) * TAU];
      sculptor.strut(at(from, 0.315), at(to, 0.315), 0.036, 0.036, shadeColour(wood, 1.25), { sides: 5, isOpenEnded: true });
      sculptor.strut([...at(from, 0.315).slice(0, 2), 0.035] as unknown as Vec3, [...at(to, 0.315).slice(0, 2), 0.035] as unknown as Vec3, 0.01, 0.01, PALETTE.brass, { sides: 3, ...GLOSS });
    }
    for (let spoke = 0; spoke < spokes; spoke++) {
      const angle = (spoke / spokes) * TAU;
      sculptor.strut(at(angle, 0.06), at(angle, 0.31), 0.018, 0.022, wood, { sides: 5 });
      sculptor.strut(at(angle, 0.34), at(angle, 0.46), 0.017, 0.027, spoke === 0 ? PALETTE.brass : wood, { sides: 5, isOpenEnded: false });
    }
    sculptor.tube(0.095, 0.085, 0.07, 10, shadeColour(wood, 1.1), { at: [0, 0, -0.035], turn: FACING_FRONT });
    sculptor.tube(0.055, 0.04, 0.09, 8, PALETTE.brass, { at: [0, 0, -0.03], turn: FACING_FRONT, ...GLOSS });
  });
  // Weed that dried where it hung
  for (const [x, length] of [[-0.2, 0.2], [-0.14, 0.13], [0.24, 0.16]] as const) sculptor.sheet([[x, 0.56, 0.13], [x + 0.03, 0.56, 0.135], [x + 0.022, 0.56 - length, 0.14]], PALETTE.seaweed);
};

const BELL_HANG = 0.94;
const bellBronze = mixColours(PALETTE.brass, PALETTE.deepOneScale, 0.25);
/** From a wreck, by the verdigris. The view may swing the part named 'bell'. */
const shipBell: CurioRecipe = {
  sculpt: (sculptor) => {
    const oak = PALETTE.woodWeathered;
    sculptor.box([0.82, 0.07, 0.4], shadeColour(oak, 0.8), { wobble: 0.006 });
    for (const side of [-1, 1]) {
      sculptor.box([0.09, 0.98, 0.11], oak, { at: [side * 0.33, 0.06, 0], wobble: 0.005 });
      for (const z of [-1, 1]) sculptor.strut([side * 0.33, 0.07, z * 0.17], [side * 0.33, 0.34, z * 0.04], 0.026, 0.026, oak);
      sculptor.box([0.1, 0.03, 0.125], PALETTE.metalDark, { at: [side * 0.33, 0.8, 0], ...GLOSS });
    }
    sculptor.box([0.88, 0.1, 0.14], shadeColour(oak, 1.12), { at: [0, 1.02, 0], wobble: 0.005 });
    sculptor.strut([0, 0.93, 0], [0, 1.03, 0], 0.03, 0.03, PALETTE.metalDark, { sides: 6 });
    for (const z of [-0.05, 0.05]) sculptor.box([0.07, 0.1, 0.02], PALETTE.metalDark, { at: [0, 0.93, z], ...GLOSS });
  },
  moving: {
    name: 'bell', at: [0, BELL_HANG, 0], openAngle: 0.5,
    sculpt: (sculptor) => {
      const y = (value: number): number => value - 0.4;
      sculptor.lathe([[0.215, y(0)], [0.2, y(0.025)], [0.155, y(0.09)], [0.125, y(0.2)], [0.105, y(0.29)], [0.05, y(0.335)], [0.03, y(0.4)]], 12, bellBronze, GLOSS);
      sculptor.lathe([[0.162, y(0.075)], [0.155, y(0.1)]], 12, shadeColour(bellBronze, 1.45), { stretch: [1.03, 1.03], ...GLOSS });
      sculptor.lathe([[0.13, y(0.2)], [0.127, y(0.222)]], 12, shadeColour(bellBronze, 1.45), { stretch: [1.03, 1.03], ...GLOSS });
      // The name, filed off but for a stroke or two
      for (const [x, height] of [[-0.05, 0.05], [-0.015, 0.035], [0.05, 0.05]] as const) sculptor.box([0.01, height, 0.006], shadeColour(bellBronze, 0.45), { at: [x, y(0.125), 0.147 - Math.abs(x) * 0.25], turn: [-0.25, 0, 0] });
      for (let stain = 0; stain < 4; stain++) {
        const angle = stain * 1.7 + 0.5;
        const point = (offset: number, radius: number, height: number): Vec3 => [Math.sin(angle + offset) * radius, y(height), Math.cos(angle + offset) * radius];
        sculptor.sheet([point(-0.12, 0.219, 0.012), point(0.12, 0.219, 0.012), point(0.04, 0.142, 0.17)], PALETTE.cultRobe);
      }
      sculptor.strut([0, y(0.2), 0], [0, y(-0.02), 0], 0.012, 0.012, PALETTE.metalDark);
      sculptor.lump([0.036, 0.036, 0.036], PALETTE.metalDark, { at: [0, y(-0.03), 0], ...GLOSS });
      sculptor.limb([[0, y(-0.05), 0], [0.01, y(-0.16), 0.02], [0, y(-0.27), 0.02]], 0.013, 0.013, PALETTE.rope, { sides: 5 });
      sculptor.lump([0.025, 0.032, 0.025], PALETTE.rope, { at: [0, y(-0.28), 0.02] });
    },
  },
};

export const CONTRIVANCE_CURIOS = {
  strongbox, trapdoor, lever,
  loose_boards: looseBoards,
  machine: { sculpt: machine },
  ship_wheel: { sculpt: shipWheel },
  ship_bell: shipBell,
} satisfies Record<string, CurioRecipe>;
