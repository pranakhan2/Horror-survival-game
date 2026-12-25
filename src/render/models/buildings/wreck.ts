/**
 * The wreck: a small coastal freighter of the fifties, hard aground and long since
 * written off. Drawn on the same contract as any building (see buildings/index.ts):
 * the shell is `body`, everything from the weather deck up is `roof`, so that going
 * below lifts the deck away. There is no `door` pivot, only a hole in the plating.
 */
import * as THREE from 'three';
import { mixSeeds, Rng } from '../../../core/rng';
import type { Building } from '../../../world/types';
import type { BuildingModel } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, Sculptor, shadeColour, type Vec2, type Vec3 } from '../geometry';
import { sculptDoorBarricade } from './barricades';
import {
  BREACH, DECK_HEIGHT, LINING_INSET, planHull, platePoint, ROUNDED_LENGTH, TORN_BULKHEAD_INSET, TORN_BULKHEAD_THICKNESS,
  type HullPlan, type PlateFrame,
} from './hullForm';
import { sculptUpperworks } from './wreckDeck';

const GLOSS = { surface: 'gloss' } as const;
const PORTHOLE = { height: 1.17, radius: 0.15 };
/** Hidden inside the double skin just under the view's cutaway, so that a cut wall shows a solid top. */
const CUT_CAP_HEIGHT = 0.735;
const RUST = PALETTE.metalRust;
/** The colours of a compartment: a hospital green gone chalky, and rust. */
const LINING = mixColours(PALETTE.paintFaded[2], PALETTE.metalPale, 0.35);

interface Porthole extends PlateFrame {
  /** Distance from the plating back to the lining. */
  depth: number;
}

/** Raises the wreck from its footprint. The result's origin is the footprint's north-west corner. */
export function createWreckModel(building: Building): BuildingModel {
  const plan = planHull(building);
  const rng = new Rng(mixSeeds(building.styleSeed, 0x5ea));
  const paint = rng.pick([
    mixColours(PALETTE.hullBlue, PALETTE.metalDark, 0.25), mixColours(PALETTE.pine, PALETTE.metalPale, 0.25),
    mixColours(PALETTE.soot, PALETTE.hullBlue, 0.45), mixColours(PALETTE.paintFaded[5], PALETTE.hullBlue, 0.4),
  ]);
  const portholes = placePortholes(plan);
  const { w, h } = building.footprint;
  const shipFrame = { at: [w / 2, 0, h / 2] as Vec3, turn: [0, plan.heading, 0] as Vec3 };
  const sculptPart = (name: string, sculpt: (sculptor: Sculptor) => void): THREE.Group => {
    const sculptor = new Sculptor(rng.fork(name));
    sculptor.within(shipFrame, () => sculpt(sculptor));
    const part = sculptor.build({ groundShade: 0.6, groundShadeHeight: 0.5 });
    part.name = name;
    return part;
  };

  const body = new THREE.Group();
  body.name = 'body';
  body.add(
    sculptPart('floor', (sculptor) => sculptDeckPlates(sculptor, plan)),
    sculptPart('shell', (sculptor) => {
      sculptShell(sculptor, plan, paint);
      sculptLining(sculptor, plan);
      if (plan.aft === 'torn') sculptTornEnd(sculptor, plan, paint);
      sculptor.within(plan.breach, () => sculptBreach(sculptor));
      for (const porthole of portholes) sculptor.within(porthole, () => sculptPorthole(sculptor, porthole));
    }),
    sculptPart('details', (sculptor) => sculptTideGrowth(sculptor, plan)),
  );
  const roof = new THREE.Group();
  roof.name = 'roof';
  roof.add(sculptPart('upperworks', (sculptor) => sculptUpperworks(sculptor, plan, paint)));

  const toBuilding = new THREE.Matrix4().makeRotationY(plan.heading).setPosition(w / 2, 0, h / 2);
  const lightPoints = portholes.map(({ at, turn }) =>
    new THREE.Vector3(0, PORTHOLE.height, 0.1).applyEuler(new THREE.Euler(...turn)).add(new THREE.Vector3(at[0], 0, at[2])).applyMatrix4(toBuilding));
  return {
    body, roof, lightPoints,
    doorBarricade: sculptPart('doorBarricade', (sculptor) => sculptor.within(plan.breach, () =>
      sculptDoorBarricade(sculptor, { type: 'door', x: 0, width: BREACH.halfWidth * 2, bottom: 0, top: BREACH.top }))),
    windowBoards: sculptPart('windowBoards', (sculptor) => {
      for (const porthole of portholes) sculptor.within(porthole, () => sculptDeadlight(sculptor, porthole));
    }),
  };
}

