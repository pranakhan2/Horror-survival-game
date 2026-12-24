/** Trees, undergrowth and other growing (or long dead) things. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import type { PropSculpt } from './propSculpt';

const TAU = Math.PI * 2;

// ---------------------------------------------------------------------------
// Pines
// ---------------------------------------------------------------------------

interface PineForm {
  height: number;
  /** Height at which the needles begin; high values show a bare trunk. */
  bareTrunk: number;
  layers: number;
  /** Radius of the lowest layer of branches. */
  spread: number;
}

const PINE_FORMS: readonly PineForm[] = [
  { height: 3.3, bareTrunk: 0.35, layers: 6, spread: 0.92 },
  { height: 4.1, bareTrunk: 1.25, layers: 6, spread: 0.8 },
  { height: 2.5, bareTrunk: 0.22, layers: 5, spread: 0.85 },
  { height: 3.7, bareTrunk: 0.75, layers: 6, spread: 0.72 },
];

/** One tier of needles: a drooping, jagged-edged skirt around the trunk. */
function sculptNeedleTier(sculptor: Sculptor, centre: Vec3, radius: number, height: number, colour: number): void {
  const { rng } = sculptor;
  const points = 10;
  const apex: Vec3 = [centre[0], centre[1] + height, centre[2]];
  const underside: Vec3 = [centre[0], centre[1] + height * 0.3, centre[2]];
  const spin = rng.range(0, TAU);
  const rim = Array.from({ length: points }, (_, index): Vec3 => {
    const isBoughTip = index % 2 === 0;
    const angle = spin + (index / points) * TAU + rng.range(-0.12, 0.12);
    const reach = radius * (isBoughTip ? rng.range(0.92, 1.14) : rng.range(0.6, 0.74));
    const droop = height * (isBoughTip ? rng.range(-0.2, -0.04) : rng.range(0.06, 0.16));
    return [centre[0] + Math.cos(angle) * reach, centre[1] + droop, centre[2] + Math.sin(angle) * reach];
  });
  rim.forEach((point, index) => {
    const next = rim[(index + 1) % points]!;
    sculptor.facet([point, apex, next], colour, { mottle: 0.13 });
    sculptor.facet([underside, point, next], shadeColour(colour, 0.55));
  });
}

const pine: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const form = PINE_FORMS[variant]!;
  const lean: Vec3 = [rng.range(-0.16, 0.16), 0, rng.range(-0.16, 0.16)];
  const axisAt = (height: number): Vec3 => {
    const bend = (height / form.height) ** 1.6;
    return [lean[0] * bend, height, lean[2] * bend];
  };
  sculptor.limb([[0, -0.1, 0], axisAt(form.height * 0.45), axisAt(form.height * 0.9)], 0.13, 0.03, PALETTE.woodDark, { sides: 5, isOpenEnded: true });

  const deadSnags = Math.round(form.bareTrunk * 5);
  for (let snag = 0; snag < deadSnags; snag++) {
    const height = rng.range(0.4, Math.max(0.5, form.bareTrunk + 0.2));
    const angle = rng.range(0, TAU);
    const reach = rng.range(0.18, 0.4);
    const base = axisAt(height);
    const tip: Vec3 = [base[0] + Math.cos(angle) * reach, height - rng.range(-0.05, 0.12), base[2] + Math.sin(angle) * reach];
    sculptor.strut(base, tip, 0.03, 0.008, PALETTE.deadWood, { sides: 3 });
  }

  const crownHeight = form.height - form.bareTrunk;
  for (let layer = 0; layer < form.layers; layer++) {
    const progress = layer / form.layers;
    const base = axisAt(form.bareTrunk + crownHeight * progress * 0.94);
    const radius = form.spread * (1 - progress * 0.8) * rng.range(0.9, 1.1);
    const height = (crownHeight / form.layers) * (1.75 - progress * 0.35);
    const colour = mixColours(PALETTE.pineDark, mixColours(PALETTE.pine, PALETTE.lichen, 0.22), progress);
    const offset: Vec3 = [base[0] + rng.range(-0.05, 0.05), base[1], base[2] + rng.range(-0.05, 0.05)];
    sculptNeedleTier(sculptor, offset, radius, height, colour);
  }
  return { groundShade: 0.7, groundShadeHeight: 0.8 };
};

