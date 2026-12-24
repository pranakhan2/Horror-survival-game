/** What the islanders left indoors. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { sculptCandle } from './uncanny';
import type { PropSculpt } from './propSculpt';

const BOOK_COLOURS = [PALETTE.crossRed, PALETTE.hullBlue, PALETTE.oak, PALETTE.woodPale, PALETTE.metalDark, PALETTE.roofTile] as const;

/** Four matching legs under a rectangular top. */
export function sculptLegs(sculptor: Sculptor, halfWidth: number, halfDepth: number, height: number, thickness: number, colour: number): void {
  for (const x of [-halfWidth, halfWidth]) {
    for (const z of [-halfDepth, halfDepth]) sculptor.box([thickness, height, thickness], colour, { at: [x, 0, z], wobble: thickness * 0.08 });
  }
}

/** A row of upright books along x, standing on `at`, with the odd gap and one leaning. */
export function sculptBookRow(sculptor: Sculptor, at: Vec3, length: number, maxHeight: number): void {
  const { rng } = sculptor;
  let x = 0;
  while (x < length - 0.03) {
    const thickness = rng.range(0.03, 0.06);
    if (!rng.chance(0.14)) {
      sculptor.box([thickness * 0.92, maxHeight * rng.range(0.7, 1), 0.13], shadeColour(rng.pick(BOOK_COLOURS), rng.range(0.75, 1.1)), {
        at: [at[0] + x + thickness / 2, at[1], at[2]], turn: [0, 0, rng.chance(0.15) ? 0.14 : 0],
      });
    }
    x += thickness;
  }
}

/** Head towards -Z; about 0.9 by 1.8 tiles. */
const bed: PropSculpt = (sculptor, variant) => {
  const isIron = variant === 1;
  const isStripped = variant === 3;
  const frame = isIron ? PALETTE.metalDark : PALETTE.woodDark;
  const blanket = [PALETTE.cloth[0], PALETTE.cloth[5], PALETTE.cloth[2], PALETTE.linen][variant]!;
  sculptor.box([0.88, 0.1, 1.72], frame, { at: [0, 0.16, 0] });
  sculptLegs(sculptor, 0.4, 0.82, 0.2, 0.08, frame);
  sculptor.box([0.82, 0.13, 1.64], PALETTE.linen, { at: [0, 0.25, 0], wobble: 0.012 });
  for (const [z, height] of [[-0.88, 0.72], [0.88, 0.46]] as const) {
    if (isIron) {
      for (const x of [-0.42, 0.42]) sculptor.box([0.05, height, 0.05], frame, { at: [x, 0, z] });
      sculptor.box([0.88, 0.04, 0.04], frame, { at: [0, height - 0.06, z] });
      for (let bar = 0; bar < 5; bar++) sculptor.box([0.022, height - 0.25, 0.022], frame, { at: [-0.28 + bar * 0.14, 0.2, z] });
    } else {
      sculptor.box([0.92, height - 0.05, 0.06], frame, { at: [0, 0.05, z], taper: [0.94, 1], wobble: 0.008 });
    }
  }
  if (!isStripped) {
    sculptor.box([0.9, 0.1, 1.12], blanket, { at: [0, 0.32, 0.26], turn: [0, 0.02, 0], wobble: 0.022, mottle: 0.1 });
    sculptor.box([0.9, 0.05, 0.2], PALETTE.linen, { at: [0, 0.39, -0.28], turn: [0, 0.02, 0], wobble: 0.015 });
  } else {
    sculptor.lump([0.35, 0.09, 0.28], blanket, { at: [0.1, 0.4, 0.5], wobble: 0.05 });
  }
  sculptor.box([0.56, 0.12, 0.3], PALETTE.salt, { at: [0, 0.37, -0.62], turn: [-0.12, 0.08, 0], taper: [0.8, 0.75], wobble: 0.015 });
};