// ---------------------------------------------------------------------------
// Shell plating
// ---------------------------------------------------------------------------

function isStraight(plan: HullPlan, panel: number): boolean {
  const [from, to] = [plan.stations[panel]!, plan.stations[panel + 1]!];
  return from.rail[0] === to.rail[0];
}

function* panelsOf(plan: HullPlan): Generator<number> {
  for (let panel = 0; panel + 1 < plan.stations.length; panel++) yield panel;
}

function placePortholes(plan: HullPlan): Porthole[] {
  const portholes: Porthole[] = [];
  let sinceLast = 1;
  for (const panel of panelsOf(plan)) {
    sinceLast++;
    if (panel === plan.breachedPanel || !isStraight(plan, panel) || sinceLast < 2) continue;
    const at = platePoint(plan, panel, 0.5, PORTHOLE.height);
    const side = Math.sign(at[0]);
    portholes.push({ at: [at[0], 0, at[2]], turn: [0, (side * Math.PI) / 2, 0], depth: Math.abs(at[0]) - (plan.beam / 2 - LINING_INSET) });
    sinceLast = 0;
  }
  return portholes;
}

/** Seams between strakes at one station: two under water, the painted line, three above it. */
function seamHeights(plan: HullPlan, station: number): number[] {
  const [x, z] = plan.stations[station]!.rail;
  const line = plan.waterlineAt(x, z);
  const above = (DECK_HEIGHT - line - 0.05) / 3;
  return [-0.12, line * 0.48, line, line + 0.05, line + 0.05 + above, line + 0.05 + above * 2, DECK_HEIGHT];
}

const LINE_STRAKE = 2;

function strakeColour(sculptor: Sculptor, strake: number, paint: number): number {
  const { rng } = sculptor;
  if (strake === LINE_STRAKE) return mixColours(PALETTE.clapboardWhite, RUST, rng.range(0.15, 0.5));
  if (strake > LINE_STRAKE) return shadeColour(mixColours(paint, RUST, rng.chance(0.22) ? rng.range(0.4, 0.7) : rng.range(0.02, 0.18)), rng.range(0.92, 1.1));
  const antifouling = mixColours(PALETTE.crossRed, RUST, rng.range(0.4, 0.8));
  return strake === 0 ? mixColours(antifouling, PALETTE.seaweed, rng.range(0.35, 0.65)) : shadeColour(antifouling, 0.92);
}

function sculptShell(sculptor: Sculptor, plan: HullPlan, paint: number): void {
  const { rng } = sculptor;
  for (const panel of panelsOf(plan)) {
    const [here, next] = [seamHeights(plan, panel), seamHeights(plan, panel + 1)];
    for (let strake = 0; strake + 1 < here.length; strake++) {
      let [low, lowNext] = [here[strake]!, next[strake]!];
      const [high, highNext] = [here[strake + 1]!, next[strake + 1]!];
      if (panel === plan.breachedPanel) {
        if (high <= BREACH.top) continue;
        [low, lowNext] = [Math.max(low, BREACH.top), Math.max(lowNext, BREACH.top)];
      }
      // Clinker-fashion: each plate's lower edge stands proud and throws a line of shadow.
      const lap = strake === LINE_STRAKE ? 0.012 : 0.026;
      const colour = strakeColour(sculptor, strake, paint);
      sculptor.facet([platePoint(plan, panel, 0, low, lap), platePoint(plan, panel, 1, lowNext, lap), platePoint(plan, panel, 1, highNext), platePoint(plan, panel, 0, high)], colour, { mottle: 0.05 });
      if (strake > 0) sculptor.facet([platePoint(plan, panel, 0, low), platePoint(plan, panel, 1, lowNext), platePoint(plan, panel, 1, lowNext, lap), platePoint(plan, panel, 0, low, lap)], shadeColour(colour, 0.5));
    }
    if (panel === plan.breachedPanel) continue;
    sculptButtStrap(sculptor, plan, panel, paint);
    if (rng.chance(0.8)) sculptRustStreak(sculptor, plan, panel, rng.range(0.15, 0.85), DECK_HEIGHT - 0.02, rng.range(0.45, 1.05));
  }
}

