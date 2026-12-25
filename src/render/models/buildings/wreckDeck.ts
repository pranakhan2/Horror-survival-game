/**
 * The wreck from her weather deck up: hatches, forecastle, what is left of the
 * wheelhouse, and a mast that came down across the lot. She lies on an even floor,
 * so it is up here that her list shows: nothing stands quite upright.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec2, type Vec3 } from '../geometry';
import { DECK_HEIGHT, platePoint, ROUNDED_LENGTH, TORN_BULKHEAD_INSET, type HullPlan } from './hullForm';

const GLOSS = { surface: 'gloss' } as const;
const RUST = PALETTE.metalRust;
const DECK = DECK_HEIGHT + 0.03;
/** Deck red under fifty years of rust and gulls. */
const DECK_PAINT = mixColours(mixColours(PALETTE.metalDark, PALETTE.pine, 0.4), RUST, 0.35);
const SUPERSTRUCTURE_PAINT = mixColours(PALETTE.clapboardWhite, PALETTE.metalPale, 0.25);
const FORECASTLE = { length: 3.3, height: 0.55 };
/** Length of deck kept for the deckhouse, measured from the stern. */
const AFTERCASTLE_LENGTH = 4.4;
/** Everything standing leans by about this much, in radians. */
const LIST = 0.09;

export function sculptUpperworks(sculptor: Sculptor, plan: HullPlan, paint: number): void {
  const halfLength = plan.length / 2;
  sculptWeatherDeck(sculptor, plan, paint);
  let from = -halfLength + (plan.forward === 'bow' ? FORECASTLE.length + 0.5 : AFTERCASTLE_LENGTH);
  let to = halfLength - (plan.aft === 'stern' ? AFTERCASTLE_LENGTH : 1.1);
  if (plan.forward === 'bow') sculptForecastle(sculptor, plan, paint);
  else sculptor.within({ turn: [0, Math.PI, 0] }, () => sculptAftercastle(sculptor, plan));
  if (plan.aft === 'stern') sculptAftercastle(sculptor, plan);
  sculptRails(sculptor, plan);

  const run = to - from;
  const hatchLength = Math.min(3, run * 0.42);
  const hatchCount = run > 7.5 ? 2 : 1;
  const mastAt = hatchCount === 2 ? (from + to) / 2 : from + 0.35;
  if (hatchCount === 1) from += 0.7;
  else to -= 0.1;
  for (let hatch = 0; hatch < hatchCount; hatch++) {
    const share = hatchCount === 1 ? 0.5 : hatch === 0 ? 0.24 : 0.76;
    sculptHatch(sculptor, [0, DECK, from + (to - from) * share], [plan.beam * 0.42, hatchLength], hatch === 0);
  }
  sculptMast(sculptor, plan, mastAt);
  for (const side of [-1, 1]) sculptBollards(sculptor, [side * (plan.beam / 2 - 0.55), DECK, mastAt + 0.9]);
  sculptVentilator(sculptor, [plan.beam * 0.3, DECK, mastAt - 0.55], 0.5);
  sculptVentilator(sculptor, [-plan.beam * 0.31, DECK, mastAt + 0.35], -2.2);
}

// ---------------------------------------------------------------------------
// Deck
// ---------------------------------------------------------------------------