// ---------------------------------------------------------------------------
// Broadleaf trees
// ---------------------------------------------------------------------------

const oak: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const trunkHeight = [0.95, 0.75, 1.15, 0.85][variant]!;
  const leafColour = [
    PALETTE.oak,
    mixColours(PALETTE.oak, PALETTE.oakAutumn, 0.55),
    mixColours(PALETTE.oak, PALETTE.pine, 0.4),
    PALETTE.oakAutumn,
  ][variant]!;
  const lean = rng.range(-0.14, 0.14);
  const fork: Vec3 = [lean, trunkHeight, rng.range(-0.1, 0.1)];

  sculptor.limb([[0, -0.1, 0], [lean * 0.2, trunkHeight * 0.4, 0], fork], 0.23, 0.14, PALETTE.woodDark, { sides: 6, isOpenEnded: true });
  for (let root = 0; root < 3; root++) {
    const angle = (root / 3) * TAU + rng.range(-0.4, 0.4);
    sculptor.strut([0, 0.18, 0], [Math.cos(angle) * 0.36, -0.06, Math.sin(angle) * 0.36], 0.1, 0.04, PALETTE.woodDark, { sides: 3, isOpenEnded: true });
  }

  const boughs = 5;
  const spin = rng.range(0, TAU);
  for (let bough = 0; bough < boughs; bough++) {
    const angle = spin + (bough / boughs) * TAU + rng.range(-0.3, 0.3);
    const reach = rng.range(0.5, 0.82);
    const height = trunkHeight + rng.range(0.32, 0.75);
    const tip: Vec3 = [fork[0] + Math.cos(angle) * reach, height, fork[2] + Math.sin(angle) * reach];
    if (bough < 4) sculptor.strut(fork, tip, 0.085, 0.035, PALETTE.woodDark, { sides: 3, isOpenEnded: true });
    const size = rng.range(0.4, 0.56);
    const colour = shadeColour(leafColour, 0.72 + (height - trunkHeight) * 0.35);
    sculptor.lump([size, size * 0.72, size], colour, { at: tip, turn: [0, rng.range(0, TAU), 0], wobble: 0.1, mottle: 0.15 });
  }
  const crownColour = mixColours(leafColour, PALETTE.lichen, 0.12);
  sculptor.lump([0.68, 0.5, 0.66], crownColour, { at: [fork[0], trunkHeight + 0.95, fork[2]], detail: 1, wobble: 0.075, mottle: 0.14 });
  return { groundShade: 0.65, groundShadeHeight: 0.9 };
};

const birch: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const stemCount = [1, 2, 3, 1][variant]!;
  const isNearlyBare = variant === 3;
  for (let stem = 0; stem < stemCount; stem++) {
    const heading = (stem / stemCount) * TAU + rng.range(0, 0.8);
    const lean = stemCount === 1 ? rng.range(0.1, 0.25) : rng.range(0.35, 0.55);
    const height = rng.range(2.3, 2.9) * (stem === 0 ? 1.08 : 0.88);
    const footOffset = stemCount === 1 ? 0 : 0.08;
    const along = (progress: number): Vec3 => {
      const drift = footOffset + lean * progress ** 1.3;
      return [Math.cos(heading) * drift, height * progress, Math.sin(heading) * drift];
    };
    const bandCount = [0, 6, 4, 3][stemCount]!;
    for (let band = 0; band < bandCount; band++) {
      const from = band / bandCount;
      const to = (band + 1) / bandCount;
      const isDarkScar = rng.chance(0.35);
      const colour = band === 0
        ? mixColours(PALETTE.birchBark, PALETTE.woodDark, 0.6)
        : isDarkScar ? shadeColour(PALETTE.birchBark, 0.62) : PALETTE.birchBark;
      sculptor.strut(along(from), along(to), 0.075 * (1 - from * 0.75), 0.075 * (1 - to * 0.75), colour, { sides: 4, isOpenEnded: true });
    }
    const clumps = isNearlyBare ? 4 : [0, 7, 4, 3][stemCount]!;
    for (let clump = 0; clump < clumps; clump++) {
      const progress = 0.5 + (clump / clumps) * 0.52;
      const base = along(progress - 0.08);
      const angle = clump * 2.4 + rng.range(-0.4, 0.4);
      const reach = (1.15 - progress) * rng.range(0.5, 0.85);
      const tip: Vec3 = [base[0] + Math.cos(angle) * reach, height * progress + 0.12, base[2] + Math.sin(angle) * reach];
      if (stemCount < 3) sculptor.strut(base, tip, 0.022, 0.01, PALETTE.woodDark, { sides: 3 });
      const size = rng.range(0.2, 0.31);
      const colour = shadeColour(mixColours(PALETTE.birchLeaf, PALETTE.oak, rng.range(0, 0.5)), 0.8 + progress * 0.25);
      sculptor.lump([size, size * 0.85, size], colour, { at: tip, wobble: 0.06, mottle: 0.16 });
    }
  }
  return { groundShade: 0.7, groundShadeHeight: 0.6 };
};