const table: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const wood = [PALETTE.woodWeathered, PALETTE.woodDark, PALETTE.woodPale, PALETTE.woodWeathered][variant]!;
  const isRound = variant === 1;
  if (isRound) {
    sculptor.tube(0.46, 0.46, 0.05, 9, wood, { at: [0, 0.44, 0] });
    sculptor.lathe([[0.22, 0], [0.07, 0.08], [0.06, 0.4], [0.16, 0.45]], 6, wood);
  } else {
    for (let plank = 0; plank < 4; plank++) sculptor.box([1.15, 0.045, 0.165], shadeColour(wood, rng.range(0.9, 1.1)), { at: [0, 0.44, -0.255 + plank * 0.17] });
    sculptLegs(sculptor, 0.5, 0.26, 0.45, 0.07, shadeColour(wood, 0.85));
  }
  // Interrupted meals
  if (variant === 0) {
    for (const x of [-0.3, 0.25]) {
      sculptor.tube(0.07, 0.1, 0.02, 8, PALETTE.salt, { at: [x, 0.485, 0.08] });
      sculptor.tube(0.035, 0.04, 0.08, 6, PALETTE.hullBlue, { at: [x + 0.16, 0.485, -0.05] });
    }
  } else if (variant === 1) {
    sculptor.lathe([[0.05, 0], [0.055, 0.14], [0.02, 0.2], [0.02, 0.27]], 6, PALETTE.oak, { at: [0.1, 0.49, 0.05], surface: 'gloss' });
    sculptor.tube(0.03, 0.035, 0.08, 6, PALETTE.metalPale, { at: [-0.12, 0.49, 0.12] });
  } else if (variant === 2) {
    sculptor.box([0.3, 0.012, 0.22], PALETTE.paper, { at: [-0.1, 0.487, 0], turn: [0, 0.4, 0] });
    sculptor.box([0.2, 0.05, 0.15], PALETTE.crossRed, { at: [0.3, 0.487, -0.1], turn: [0, -0.3, 0] });
  } else {
    sculptor.lathe([[0.12, 0], [0.16, 0.09]], 8, PALETTE.metalPale, { at: [0.2, 0.485, 0] });
    sculptor.tube(0.04, 0.045, 0.09, 6, PALETTE.salt, { at: [-0.3, 0.53, 0.1], turn: [0, 0, 1.5] });
  }
};

const chair: PropSculpt = (sculptor, variant) => {
  const wood = [PALETTE.woodDark, PALETTE.woodWeathered, PALETTE.woodPale, PALETTE.woodDark][variant]!;
  const isToppled = variant === 3;
  const sculptUpright = (): void => {
    sculptLegs(sculptor, 0.15, 0.15, 0.29, 0.045, wood);
    sculptor.box([0.38, 0.04, 0.38], wood, { at: [0, 0.28, 0] });
    for (const x of [-0.16, 0.16]) sculptor.box([0.04, 0.42, 0.04], wood, { at: [x, 0.3, -0.17], turn: [-0.1, 0, 0] });
    if (variant === 1) {
      sculptor.box([0.33, 0.3, 0.05], PALETTE.cloth[5], { at: [0, 0.38, -0.185], turn: [-0.1, 0, 0] });
      sculptor.box([0.35, 0.05, 0.34], PALETTE.cloth[5], { at: [0, 0.31, 0.01], taper: [0.85, 0.85] });
    } else {
      for (const y of [0.45, 0.62]) sculptor.box([0.34, 0.06, 0.025], wood, { at: [0, y, -0.19 - (y - 0.45) * 0.1], turn: [-0.1, 0, 0] });
    }
  };
  if (isToppled) sculptor.within({ at: [0, 0.17, 0.2], turn: [-1.6, 0.0, 0.0] }, sculptUpright);
  else sculptUpright();
};

const bookshelf: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const wood = variant % 2 === 0 ? PALETTE.woodDark : PALETTE.woodWeathered;
  const height = 1.3;
  const shelves = 4;
  sculptor.within({ turn: variant === 2 ? [0, 0, 0.05] : [0, 0, 0] }, () => {
    sculptor.box([0.96, height, 0.03], shadeColour(wood, 0.7), { at: [0, 0, -0.14] });
    for (const x of [-0.47, 0.47]) sculptor.box([0.045, height, 0.3], wood, { at: [x, 0, 0] });
    sculptor.box([1.04, 0.05, 0.34], wood, { at: [0, height, 0] });
    for (let shelf = 0; shelf < shelves; shelf++) {
      const y = 0.06 + shelf * 0.31;
      sculptor.box([0.92, 0.03, 0.28], wood, { at: [0, y - 0.03, 0] });
      const isEmptied = variant === 3 && shelf > 1;
      if (isEmptied) sculptor.box([0.2, 0.05, 0.14], rng.pick(BOOK_COLOURS), { at: [rng.range(-0.3, 0.3), y, 0.03], turn: [0, 0.4, 0] });
      else sculptBookRow(sculptor, [-0.44, y, 0.02], 0.88, 0.24);
    }
  });
  if (variant >= 2) {
    for (let book = 0; book < 4; book++) sculptor.box([0.15, 0.04, 0.2], rng.pick(BOOK_COLOURS), { at: [rng.range(-0.4, 0.4), 0, rng.range(0.24, 0.42)], turn: [0, rng.range(0, 3), 0] });
  }
};