function sculptWeatherDeck(sculptor: Sculptor, plan: HullPlan, paint: number): void {
  const { rng } = sculptor;
  const { stations, beam, length } = plan;
  const half = beam / 2 - 0.14;
  const isTorn = plan.aft === 'torn';
  const from = -length / 2 + ROUNDED_LENGTH;
  const to = length / 2 - (isTorn ? TORN_BULKHEAD_INSET : ROUNDED_LENGTH);
  const [rows, columns] = [Math.max(1, Math.round((to - from) / 1.3)), Math.round(beam * 0.6)];
  const plateColour = (): number => mixColours(DECK_PAINT, RUST, rng.chance(0.25) ? rng.range(0.24, 0.38) : rng.range(0.06, 0.2));
  const plate = (left: number, right: number, near: number, far: number): void =>
    sculptor.facet([[left, DECK, far], [right, DECK, far], [right, DECK, near], [left, DECK, near]], plateColour(), { mottle: 0.07 });
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const left = -half + (half * 2 * column) / columns;
      plate(left, left + (half * 2) / columns - 0.015, from + ((to - from) * row) / rows, from + ((to - from) * (row + 1)) / rows - 0.015);
    }
  }
  sculptor.sheet([[-half, DECK - 0.012, to], [half, DECK - 0.012, to], [half, DECK - 0.012, from], [-half, DECK - 0.012, from]], PALETTE.monsterDark); // under the seams
  // Rounded ends, as a fan of plates
  for (let index = 0; index + 1 < stations.length; index++) {
    const [a, b] = [stations[index]!.rail, stations[index + 1]!.rail];
    if (a[0] === b[0]) continue;
    const pivot: Vec3 = [0, DECK, Math.sign(a[1]) * (length / 2 - ROUNDED_LENGTH)];
    sculptor.facet([pivot, [a[0], DECK, a[1]], [b[0], DECK, b[1]]], plateColour());
  }
  // The rubbing strake round the top of the plating
  for (let index = 0; index + 1 < stations.length; index++) {
    sculptor.strut(platePoint(plan, index, 0, DECK_HEIGHT - 0.03), platePoint(plan, index, 1, DECK_HEIGHT - 0.03), 0.06, 0.06, shadeColour(mixColours(paint, RUST, rng.range(0.1, 0.5)), 0.85), { sides: 5, isOpenEnded: true });
  }
  if (isTorn) sculptTornDeck(sculptor, plan, to, half);
}

/** Deck plates curling down over nothing, and the beams that carried them. */
function sculptTornDeck(sculptor: Sculptor, plan: HullPlan, edge: number, half: number): void {
  const { rng } = sculptor;
  const strips = Math.round(plan.beam * 1.6);
  for (let strip = 0; strip < strips; strip++) {
    const left = -half + (half * 2 * strip) / strips;
    const right = left + (half * 2) / strips - 0.012;
    const reach = rng.range(0.12, 0.6);
    const droop = rng.chance(0.4) ? rng.range(0.12, 0.38) : rng.range(-0.1, 0.04);
    const colour = mixColours(DECK_PAINT, RUST, rng.range(0.3, 0.8));
    sculptor.sheet([[left, DECK, edge], [right, DECK, edge], [right - rng.range(0, 0.12), DECK - droop * rng.range(0.6, 1), edge + reach * rng.range(0.6, 1)], [left + rng.range(0, 0.12), DECK - droop, edge + reach]], colour);
  }
  const beams = 5;
  for (let beam = 0; beam < beams; beam++) {
    const x = -half * 0.82 + (half * 1.64 * beam) / (beams - 1);
    const reach = rng.range(0.35, 0.64);
    sculptor.limb([[x, DECK - 0.11, edge - 0.1], [x, DECK - 0.11, edge + reach * 0.5], [x + rng.range(-0.12, 0.12), DECK - 0.11 - rng.range(0, 0.22), edge + reach]], 0.05, 0.04, shadeColour(RUST, 0.7), { sides: 4 });
  }
}

/** Stanchions and two wires; here bent outboard, there carried away. */
function sculptRails(sculptor: Sculptor, plan: HullPlan): void {
  const { rng } = sculptor;
  const { stations, length } = plan;
  const colour = mixColours(PALETTE.metalPale, RUST, 0.35);
  const forecastleEnd = plan.forward === 'bow' ? -length / 2 + FORECASTLE.length : -Infinity;
  let previous: { foot: Vec3; head: Vec3 } | null = null;
  for (let index = 0; index < stations.length; index++) {
    const [x, z] = stations[index]!.rail;
    if (z < forecastleEnd + 0.1 || index === plan.breachedPanel || rng.chance(0.14)) {
      previous = null;
      continue;
    }
    const lean = rng.chance(0.25) ? rng.range(0.15, 0.4) : rng.range(-0.05, 0.05);
    const outward: Vec2 = Math.abs(z) > length / 2 - 0.7 ? [0, Math.sign(z)] : [Math.sign(x), 0];
    const foot: Vec3 = [x * 0.985, DECK, z * 0.995];
    const head: Vec3 = [foot[0] + outward[0] * lean, DECK + 0.42 - lean * 0.35, foot[2] + outward[1] * lean];
    sculptor.strut(foot, head, 0.022, 0.018, colour, { sides: 4 });
    if (previous) {
      const from = previous;
      const share = (point: { foot: Vec3; head: Vec3 }, amount: number): Vec3 => [0, 1, 2].map((axis) => point.foot[axis]! + (point.head[axis]! - point.foot[axis]!) * amount) as unknown as Vec3;
      for (const level of [0.52, 0.98]) sculptor.strut(share(from, level), share({ foot, head }, level), 0.014, 0.014, colour, { sides: 3, isOpenEnded: true });
    }
    previous = { foot, head };
  }
}