// ---------------------------------------------------------------------------
// Dead wood
// ---------------------------------------------------------------------------

/** A crooked branch that splits into smaller ones, bending as if it were reaching for something. */
function sculptBareBranch(
  sculptor: Sculptor, from: Vec3, heading: number, climb: number, length: number, radius: number, generations: number,
): void {
  const { rng } = sculptor;
  const step = (origin: Vec3, turn: number, rise: number, distance: number): Vec3 => [
    origin[0] + Math.cos(heading + turn) * Math.cos(rise) * distance,
    origin[1] + Math.sin(rise) * distance,
    origin[2] + Math.sin(heading + turn) * Math.cos(rise) * distance,
  ];
  const elbow = step(from, rng.range(-0.3, 0.3), climb - 0.25, length * 0.5);
  const tip = step(elbow, rng.range(-0.5, 0.5), climb + 0.35, length * 0.5);
  const colour = shadeColour(PALETTE.deadWood, 0.85 + generations * 0.05);
  sculptor.strut(from, elbow, radius, radius * 0.7, colour, { sides: 3, isOpenEnded: true });
  sculptor.strut(elbow, tip, radius * 0.7, generations === 0 ? 0.006 : radius * 0.5, colour, { sides: 3, isOpenEnded: true });
  if (generations === 0) return;
  sculptBareBranch(sculptor, tip, heading + rng.range(0.3, 0.8), climb + rng.range(-0.3, 0.25), length * 0.66, radius * 0.5, generations - 1);
  sculptBareBranch(sculptor, elbow, heading - rng.range(0.5, 1), climb + rng.range(-0.1, 0.4), length * 0.6, radius * 0.45, generations - 1);
}

const deadTree: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const trunkHeight = [1.25, 0.9, 1.6, 0.8][variant]!;
  const boughs = variant === 3 ? 2 : 3;
  const twist = rng.range(0.12, 0.28);
  const crown: Vec3 = [twist, trunkHeight, -twist * 0.5];
  sculptor.limb([[0, -0.1, 0], [-twist * 0.7, trunkHeight * 0.5, 0.05], crown], 0.18, 0.1, PALETTE.deadWood, { sides: 5, isOpenEnded: true });
  for (let root = 0; root < 4; root++) {
    const angle = (root / 4) * TAU + rng.range(-0.3, 0.3);
    sculptor.strut([0, 0.16, 0], [Math.cos(angle) * 0.38, -0.05, Math.sin(angle) * 0.38], 0.075, 0.025, PALETTE.deadWood, { sides: 3, isOpenEnded: true });
  }
  if (variant === 3) {
    // Lightning-struck: a splintered top beside the surviving boughs.
    sculptor.cone(0.1, 0.55, 3, PALETTE.woodPale, { at: crown, turn: [0.1, 0.4, -0.15] });
    sculptor.cone(0.06, 0.35, 3, PALETTE.deadWood, { at: [crown[0] - 0.06, crown[1], crown[2] + 0.04], turn: [0.2, 0, 0.2] });
  }
  const spin = rng.range(0, TAU);
  for (let bough = 0; bough < boughs; bough++) {
    sculptBareBranch(sculptor, crown, spin + (bough / boughs) * TAU, rng.range(0.55, 0.95), rng.range(0.85, 1.15), 0.075, bough === 2 ? 1 : 2);
  }
  return { groundShade: 0.65, groundShadeHeight: 0.7 };
};