/** The upright joint between two plates, with its rivets. */
function sculptButtStrap(sculptor: Sculptor, plan: HullPlan, panel: number, paint: number): void {
  const bottom = seamHeights(plan, panel)[LINE_STRAKE + 1]!;
  const strap = shadeColour(mixColours(paint, RUST, 0.3), 0.75);
  sculptor.facet([platePoint(plan, panel, 0, bottom, 0.03), platePoint(plan, panel, 0.05, bottom, 0.03), platePoint(plan, panel, 0.05, DECK_HEIGHT, 0.03), platePoint(plan, panel, 0, DECK_HEIGHT, 0.03)], strap);
  const rivets = 7;
  for (let rivet = 0; rivet < rivets; rivet++) {
    const y = bottom + ((DECK_HEIGHT - bottom) * (rivet + 0.5)) / rivets;
    sculptor.facet([[0.085, -0.018], [0.115, -0.018], [0.115, 0.018], [0.085, 0.018]].map(([along, up]) => platePoint(plan, panel, along!, y + up!, 0.032)), shadeColour(paint, 1.5), { mottle: 0.2 });
  }
}

/** Rust running down the side, narrowing as it goes. */
function sculptRustStreak(sculptor: Sculptor, plan: HullPlan, panel: number, along: number, top: number, length: number): void {
  const width = sculptor.rng.range(0.05, 0.12);
  const point = (offset: number, y: number): Vec3 => platePoint(plan, panel, along + offset, y, 0.03);
  sculptor.facet([point(-0.012, top - length), point(0.012, top - length), point(width, top), point(-width, top)], mixColours(RUST, PALETTE.oakAutumn, sculptor.rng.range(0, 0.4)), { mottle: 0.12 });
}

/** The inside of the plating: chalky paint, frames standing proud, and the capped tops of the walls. */
function sculptLining(sculptor: Sculptor, plan: HullPlan): void {
  const { rng } = sculptor;
  for (const panel of panelsOf(plan)) {
    const [from, to] = [plan.stations[panel]!.lining, plan.stations[panel + 1]!.lining];
    const isBreached = panel === plan.breachedPanel;
    const floor = isBreached ? BREACH.top : 0;
    const inside = (point: Vec2, y: number): Vec3 => [point[0], y, point[1]];
    const dado = Math.max(floor, 0.5);
    if (!isBreached) sculptor.facet([inside(to, 0), inside(from, 0), inside(from, dado), inside(to, dado)], shadeColour(mixColours(LINING, RUST, rng.range(0.25, 0.55)), 0.72));
    sculptor.facet([inside(to, dado), inside(from, dado), inside(from, DECK_HEIGHT), inside(to, DECK_HEIGHT)], mixColours(LINING, RUST, rng.range(0, 0.14)), { mottle: 0.05 });
    for (const y of isBreached ? [DECK_HEIGHT] : [CUT_CAP_HEIGHT, DECK_HEIGHT]) {
      sculptor.facet([inside(from, y), platePoint(plan, panel, 0, y), platePoint(plan, panel, 1, y), inside(to, y)], shadeColour(RUST, 0.7));
    }
    if (isBreached) {
      sculptBreachEdges(sculptor, plan, panel);
      continue;
    }
    if (isStraight(plan, panel)) sculptor.box([0.09, DECK_HEIGHT, 0.055], shadeColour(LINING, 0.72), { at: [from[0] - Math.sign(from[0]) * 0.03, 0, from[1]] });
  }
}