/** Coaming and boards. An open one has lost half its cover, and is dark below. */
function sculptHatch(sculptor: Sculptor, at: Vec3, [width, length]: Vec2, isOpen: boolean): void {
  const { rng } = sculptor;
  const coaming = mixColours(PALETTE.metalDark, RUST, 0.45);
  const height = 0.26;
  sculptor.within({ at }, () => {
    for (const side of [-1, 1]) {
      sculptor.box([0.07, height, length], coaming, { at: [side * width / 2, 0, 0], ...GLOSS });
      sculptor.box([width, height, 0.07], coaming, { at: [0, 0, side * length / 2], ...GLOSS });
    }
    sculptor.box([width - 0.08, 0.02, length - 0.08], PALETTE.monsterDark, { at: [0, 0.03, 0] });
    const boards = Math.round(length / 0.24);
    for (let board = 0; board < boards; board++) {
      const z = -length / 2 + (length * (board + 0.5)) / boards;
      if (isOpen && board > boards * 0.35 && board < boards * 0.8) {
        if (rng.chance(0.3)) sculptor.box([width * 0.8, 0.035, 0.2], PALETTE.woodWeathered, { at: [rng.range(-0.1, 0.1), 0.09, z], turn: [0, rng.range(-0.3, 0.3), rng.range(0.12, 0.2)] });
        continue;
      }
      sculptor.box([width + 0.04, 0.045, length / boards - 0.02], shadeColour(PALETTE.woodWeathered, rng.range(0.85, 1.2)), { at: [0, height, z], turn: [0, rng.range(-0.02, 0.02), 0] });
    }
    // A rotten tarpaulin over the end of it
    if (!isOpen) {
      const [near, far] = [-length * 0.5 - 0.06, length * 0.08];
      const reach = width / 2 + 0.07;
      sculptor.sheet([[-reach, height + 0.06, near], [reach, height + 0.06, near], [reach, height + 0.06, far], [0.15, height + 0.065, far + 0.35], [-reach, height + 0.06, far - 0.2]], mixColours(PALETTE.canvas, PALETTE.pineDark, 0.45), { mottle: 0.1 });
      for (const side of [-1, 1]) sculptor.sheet([[side * reach, height + 0.06, near], [side * reach, height + 0.06, far - (side < 0 ? 0.2 : 0)], [side * (reach + 0.05), 0.08, far - 0.5], [side * (reach + 0.04), 0.03, near + 0.1]], mixColours(PALETTE.canvas, PALETTE.pineDark, 0.6));
    }
  });
}

function sculptBollards(sculptor: Sculptor, at: Vec3): void {
  const iron = mixColours(PALETTE.metalDark, RUST, 0.3);
  sculptor.box([0.18, 0.05, 0.56], iron, { at, ...GLOSS });
  for (const z of [-0.17, 0.17]) sculptor.lathe([[0.065, 0], [0.06, 0.2], [0.09, 0.22], [0.08, 0.27]], 8, iron, { at: [at[0], at[1] + 0.05, at[2] + z], ...GLOSS });
}

function sculptVentilator(sculptor: Sculptor, at: Vec3, heading: number): void {
  const paint = mixColours(SUPERSTRUCTURE_PAINT, RUST, 0.2);
  sculptor.within({ at, turn: [0, heading, LIST] }, () => {
    sculptor.tube(0.1, 0.09, 0.4, 7, paint);
    sculptor.strut([0, 0.36, 0], [0, 0.52, 0.14], 0.1, 0.17, paint, { sides: 8 });
    sculptor.strut([0, 0.5, 0.125], [0, 0.522, 0.145], 0.14, 0.14, PALETTE.crossRed, { sides: 8 });
  });
}