const stump: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const radius = rng.range(0.2, 0.28);
  const height = [0.28, 0.42, 0.2, 0.34][variant]!;
  sculptor.lathe([[radius * 1.25, -0.05], [radius, height * 0.5], [radius * 0.95, height]], 7, PALETTE.woodDark, { wobble: 0.02 });
  sculptor.tube(radius * 0.8, radius * 0.75, 0.03, 7, PALETTE.woodPale, { at: [0, height - 0.005, 0] });
  for (let root = 0; root < 4; root++) {
    const angle = (root / 4) * TAU + rng.range(-0.4, 0.4);
    sculptor.strut([0, 0.12, 0], [Math.cos(angle) * radius * 1.9, -0.05, Math.sin(angle) * radius * 1.9], 0.09, 0.03, PALETTE.woodDark, { sides: 3 });
  }
  if (variant === 1) sculptor.cone(0.09, 0.3, 3, PALETTE.woodPale, { at: [radius * 0.5, height - 0.03, 0], turn: [0, 0, -0.15] });
  if (variant % 2 === 0) sculptor.lump([0.13, 0.05, 0.1], PALETTE.moss, { at: [-radius * 0.4, height, radius * 0.3] });
};

const fallenLog: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const length = [1.5, 1.2, 1.8, 1.35][variant]!;
  const radius = rng.range(0.14, 0.2);
  const bark = mixColours(PALETTE.woodDark, PALETTE.deadWood, 0.4);
  const half = length / 2;
  sculptor.limb([[-half, radius * 0.8, 0], [0, radius * 0.95, rng.range(-0.07, 0.07)], [half, radius * 0.7, 0]], radius, radius * 0.8, bark, {
    sides: 7, topColour: PALETTE.moss,
  });
  sculptor.strut([-half - 0.012, radius * 0.8, 0], [-half + 0.01, radius * 0.8, 0], radius * 0.78, radius * 0.78, PALETTE.woodPale, { sides: 7 });
  for (let branch = 0; branch < 3; branch++) {
    const x = rng.range(-half * 0.6, half * 0.8);
    const side = branch % 2 === 0 ? 1 : -1;
    sculptor.strut([x, radius, 0], [x + 0.15, radius + rng.range(0.12, 0.35), side * rng.range(0.15, 0.35)], 0.045, 0.015, bark, { sides: 3 });
  }
  if (variant >= 2) {
    for (let bracket = 0; bracket < 4; bracket++) {
      sculptor.lump([0.07, 0.022, 0.06], PALETTE.mushroom, { at: [-half * 0.5 + bracket * 0.13, radius * 1.1, radius * 0.95] });
    }
  }
};

// ---------------------------------------------------------------------------
// Undergrowth
// ---------------------------------------------------------------------------

const bush: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const colour = [
    PALETTE.bush,
    mixColours(PALETTE.bush, PALETTE.pine, 0.5),
    mixColours(PALETTE.bush, PALETTE.oakAutumn, 0.5),
    PALETTE.bush,
  ][variant]!;
  const clumps = variant === 1 ? 3 : 4;
  for (let clump = 0; clump < clumps; clump++) {
    const isCentre = clump === 0;
    const angle = (clump / clumps) * TAU + rng.range(-0.4, 0.4);
    const reach = isCentre ? 0.05 : rng.range(0.18, 0.28);
    const size = isCentre ? 0.33 : rng.range(0.2, 0.28);
    sculptor.lump([size, size * 0.85, size], shadeColour(colour, rng.range(0.85, 1.1)), {
      at: [Math.cos(angle) * reach, size * 0.62, Math.sin(angle) * reach], wobble: 0.055, mottle: 0.16,
    });
  }
  for (let twig = 0; twig < 4; twig++) {
    const angle = rng.range(0, TAU);
    sculptor.strut([0, 0.25, 0], [Math.cos(angle) * 0.35, rng.range(0.45, 0.68), Math.sin(angle) * 0.35], 0.016, 0.006, PALETTE.deadWood, { sides: 3 });
  }
  if (variant === 3) {
    for (let berry = 0; berry < 7; berry++) {
      const angle = rng.range(0, TAU);
      sculptor.lump([0.03, 0.03, 0.03], PALETTE.crossRed, { at: [Math.cos(angle) * 0.34, rng.range(0.25, 0.45), Math.sin(angle) * 0.34] });
    }
  }
  return { groundShade: 0.55, groundShadeHeight: 0.4 };
};