/** The thickness of the wall where it has been opened. */
function sculptBreachEdges(sculptor: Sculptor, plan: HullPlan, panel: number): void {
  const [from, to] = [plan.stations[panel]!.lining, plan.stations[panel + 1]!.lining];
  const colour = shadeColour(RUST, 0.6);
  sculptor.sheet([platePoint(plan, panel, 0, 0), [from[0], 0, from[1]], [from[0], DECK_HEIGHT, from[1]], platePoint(plan, panel, 0, DECK_HEIGHT)], colour);
  sculptor.sheet([platePoint(plan, panel, 1, 0), [to[0], 0, to[1]], [to[0], DECK_HEIGHT, to[1]], platePoint(plan, panel, 1, DECK_HEIGHT)], colour);
  sculptor.sheet([platePoint(plan, panel, 0, BREACH.top), platePoint(plan, panel, 1, BREACH.top), [to[0], BREACH.top, to[1]], [from[0], BREACH.top, from[1]]], colour);
}

// ---------------------------------------------------------------------------
// Where she is torn open
// ---------------------------------------------------------------------------

/** Ragged metal round the way in, some bent out and some in. x = 0 at its centre, +Z outboard. */
function sculptBreach(sculptor: Sculptor): void {
  const { rng } = sculptor;
  const { halfWidth, top } = BREACH;
  const rim: Vec2[] = [
    [-halfWidth, 0.02], [-halfWidth, 0.42], [-halfWidth, 0.8], [-halfWidth, 1.2], [-halfWidth, top],
    [-0.16, top], [0.16, top], [halfWidth, top], [halfWidth, 1.15], [halfWidth, 0.72], [halfWidth, 0.36], [halfWidth, 0.02],
  ];
  const centre: Vec2 = [0, 0.8];
  for (let index = 0; index + 1 < rim.length; index++) {
    const [from, to] = [rim[index]!, rim[index + 1]!];
    const middle: Vec2 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const inward = Math.hypot(centre[0] - middle[0], centre[1] - middle[1]);
    const towards = (reach: number, z: number): Vec3 => [middle[0] + ((centre[0] - middle[0]) / inward) * reach, middle[1] + ((centre[1] - middle[1]) / inward) * reach, z];
    // A tooth left pointing into the hole, and a tongue of plate peeled back against the side
    sculptor.sheet([[from[0], from[1], 0.03], [to[0], to[1], 0.03], towards(rng.range(0.06, 0.15), rng.range(0.03, 0.12))], shadeColour(RUST, rng.range(0.6, 0.9)));
    const isLifted = index % 2 === 0;
    sculptor.sheet([[from[0], from[1], 0.04], [to[0], to[1], 0.04], towards(-rng.range(0.16, 0.34), isLifted ? rng.range(0.16, 0.32) : 0.07)], mixColours(RUST, PALETTE.metalPale, rng.range(0.05, 0.35)));
  }
  // The plate that came out of it, trodden down into a sill
  sculptor.sheet([[-0.42, 0.03, -0.3], [0.4, 0.03, -0.3], [0.47, 0.02, 0.24], [0.1, 0.012, 0.3], [-0.36, 0.02, 0.2]], mixColours(RUST, PALETTE.metalDark, 0.4));
}