/** The stump, and the rest of it lying over the side with its derrick and wires. */
function sculptMast(sculptor: Sculptor, plan: HullPlan, z: number): void {
  const steel = mixColours(SUPERSTRUCTURE_PAINT, PALETTE.oakAutumn, 0.45);
  const side = sculptor.rng.chance(0.5) ? 1 : -1;
  const reach = plan.beam / 2;
  sculptor.box([0.55, 0.3, 0.5], mixColours(PALETTE.metalDark, RUST, 0.4), { at: [0, DECK, z] });
  sculptor.strut([0, DECK + 0.2, z], [0.09, DECK + 1.15, z], 0.12, 0.11, steel, { sides: 7 });
  for (let shard = 0; shard < 4; shard++) {
    const angle = shard * 1.57 + 0.4;
    sculptor.strut([0.09 + Math.sin(angle) * 0.07, DECK + 1.1, z + Math.cos(angle) * 0.07], [0.09 + Math.sin(angle) * 0.13, DECK + 1.28 + (shard % 2) * 0.12, z + Math.cos(angle) * 0.13], 0.045, 0.004, RUST, { sides: 3 });
  }
  // The fallen length: butt still caught on the stump, head out over the rail
  const butt: Vec3 = [-side * 0.25, DECK + 1.05, z + 0.12];
  const head: Vec3 = [side * (reach + 0.15), DECK + 0.4, z + 2.3];
  sculptor.strut(butt, head, 0.105, 0.065, steel, { sides: 7, isOpenEnded: false });
  const along = (share: number, drop = 0): Vec3 => [butt[0] + (head[0] - butt[0]) * share, butt[1] + (head[1] - butt[1]) * share - drop, butt[2] + (head[2] - butt[2]) * share];
  const cross = along(0.72);
  sculptor.strut([cross[0] - 0.35 * side, cross[1] + 0.15, cross[2] + 0.45], [cross[0] + 0.35 * side, cross[1] - 0.1, cross[2] - 0.45], 0.035, 0.035, steel);
  sculptor.lathe([[0.1, 0], [0.12, 0.05], [0.1, 0.14], [0.02, 0.17]], 6, PALETTE.metalDark, { at: along(0.86, -0.05) }); // masthead lamp, out
  // Derrick, dropped flat the other way, with its wire still made fast
  const derrickHeel: Vec3 = [-side * 0.1, DECK + 0.42, z - 0.12];
  const derrickHead: Vec3 = [-side * (reach - 0.25), DECK + 0.5, z - 1.7];
  sculptor.strut(derrickHeel, derrickHead, 0.07, 0.05, mixColours(steel, RUST, 0.4), { sides: 6, isOpenEnded: false });
  for (const [from, to, sag] of [[[0.09, DECK + 1.1, z], derrickHead, 0.35], [along(0.72), [side * (reach - 0.3), DECK, z + 0.4], 0.02], [along(0.95), [-side * reach * 0.4, DECK + 0.03, z + 2.1], 0.2]] as const) {
    const middle: Vec3 = [(from[0] + to[0]) / 2, Math.max(DECK + 0.03, (from[1] + to[1]) / 2 - sag), (from[2] + to[2]) / 2];
    sculptor.limb([from as Vec3, middle, to as Vec3], 0.012, 0.012, PALETTE.soot, { sides: 3 });
  }
  const block: Vec3 = [derrickHead[0], derrickHead[1] - 0.2, derrickHead[2]];
  sculptor.lump([0.07, 0.1, 0.05], PALETTE.metalDark, { at: block });
}

// ---------------------------------------------------------------------------
// Bow
// ---------------------------------------------------------------------------