interface BladeShape {
  heading: number;
  height: number;
  /** How far the tip arches outwards. */
  bend: number;
  width: number;
}

/** A tapering blade that bends outwards halfway up. */
function sculptBlade(sculptor: Sculptor, base: Vec3, blade: BladeShape, colour: number): void {
  const at = (progress: number, side: number): Vec3 => {
    const drift = blade.bend * progress ** 2;
    return [
      base[0] + Math.cos(blade.heading) * drift + Math.sin(blade.heading) * blade.width * side,
      base[1] + blade.height * progress,
      base[2] + Math.sin(blade.heading) * drift - Math.cos(blade.heading) * blade.width * side,
    ];
  };
  sculptor.sheet([at(0, -1), at(0, 1), at(0.6, 0.7), at(1, 0), at(0.6, -0.7)], colour, { mottle: 0.14 });
}

const reeds: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const stems = [9, 7, 11, 8][variant]!;
  for (let stem = 0; stem < stems; stem++) {
    const base: Vec3 = [rng.range(-0.3, 0.3), -0.05, rng.range(-0.3, 0.3)];
    const height = rng.range(0.65, 1.15);
    const colour = mixColours(PALETTE.reeds, PALETTE.grassDry, rng.next());
    sculptBlade(sculptor, base, { heading: rng.range(0, TAU), height, bend: rng.range(0.08, 0.3), width: 0.028 }, colour);
    const isBulrush = stem % 3 === 0;
    if (isBulrush) {
      const head: Vec3 = [base[0] + rng.range(-0.1, 0.1), height * 1.05, base[2] + rng.range(-0.1, 0.1)];
      sculptor.strut(base, head, 0.012, 0.01, PALETTE.reeds, { sides: 3 });
      sculptor.tube(0.028, 0.024, 0.17, 4, PALETTE.woodDark, { at: [head[0], head[1] - 0.08, head[2]] });
    }
  }
  return { groundShade: 0.5, groundShadeHeight: 0.6 };
};

const tallGrass: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const blades = [12, 10, 14, 9][variant]!;
  const greenness = [0, 0.6, 0.35, 0.9][variant]!;
  const colour = mixColours(PALETTE.grassDry, PALETTE.oak, greenness);
  for (let index = 0; index < blades; index++) {
    const heading = (index / blades) * TAU + rng.range(-0.3, 0.3);
    const reach = rng.range(0.02, 0.2);
    const base: Vec3 = [Math.cos(heading) * reach, -0.03, Math.sin(heading) * reach];
    sculptBlade(sculptor, base, { heading, height: rng.range(0.22, 0.48), bend: rng.range(0.08, 0.24), width: 0.026 }, colour);
  }
  return { groundShade: 0.5, groundShadeHeight: 0.3 };
};

const mushrooms: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const count = [5, 4, 7, 3][variant]!;
  const capColour = variant % 2 === 0 ? PALETTE.mushroom : PALETTE.mushroomCap;
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4;
    const reach = 0.06 + index * 0.035;
    const height = rng.range(0.08, 0.2) * (variant === 3 ? 1.5 : 1);
    const radius = height * rng.range(0.4, 0.55);
    const foot: Vec3 = [Math.cos(angle) * reach, 0, Math.sin(angle) * reach];
    const top: Vec3 = [foot[0] + rng.range(-0.02, 0.02), height, foot[2] + rng.range(-0.02, 0.02)];
    sculptor.strut(foot, top, radius * 0.32, radius * 0.24, PALETTE.mushroom, { sides: 4 });
    sculptor.lathe([[radius * 0.9, 0], [radius, radius * 0.25], [radius * 0.55, radius * 0.7], [0, radius * 0.85]], 6, capColour, {
      at: [top[0], top[1] - radius * 0.2, top[2]], turn: [rng.range(-0.2, 0.2), 0, rng.range(-0.2, 0.2)],
    });
  }
  return { groundShade: 0.75, groundShadeHeight: 0.1 };
};

export const VEGETATION_SCULPTS = {
  pine, oak, birch, bush, reeds, stump, mushrooms,
  dead_tree: deadTree,
  fallen_log: fallenLog,
  tall_grass: tallGrass,
} satisfies Record<string, PropSculpt>;