/** The end where she parted: a naked bulkhead, and the shell, frames and beams running out past it. */
function sculptTornEnd(sculptor: Sculptor, plan: HullPlan, paint: number): void {
  const { rng } = sculptor;
  const { beam, length, breach } = plan;
  const face = length / 2 - TORN_BULKHEAD_INSET;
  const middle = face - TORN_BULKHEAD_THICKNESS / 2;
  const half = beam / 2 - LINING_INSET + 0.06;
  const [left, right] = [breach.at[0] - BREACH.halfWidth, breach.at[0] + BREACH.halfWidth];
  const steel = mixColours(LINING, RUST, 0.3);
  for (const [from, to] of [[-half, left], [right, half]] as const) {
    sculptor.box([to - from, DECK_HEIGHT, TORN_BULKHEAD_THICKNESS], steel, { at: [(from + to) / 2, 0, middle] });
    sculptor.box([to - from, 0.004, TORN_BULKHEAD_THICKNESS - 0.02], shadeColour(RUST, 0.7), { at: [(from + to) / 2, CUT_CAP_HEIGHT, middle] });
    // Stiffeners, and the stains between them
    const count = Math.max(1, Math.floor((to - from) / 0.6));
    for (let index = 0; index < count; index++) {
      const x = from + ((to - from) * (index + 0.5)) / count;
      sculptor.box([0.05, DECK_HEIGHT - 0.04, 0.09], shadeColour(steel, 0.75), { at: [x, 0, face + 0.04] });
      const streak = rng.range(0.5, 1.3);
      sculptor.facet([[x + 0.12, DECK_HEIGHT - streak, face + 0.006], [x + 0.15, DECK_HEIGHT - streak, face + 0.006], [x + 0.24, DECK_HEIGHT, face + 0.006], [x + 0.06, DECK_HEIGHT, face + 0.006]], RUST);
    }
  }
  sculptor.box([right - left, DECK_HEIGHT - BREACH.top, TORN_BULKHEAD_THICKNESS], steel, { at: [breach.at[0], BREACH.top, middle] });

  for (const [panel, along] of [[0, 0], [plan.stations.length - 2, 1]] as const) {
    const seams = seamHeights(plan, panel + along);
    for (let strake = 0; strake + 1 < seams.length; strake++) {
      const [low, high] = [platePoint(plan, panel, along, seams[strake]!, 0.02), platePoint(plan, panel, along, seams[strake + 1]!)];
      const reach = (): number => rng.range(0.18, TORN_BULKHEAD_INSET - 0.04);
      const bend = rng.range(-0.05, 0.14) * Math.sign(low[0]);
      const tongue: Vec3[] = [low, [low[0], low[1], low[2] + reach()], [low[0] + bend, (low[1] + high[1]) / 2, low[2] + reach()], [high[0] + bend * 0.5, high[1], high[2] + reach()], high];
      sculptor.sheet(tongue, strakeColour(sculptor, strake, paint));
    }
    // Exposed frames, bent out of true
    const inboard = platePoint(plan, panel, along, 1);
    for (const offset of [0.16, 0.42]) {
      const x = inboard[0] - Math.sign(inboard[0]) * 0.12;
      sculptor.limb([[x, 0, face + offset], [x, 0.9, face + offset], [x - rng.range(-0.05, 0.1) * Math.sign(x), rng.range(1.3, 1.66), face + offset + rng.range(-0.06, 0.12)]], 0.035, 0.028, shadeColour(RUST, 0.8), { sides: 4 });
    }
  }
  sculptBrokenFloor(sculptor, plan, face);
}

/** Bottom plating and pipework that stop short of where the rest of her was. */
function sculptBrokenFloor(sculptor: Sculptor, plan: HullPlan, face: number): void {
  const { rng } = sculptor;
  const half = plan.beam / 2 - LINING_INSET;
  const strips = Math.round(half * 2);
  for (let strip = 0; strip < strips; strip++) {
    const left = -half + (half * 2 * strip) / strips;
    const right = left + (half * 2) / strips - 0.02;
    const [a, b] = [rng.range(0.15, 0.62), rng.range(0.15, 0.62)];
    sculptor.sheet([[left, 0.025, face + a], [right, 0.025, face + b], [right, 0.025, face], [left, 0.025, face]], mixColours(PALETTE.metalDark, RUST, rng.range(0.3, 0.7)));
  }
  for (const [side, y] of [[-1, 1.52], [-1, 1.4], [1, 1.46]] as const) {
    const x = plan.breach.at[0] + side * rng.range(0.85, 1.35);
    sculptor.limb([[x, y, face], [x, y, face + 0.26], [x + side * 0.08, y - rng.range(0.12, 0.34), face + 0.5]], 0.035, 0.032, PALETTE.metalPale, { sides: 5, ...GLOSS });
  }
}