/** Where the raised deck forward has her true shape: the hull below may not narrow until the last tile. */
function sculptForecastle(sculptor: Sculptor, plan: HullPlan, paint: number): void {
  const { rng } = sculptor;
  const half = plan.beam / 2;
  const base: readonly Vec2[] = [[half - 0.16, FORECASTLE.length], [half - 0.16, ROUNDED_LENGTH], [half - 0.27, 1.12], [half - 0.58, 0.64], [half - 1.15, 0.34], [half * 0.4, 0.154], [0, 0.04]];
  const crown: readonly Vec2[] = [[half - 0.2, FORECASTLE.length], [half - 0.42, 2.35], [half * 0.74, 1.72], [half * 0.57, 1.2], [half * 0.38, 0.72], [half * 0.17, 0.3], [0, 0.02]];
  const deckHeight = DECK + FORECASTLE.height;
  const sheer = (index: number): number => 0.16 + (index / (crown.length - 1)) ** 2 * 0.3;
  // Built bow-forward to -Z, so distance from the stem maps to z.
  const place = ([x, fromStem]: Vec2, side: number, y: number): Vec3 => [x * side, y, -plan.length / 2 + fromStem];
  const plating = (): number => mixColours(paint, RUST, rng.range(0.03, 0.3));
  for (const side of [-1, 1]) {
    const face = (corners: Vec3[], colour: number): void => sculptor.facet(side > 0 ? corners : corners.reverse(), colour);
    for (let index = 0; index + 1 < base.length; index++) {
      const [low, lowNext] = [place(base[index]!, side, DECK_HEIGHT), place(base[index + 1]!, side, DECK_HEIGHT)];
      const [high, highNext] = [place(crown[index]!, side, deckHeight), place(crown[index + 1]!, side, deckHeight)];
      face([low, lowNext, highNext, high], plating());
      // Bulwark, rising to the stem
      const [top, topNext] = [place(crown[index]!, side, deckHeight + sheer(index)), place(crown[index + 1]!, side, deckHeight + sheer(index + 1))];
      sculptor.sheet([high, highNext, topNext, top], plating());
      sculptor.strut(top, topNext, 0.035, 0.035, mixColours(PALETTE.metalPale, RUST, 0.4), { sides: 4, isOpenEnded: true });
      face([place([0, FORECASTLE.length], side, deckHeight), high, highNext], mixColours(DECK_PAINT, RUST, rng.range(0, 0.4)));
      if (index === 2 || index === 4) face([low, lowNext, highNext, high].map((corner, at): Vec3 => [corner[0] * (at < 2 ? 1.004 : 1), corner[1] + 0.012, corner[2]]), mixColours(paint, RUST, 0.55));
    }
    sculptAnchor(sculptor, plan, side);
  }
  // Break of the forecastle: a bulkhead with a dark doorway, and a ladder up
  const breakAt = -plan.length / 2 + FORECASTLE.length;
  sculptor.box([(half - 0.2) * 2, FORECASTLE.height, 0.06], mixColours(SUPERSTRUCTURE_PAINT, RUST, 0.2), { at: [0, DECK, breakAt] });
  sculptor.box([(half - 0.18) * 2, 0.05, 0.12], shadeColour(paint, 0.8), { at: [0, deckHeight - 0.03, breakAt] });
  sculptor.box([0.46, FORECASTLE.height - 0.1, 0.02], PALETTE.monsterDark, { at: [-half * 0.35, DECK, breakAt + 0.035] });
  for (const x of [half * 0.32, half * 0.32 + 0.3]) sculptor.strut([x, DECK, breakAt + 0.34], [x, deckHeight + 0.02, breakAt + 0.04], 0.018, 0.018, RUST, { sides: 3 });
  for (let rung = 1; rung < 4; rung++) sculptor.strut([half * 0.32, DECK + rung * 0.14, breakAt + 0.34 - rung * 0.078], [half * 0.32 + 0.3, DECK + rung * 0.14, breakAt + 0.34 - rung * 0.078], 0.016, 0.016, RUST, { sides: 3 });
  // Stem bar
  sculptor.strut([0, 0, -plan.length / 2 + 0.24], [0, deckHeight + sheer(crown.length - 1) + 0.04, -plan.length / 2 + 0.03], 0.055, 0.045, shadeColour(paint, 0.75), { sides: 5 });
  sculptWindlass(sculptor, [0, deckHeight, -plan.length / 2 + 2.1]);
}

function sculptWindlass(sculptor: Sculptor, at: Vec3): void {
  const iron = mixColours(PALETTE.metalDark, RUST, 0.35);
  sculptor.within({ at }, () => {
    sculptor.box([1.0, 0.06, 0.55], iron, GLOSS);
    for (const x of [-0.3, 0.3]) sculptor.box([0.08, 0.3, 0.32], iron, { at: [x, 0.05, 0], taper: [1, 0.5], ...GLOSS });
    sculptor.strut([-0.55, 0.24, 0], [0.55, 0.24, 0], 0.05, 0.05, PALETTE.metalPale, { sides: 6, isOpenEnded: false, ...GLOSS });
    for (const x of [-0.46, 0.46]) sculptor.strut([x - 0.08, 0.24, 0], [x + 0.08, 0.24, 0], 0.12, 0.12, iron, { sides: 8, isOpenEnded: false, ...GLOSS });
    for (const x of [-0.14, 0.14]) {
      sculptor.strut([x - 0.06, 0.24, 0], [x + 0.06, 0.24, 0], 0.14, 0.14, iron, { sides: 8, isOpenEnded: false, ...GLOSS });
      for (let link = 0; link < 6; link++) sculptor.box([link % 2 ? 0.07 : 0.035, 0.04, 0.1], RUST, { at: [x * (1 + link * 0.12), 0.02, -0.2 - link * 0.11] });
    }
  });
}