/** Cast-iron range with its flue; the last variant is a parlour stove. */
const stove: PropSculpt = (sculptor, variant) => {
  const iron = mixColours(PALETTE.metalDark, PALETTE.soot, 0.4);
  if (variant === 3) {
    sculptLegs(sculptor, 0.16, 0.16, 0.14, 0.05, iron);
    sculptor.lathe([[0.2, 0.12], [0.27, 0.24], [0.24, 0.6], [0.14, 0.7]], 8, iron, { surface: 'gloss' });
    sculptor.box([0.2, 0.16, 0.05], PALETTE.metalRust, { at: [0, 0.3, 0.24] });
  } else {
    const enamel = [iron, PALETTE.clapboardWhite, mixColours(PALETTE.pine, iron, 0.4)][variant]!;
    sculptLegs(sculptor, 0.36, 0.22, 0.12, 0.06, iron);
    sculptor.box([0.86, 0.42, 0.56], enamel, { at: [0, 0.1, 0], surface: 'gloss' });
    sculptor.box([0.92, 0.05, 0.62], iron, { at: [0, 0.52, 0], surface: 'gloss' });
    for (const x of [-0.22, 0.2]) {
      sculptor.tube(0.12, 0.12, 0.015, 8, PALETTE.soot, { at: [x, 0.57, 0.05] });
      sculptor.box([0.3, 0.24, 0.02], shadeColour(enamel, 0.75), { at: [x, 0.18, 0.285], surface: 'gloss' });
      sculptor.box([0.18, 0.025, 0.03], PALETTE.brass, { at: [x, 0.37, 0.305], surface: 'gloss' });
    }
    sculptor.lathe([[0.1, 0], [0.12, 0.1], [0.05, 0.15]], 7, PALETTE.metalPale, { at: [0.2, 0.585, 0.05], surface: 'gloss' });
    sculptor.box([0.86, 0.22, 0.05], enamel, { at: [0, 0.57, -0.28], surface: 'gloss' });
  }
  sculptor.tube(0.065, 0.065, 1.0, 7, iron, { at: [variant === 3 ? 0 : -0.25, 0.6, -0.16] });
};

/** Congregation sits looking towards +Z. */
const pew: PropSculpt = (sculptor, variant) => {
  const wood = variant % 2 === 0 ? PALETTE.woodDark : mixColours(PALETTE.woodDark, PALETTE.woodWeathered, 0.6);
  sculptor.within({ turn: variant === 2 ? [0, 0.08, 0] : [0, 0, 0] }, () => {
    sculptor.box([1.7, 0.05, 0.34], wood, { at: [0, 0.28, 0.03] });
    sculptor.box([1.7, 0.42, 0.045], wood, { at: [0, 0.28, -0.16], turn: [-0.12, 0, 0] });
    sculptor.box([1.74, 0.045, 0.08], shadeColour(wood, 1.15), { at: [0, 0.69, -0.21] });
    for (const x of [-0.84, 0.84]) {
      sculptor.within({ at: [x, 0, 0], turn: [0, -Math.PI / 2, 0] }, () => {
        sculptor.extrude([[-0.26, 0], [0.22, 0], [0.22, 0.4], [0.05, 0.46], [-0.14, 0.76], [-0.28, 0.76]], 0.06, wood);
      });
    }
    if (variant === 1 || variant === 3) sculptor.box([0.12, 0.04, 0.17], PALETTE.crossRed, { at: [0.4, 0.33, 0.05], turn: [0, 0.3, 0] });
    if (variant === 3) sculptor.lump([0.2, 0.08, 0.13], PALETTE.sundayDress[0], { at: [-0.4, 0.37, 0.04] });
  });
};