// ---------------------------------------------------------------------------
// Portholes
// ---------------------------------------------------------------------------

function sculptPorthole(sculptor: Sculptor, { depth }: Porthole): void {
  const { height, radius } = PORTHOLE;
  const ring = mixColours(PALETTE.brass, PALETTE.deepOneScale, 0.35);
  for (const [z, turn] of [[-0.01, Math.PI / 2], [-depth + 0.01, -Math.PI / 2]] as const) {
    sculptor.tube(radius + 0.055, radius + 0.045, 0.045, 8, ring, { at: [0, height, z], turn: [turn, 0, 0], ...GLOSS });
    const outward = z > -0.1 ? 1 : -1;
    const glass = Array.from({ length: 8 }, (_, index): Vec3 => {
      const angle = (index / 8) * Math.PI * 2 * outward;
      return [Math.cos(angle) * radius, height + Math.sin(angle) * radius, z + outward * 0.05];
    });
    sculptor.facet(glass, PALETTE.glassDark, { surface: 'windows', mottle: 0.12 });
  }
  const length = sculptor.rng.range(0.2, 0.42);
  sculptor.facet([[-0.02, height - radius - length, 0.045], [0.02, height - radius - length, 0.045], [0.08, height - radius - 0.03, 0.036], [-0.08, height - radius - 0.03, 0.036]], RUST);
}

/** A square of plate bolted over a porthole, inside and out. */
function sculptDeadlight(sculptor: Sculptor, { depth }: Porthole): void {
  const { height } = PORTHOLE;
  for (const [z, turn] of [[0.055, 0], [-depth - 0.055, Math.PI]] as const) {
    sculptor.within({ at: [0, height, z], turn: [0, turn, sculptor.rng.range(-0.12, 0.12)] }, () => {
      sculptor.box([0.5, 0.48, 0.025], mixColours(PALETTE.metalPale, RUST, 0.18), { at: [0, -0.24, 0.0125], ...GLOSS });
      for (const x of [-0.19, 0.19]) for (const y of [-0.18, 0.18]) sculptor.tube(0.026, 0.022, 0.025, 6, PALETTE.metalDark, { at: [x, y, 0.025], turn: [Math.PI / 2, 0, 0] });
      sculptor.box([0.4, 0.05, 0.02], PALETTE.metalDark, { at: [0, -0.025, 0.035] });
    });
  }
}

// ---------------------------------------------------------------------------
// Floor and foreshore
// ---------------------------------------------------------------------------