/** Housed hard up in its hawse, weeping rust. */
function sculptAnchor(sculptor: Sculptor, plan: HullPlan, side: number): void {
  const iron = mixColours(PALETTE.metalDark, RUST, 0.35);
  // On the shoulder of the bow, facing out and forward
  sculptor.within({ at: [side * (plan.beam / 2 - 0.68), 1.42, -plan.length / 2 + 0.68], turn: [0, side * 2.3, 0] }, () => {
    sculptor.tube(0.12, 0.12, 0.04, 8, PALETTE.monsterDark, { at: [0, 0.12, 0.05], turn: [Math.PI / 2, 0, 0] });
    sculptor.box([0.07, 0.42, 0.07], iron, { at: [0, -0.3, 0.12], ...GLOSS });
    sculptor.box([0.34, 0.1, 0.12], iron, { at: [0, -0.36, 0.12], ...GLOSS });
    for (const fluke of [-1, 1]) sculptor.strut([fluke * 0.15, -0.32, 0.14], [fluke * 0.2, -0.04, 0.17], 0.055, 0.012, iron, { sides: 4, ...GLOSS });
    sculptor.facet([[-0.03, -0.95, 0.07], [0.04, -0.95, 0.07], [0.13, -0.3, 0.075], [-0.13, -0.3, 0.075]], RUST);
  });
}

// ---------------------------------------------------------------------------
// Stern
// ---------------------------------------------------------------------------

/** Deckhouse, the stove-in wheelhouse on top of it, and the funnel. Her stern is towards +Z. */
function sculptAftercastle(sculptor: Sculptor, plan: HullPlan): void {
  const { rng } = sculptor;
  const width = plan.beam * 0.56;
  const [houseLength, houseHeight] = [2.5, 0.72];
  const white = (): number => mixColours(SUPERSTRUCTURE_PAINT, RUST, rng.range(0.03, 0.28));
  sculptor.within({ at: [0, DECK - 0.02, plan.length / 2 - 2.75], turn: [0, 0, LIST * 0.35] }, () => {
    sculptor.box([width, houseHeight, houseLength], white());
    sculptor.box([width + 0.2, 0.05, houseLength + 0.2], shadeColour(DECK_PAINT, 1.1), { at: [0, houseHeight, 0] });
    for (const side of [-1, 1]) {
      for (const z of [-0.75, 0.05, 0.8]) {
        sculptor.within({ at: [side * width / 2, 0.42, z], turn: [0, (side * Math.PI) / 2, 0] }, () => {
          sculptor.tube(0.13, 0.12, 0.03, 8, PALETTE.brass, { turn: [Math.PI / 2, 0, 0], ...GLOSS });
          sculptor.tube(0.09, 0.09, 0.035, 8, PALETTE.monsterDark, { turn: [Math.PI / 2, 0, 0] });
          sculptor.facet([[-0.02, -0.4, 0.008], [0.02, -0.4, 0.008], [0.07, -0.12, 0.008], [-0.07, -0.12, 0.008]], RUST);
        });
      }
    }
    sculptor.box([0.42, 0.6, 0.02], PALETTE.monsterDark, { at: [width * 0.24, 0.04, -houseLength / 2 - 0.005] });
    sculptor.box([0.4, 0.58, 0.03], mixColours(PALETTE.hullBlue, RUST, 0.3), { at: [width * 0.24 - 0.34, 0.04, -houseLength / 2 - 0.16], turn: [0, 1.0, 0.06] });
    sculptor.within({ at: [0, houseHeight + 0.05, -0.45] }, () => sculptWheelhouse(sculptor, width * 0.82, white));
    sculptFunnel(sculptor, [0.1, houseHeight + 0.04, 0.72]);
  });
  // Capstan and a tangle of net on the counter
  sculptor.lathe([[0.16, 0], [0.1, 0.08], [0.09, 0.22], [0.15, 0.27], [0.1, 0.31]], 8, mixColours(PALETTE.metalDark, RUST, 0.4), { at: [0.35, DECK, plan.length / 2 - 0.85], ...GLOSS });
  for (let heap = 0; heap < 3; heap++) sculptor.lump([rng.range(0.25, 0.38), 0.14, rng.range(0.2, 0.3)], heap === 1 ? PALETTE.seaweed : PALETTE.rope, { at: [-0.5 - heap * 0.3, DECK + 0.05, plan.length / 2 - 0.95 - (heap % 2) * 0.2], wobble: 0.04 });
}