const altarTable: PropSculpt = (sculptor, variant) => {
  const cloth = [PALETTE.linen, PALETTE.cultRobe, PALETTE.linen, PALETTE.cultRobeDark][variant]!;
  sculptor.box([1.3, 0.52, 0.55], PALETTE.woodDark, { wobble: 0.008 });
  sculptor.box([1.42, 0.05, 0.64], PALETTE.woodWeathered, { at: [0, 0.52, 0] });
  sculptor.box([0.78, 0.015, 0.67], cloth, { at: [0, 0.572, 0] });
  for (const side of [-1, 1]) sculptor.box([0.78, 0.36, 0.015], cloth, { at: [0, 0.22, side * 0.332], wobble: 0.008 });
  const hasBeenRededicated = variant % 2 === 1; // by the Third Oath
  if (hasBeenRededicated) {
    sculptor.lathe([[0.06, 0], [0.04, 0.05], [0.15, 0.13]], 8, PALETTE.innsmouthGold, { at: [0, 0.585, 0], surface: 'gloss' });
    sculptor.lump([0.05, 0.03, 0.05], PALETTE.seaweed, { at: [0.02, 0.7, 0] });
  } else {
    sculptor.box([0.05, 0.42, 0.04], PALETTE.brass, { at: [0, 0.585, -0.08], surface: 'gloss' });
    sculptor.box([0.24, 0.05, 0.04], PALETTE.brass, { at: [0, 0.83, -0.08], surface: 'gloss' });
    sculptor.box([0.28, 0.05, 0.2], PALETTE.paper, { at: [0, 0.585, 0.13], turn: [0.1, 0, 0] });
  }
  for (const x of [-0.5, 0.5]) sculptCandle(sculptor, [x, 0.57, 0], variant === 2 ? 0.08 : 0.18);
};

const counter: PropSculpt = (sculptor, variant) => {
  const wood = [PALETTE.woodWeathered, PALETTE.woodDark, PALETTE.woodPale, PALETTE.woodDark][variant]!;
  sculptor.box([0.98, 0.56, 0.5], wood, { mottle: 0.05 });
  sculptor.box([1.04, 0.06, 0.6], shadeColour(wood, 0.75), { at: [0, 0.56, 0], surface: 'gloss' });
  for (let panel = 0; panel < 3; panel++) sculptor.box([0.26, 0.38, 0.02], shadeColour(wood, 0.82), { at: [-0.32 + panel * 0.32, 0.09, 0.255] });
  if (variant === 0) {
    sculptor.box([0.3, 0.16, 0.26], PALETTE.metalDark, { at: [-0.2, 0.62, 0], surface: 'gloss' });
    sculptor.box([0.26, 0.13, 0.06], PALETTE.brass, { at: [-0.2, 0.78, -0.06], surface: 'gloss' });
  } else if (variant === 1) {
    for (let glass = 0; glass < 3; glass++) sculptor.lathe([[0.04, 0], [0.045, 0.13], [0.018, 0.19], [0.018, 0.26]], 6, [PALETTE.oak, PALETTE.roofTile, PALETTE.hullBlue][glass]!, { at: [-0.3 + glass * 0.17, 0.62, -0.08], surface: 'gloss' });
  } else if (variant === 2) {
    for (let tin = 0; tin < 4; tin++) sculptor.tube(0.05, 0.05, 0.11, 7, tin % 2 ? PALETTE.crossRed : PALETTE.metalPale, { at: [0.05 + (tin % 3) * 0.12, tin === 3 ? 0.73 : 0.62, 0], surface: 'gloss' });
  } else {
    sculptor.tube(0.03, 0.035, 0.1, 6, PALETTE.metalPale, { at: [0.3, 0.62, 0.05], surface: 'gloss' });
    sculptor.box([0.22, 0.015, 0.16], PALETTE.linen, { at: [-0.1, 0.62, 0.1], turn: [0, 0.4, 0] });
  }
};

/** Braided or woven, always a little rucked. 1.6 by 1.1 tiles. */
const rug: PropSculpt = (sculptor, variant) => {
  const colours = [[PALETTE.cloth[5], PALETTE.linen], [PALETTE.hullBlue, PALETTE.linen], [PALETTE.oak, PALETTE.hay], [PALETTE.roofTile, PALETTE.cloth[4]]][variant]! as [number, number];
  const isOval = variant % 2 === 1;
  const layers = [1, 0.8, 0.58, 0.34];
  layers.forEach((scale, layer) => {
    const colour = layer % 2 === 0 ? colours[0] : colours[1];
    const lift = 0.012 + layer * 0.004;
    if (isOval) sculptor.lathe([[scale, 0], [scale, lift]], 12, colour, { stretch: [0.82, 0.55] });
    else sculptor.box([1.6 * scale, lift, 1.1 * (1 - (1 - scale) * 1.25)], colour, {});
  });
  return { groundShade: 1 };
};

export const FURNITURE_SCULPTS = {
  bed, table, chair, bookshelf, stove, pew, counter, rug,
  altar_table: altarTable,
} satisfies Record<string, PropSculpt>;