/** Chequer plate, with the sea's leavings on it. */
function sculptDeckPlates(sculptor: Sculptor, plan: HullPlan): void {
  const { rng } = sculptor;
  const half = plan.beam / 2 - LINING_INSET + 0.02;
  const forward = -plan.length / 2 + LINING_INSET;
  const aft = plan.length / 2 - (plan.aft === 'torn' ? TORN_BULKHEAD_INSET : LINING_INSET);
  sculptor.box([half * 2 - 0.1, 0.1, aft - forward - ROUNDED_LENGTH * 0.4], PALETTE.monsterDark, { at: [0, -0.09, (forward + aft) / 2] });
  const [columns, rows] = [Math.round(half * 2), Math.round((aft - forward) / 1.2)];
  const [width, depth] = [(half * 2) / columns, (aft - forward) / rows];
  const steel = mixColours(PALETTE.metalDark, PALETTE.metalPale, 0.42);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const [left, near] = [-half + column * width, forward + row * depth];
      const right = left + width - 0.02;
      const far = near + depth - 0.02;
      const colour = mixColours(steel, RUST, rng.chance(0.25) ? rng.range(0.35, 0.65) : rng.range(0, 0.15));
      // Corner plates are cut to the turn of the hull
      const isCorner = (column === 0 || column === columns - 1) && (row === 0 || (plan.aft === 'stern' && row === rows - 1));
      const y = 0.02;
      const corners: Vec3[] = [[left, y, far], [right, y, far], [right, y, near], [left, y, near]];
      if (isCorner) {
        const cut = (column === 0 ? 0 : 1) + (row === 0 ? 0 : 2);
        const missing = [3, 2, 0, 1][cut]!;
        const point = corners[missing]!;
        const [before, after] = [corners[(missing + 3) % 4]!, corners[(missing + 1) % 4]!];
        const partway = (other: Vec3, share: number): Vec3 => [point[0] + (other[0] - point[0]) * share, y, point[2] + (other[2] - point[2]) * share];
        corners.splice(missing, 1, partway(before, 0.45), partway(after, 0.4));
      }
      sculptor.facet(corners, colour, { mottle: 0.06 });
      // A little raised tread
      for (let bar = 0; bar < 2; bar++) {
        const [x, z] = [left + width * (0.3 + 0.2 * bar), near + depth * (0.35 + 0.3 * (bar % 2))];
        sculptor.facet([[x - 0.05, y + 0.004, z + 0.04], [x - 0.03, y + 0.004, z + 0.055], [x + 0.05, y + 0.004, z - 0.04], [x + 0.03, y + 0.004, z - 0.055]], shadeColour(colour, 1.35));
      }
    }
  }
}

/** Weed hanging from the tide line, barnacles below it, and sand heaped against the plates. */
function sculptTideGrowth(sculptor: Sculptor, plan: HullPlan): void {
  const { rng } = sculptor;
  for (const panel of panelsOf(plan)) {
    if (panel === plan.breachedPanel) continue;
    const line = seamHeights(plan, panel)[LINE_STRAKE]!;
    for (let strand = 0; strand < 4; strand++) {
      const along = (strand + rng.range(0.1, 0.9)) / 4;
      const top = line - rng.range(0.02, 0.2);
      const width = rng.range(0.04, 0.08);
      const point = (offset: number, y: number): Vec3 => platePoint(plan, panel, along + offset, y, 0.045);
      sculptor.sheet([point(-width, top), point(width * 0.6, top + 0.03), point(width * 0.8, top * 0.6), point(0, Math.max(0.02, top - rng.range(0.15, 0.4)))], rng.pick([PALETTE.seaweed, PALETTE.moss, shadeColour(PALETTE.seaweed, 0.8)]));
    }
    for (let cluster = 0; cluster < 9; cluster++) {
      const [along, y, size] = [rng.range(0, 0.96), line * rng.range(0.25, 1.02), rng.range(0.016, 0.034)];
      sculptor.facet([platePoint(plan, panel, along, y - size, 0.04), platePoint(plan, panel, along + size, y, 0.04), platePoint(plan, panel, along, y + size, 0.05), platePoint(plan, panel, along - size, y, 0.04)], shadeColour(PALETTE.bone, rng.range(0.75, 1)));
    }
    if (rng.chance(0.55)) {
      const [foot, footNext] = [platePoint(plan, panel, 0, 0, 0.34), platePoint(plan, panel, 1, 0, 0.34)];
      const crest = rng.range(0.1, 0.22);
      const ridge = platePoint(plan, panel, 0.5, crest, 0.02);
      const [near, far] = [platePoint(plan, panel, 0, 0, 0), platePoint(plan, panel, 1, 0, 0)];
      const sand = mixColours(PALETTE.reeds, PALETTE.linen, 0.75);
      sculptor.facet([foot, footNext, ridge], sand);
      sculptor.facet([foot, ridge, near], shadeColour(sand, 0.93));
      sculptor.facet([footNext, far, ridge], shadeColour(sand, 1.05));
    }
  }
}