/** The sea came through the front of it: a sill, some posts, one good corner and half a roof. */
function sculptWheelhouse(sculptor: Sculptor, width: number, white: () => number): void {
  const { rng } = sculptor;
  const [half, depth, sill, height] = [width / 2, 0.62, 0.34, 0.92];
  for (const side of [-1, 1]) sculptor.box([0.05, side < 0 ? height : sill * 0.8, depth * 2], white(), { at: [side * half, 0, 0] });
  sculptor.box([0.055, 0.3, 0.75], PALETTE.monsterDark, { at: [-half - 0.002, 0.44, 0] });
  sculptor.box([width, height * 0.92, 0.05], white(), { at: [0, 0, depth] });
  const bays = 5;
  for (let bay = 0; bay < bays; bay++) {
    const x = -half + (width * (bay + 0.5)) / bays;
    if (bay !== 3) sculptor.box([width / bays, sill * (bay === 2 || bay === 4 ? rng.range(0.4, 0.8) : 1), 0.05], white(), { at: [x, 0, -depth], wobble: 0.015 });
  }
  for (let post = 0; post < 5; post++) {
    const x = -half + (width * post) / 5;
    const top = post < 2 ? height : rng.range(0.42, 0.7);
    sculptor.strut([x, sill * 0.7, -depth], [x + (post < 2 ? 0 : rng.range(-0.05, 0.14)), top, -depth + (post < 2 ? 0 : rng.range(0.03, 0.2))], 0.028, 0.024, RUST, { sides: 4 });
  }
  // What is left of the roof, hinged down on its broken side
  sculptor.hexahedron(
    [[-half - 0.12, height, depth + 0.1], [half * 0.45, height - 0.28, depth + 0.05], [half * 0.2, height - 0.24, -depth * 0.6], [-half - 0.12, height, -depth - 0.14]],
    [[-half - 0.12, height + 0.05, depth + 0.1], [half * 0.45, height - 0.23, depth + 0.05], [half * 0.2, height - 0.19, -depth * 0.6], [-half - 0.12, height + 0.05, -depth - 0.14]],
    mixColours(SUPERSTRUCTURE_PAINT, RUST, 0.35),
  );
  // The binnacle still at its post
  sculptor.lathe([[0.1, 0], [0.07, 0.08], [0.07, 0.36], [0.11, 0.4], [0.02, 0.5]], 7, PALETTE.brass, { at: [half * 0.55, 0, -0.18], ...GLOSS });
}

function sculptFunnel(sculptor: Sculptor, at: Vec3): void {
  sculptor.within({ at, turn: [0.1, 0, -LIST * 1.6] }, () => {
    const sheet = mixColours(PALETTE.metalDark, RUST, 0.4);
    sculptor.lathe([[0.31, 0], [0.29, 0.5]], 10, sheet, { stretch: [0.85, 1.15] });
    sculptor.lathe([[0.292, 0.5], [0.285, 0.72]], 10, mixColours(PALETTE.lighthouseRed, RUST, 0.25), { stretch: [0.85, 1.15] });
    sculptor.lathe([[0.285, 0.72], [0.28, 0.95], [0.3, 0.97], [0.3, 1.02]], 10, PALETTE.soot, { stretch: [0.85, 1.15] });
    sculptor.tube(0.25, 0.25, 0.01, 10, PALETTE.monsterDark, { at: [0, 1.02, 0] });
    sculptor.strut([0.27, 0.05, 0.1], [0.24, 1.2, 0.08], 0.025, 0.025, PALETTE.metalPale);
  });
}
