/** Stone and salt water: curios older than the houses, or made by those who wished they were. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import type { PropSculpt } from '../props/propSculpt';
import { sculptStoneBlock } from '../props/stone';
import { sculptCandle } from '../props/uncanny';
import { ELDER_SIGN, sculptSign } from '../signs';
import type { CurioRecipe } from './curio';

const TAU = Math.PI * 2;
const GLOSS = { surface: 'gloss' } as const;
const soapstone = mixColours(PALETTE.deepOneScale, PALETTE.lichen, 0.4);

/** A squatting thing in soapstone, worn smooth where hands have held it. Man, fish or frog, as you prefer. */
function sculptSquatFigure(sculptor: Sculptor, colour: number): void {
  const worn = shadeColour(colour, 1.35);
  const shade = shadeColour(colour, 0.7);
  sculptor.lathe([[0.1, 0], [0.135, 0.05], [0.125, 0.14], [0.1, 0.22], [0.06, 0.27]], 10, colour, { stretch: [1, 0.85], isSmooth: true, ...GLOSS });
  // Head: low, broad, no neck, a crest running back from the brow
  sculptor.lathe([[0.05, 0.24], [0.095, 0.275], [0.1, 0.32], [0.07, 0.375], [0.02, 0.395]], 10, worn, { stretch: [1, 1.05], at: [0, 0, 0.02], isSmooth: true, ...GLOSS });
  sculptor.sheet([[0, 0.385, 0.07], [0, 0.435, 0.02], [0, 0.42, -0.05], [0, 0.36, -0.115], [0, 0.22, -0.13], [0, 0.26, -0.06]], colour);
  sculptor.box([0.13, 0.012, 0.02], shade, { at: [0, 0.285, 0.108] });
  for (const side of [-1, 1]) {
    sculptor.lump([0.03, 0.03, 0.026], worn, { at: [side * 0.066, 0.345, 0.085], ...GLOSS, wobble: 0 });
    sculptor.box([0.008, 0.026, 0.006], PALETTE.monsterDark, { at: [side * 0.07, 0.333, 0.11] });
    sculptor.sheet([[side * 0.09, 0.33, 0.01], [side * 0.15, 0.35, -0.03], [side * 0.14, 0.29, -0.04], [side * 0.09, 0.27, 0]], colour);
    // Haunches drawn up, long forearms laid over the knees, webbed hands hanging
    sculptor.limb([[side * 0.1, 0.05, -0.02], [side * 0.165, 0.17, 0.08], [side * 0.13, 0.02, 0.14]], 0.046, 0.03, colour, { sides: 6, isOpenEnded: false, ...GLOSS });
    sculptor.sheet([[side * 0.09, 0.012, 0.12], [side * 0.18, 0.012, 0.12], [side * 0.2, 0.012, 0.23], [side * 0.13, 0.012, 0.25], [side * 0.08, 0.012, 0.22]], worn);
    sculptor.limb([[side * 0.1, 0.23, 0], [side * 0.185, 0.17, 0.05], [side * 0.12, 0.165, 0.15]], 0.032, 0.02, worn, { sides: 6, ...GLOSS });
    sculptor.sheet([[side * 0.1, 0.17, 0.14], [side * 0.15, 0.17, 0.14], [side * 0.15, 0.09, 0.175], [side * 0.12, 0.075, 0.18], [side * 0.09, 0.09, 0.175]], worn);
  }
}

const idol: PropSculpt = (sculptor) => {
  sculptor.box([0.62, 0.09, 0.56], PALETTE.stoneDark, { wobble: 0.015 });
  sculptor.box([0.46, 0.4, 0.42], PALETTE.stone, { at: [0, 0.09, 0], taper: [0.88, 0.88], wobble: 0.01 });
  sculptor.box([0.54, 0.08, 0.5], shadeColour(PALETTE.stone, 1.12), { at: [0, 0.49, 0], wobble: 0.01 });
  // Waves cut round the plinth
  for (let wave = 0; wave < 3; wave++) {
    const x = -0.13 + wave * 0.13;
    sculptor.limb([[x - 0.06, 0.26, 0.218], [x - 0.01, 0.33, 0.214], [x + 0.035, 0.31, 0.215], [x + 0.02, 0.27, 0.218]], 0.012, 0.01, PALETTE.stoneDark, { sides: 3 });
  }
  sculptor.within({ at: [0, 0.57, -0.02], scale: 1.18 }, () => sculptSquatFigure(sculptor, soapstone));
  // What was left for it, and recently
  for (const [x, z] of [[-0.2, 0.17], [0.21, 0.12]] as const) sculptor.lathe([[0.03, 0], [0.012, 0.018]], 7, PALETTE.innsmouthGold, { at: [x, 0.57, z], ...GLOSS });
  sculptor.lathe([[0.045, 0], [0.03, 0.02], [0.004, 0.06]], 6, PALETTE.bone, { at: [-0.25, 0.09, 0.22], turn: [0.9, 0.4, 0] });
  sculptor.lump([0.07, 0.02, 0.04], PALETTE.seaweed, { at: [0.22, 0.1, 0.22] });
};

/** A recess built for a saint and let to another tenant. */
const altarNiche: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const half = 0.4;
  sculptStoneBlock(sculptor, [0.94, 0.14, 0.5], { taper: [0.97, 0.95] });
  sculptStoneBlock(sculptor, [0.84, 0.32, 0.4], { at: [0, 0.13, -0.03], taper: [1, 1] });
  sculptor.box([0.94, 0.07, 0.5], shadeColour(PALETTE.stone, 1.15), { at: [0, 0.44, 0], wobble: 0.008 });
  // Back wall, pillars and an arch of wedge stones
  const recess = Array.from({ length: 9 }, (_, index): readonly [number, number] => {
    const angle = Math.PI * (index / 8);
    return [Math.cos(angle) * 0.27, 0.47 + Math.sin(angle) * 0.27];
  });
  sculptor.extrude([[-0.38, 0], [0.38, 0], [0.38, 0.47], ...recess, [-0.38, 0.47]], 0.1, shadeColour(PALETTE.stoneDark, 0.7), { at: [0, 0.5, -0.2] });
  for (const side of [-1, 1]) for (let course = 0; course < 3; course++) {
    sculptStoneBlock(sculptor, [0.14, 0.155, 0.2], { at: [side * (half - 0.07), 0.51 + course * 0.155, -0.14], taper: [0.98, 0.98], wobble: 0.008 });
  }
  const wedges = 7;
  for (let wedge = 0; wedge < wedges; wedge++) {
    const angle = ((wedge + 0.5) / wedges - 0.5) * Math.PI;
    const isKeystone = wedge === 3;
    sculptor.box([0.135, 0.18, isKeystone ? 0.25 : 0.2], rng.pick([PALETTE.stone, PALETTE.stoneMossy, shadeColour(PALETTE.stone, 0.88)]), {
      at: [Math.sin(angle) * 0.25, 0.97 + Math.cos(angle) * 0.25, -0.14], turn: [0, 0, -angle], taper: [1.35, 1], wobble: 0.006,
    });
  }
  // The tenant, small and very old; the saint's halo is still painted behind it
  sculptor.tube(0.17, 0.17, 0.01, 14, mixColours(PALETTE.brass, PALETTE.stoneDark, 0.35), { at: [0, 0.96, -0.148], turn: [Math.PI / 2, 0, 0] });
  sculptor.box([0.28, 0.06, 0.24], PALETTE.stone, { at: [0, 0.51, 0.01] });
  sculptor.within({ at: [0, 0.57, 0], scale: 0.95 }, () => sculptSquatFigure(sculptor, soapstone));
  for (const [x, z, height] of [[-0.36, 0.17, 0.16], [-0.26, 0.2, 0.07], [0.35, 0.17, 0.11], [0.24, 0.2, 0.05]] as const) sculptCandle(sculptor, [x, 0.51, z], height);
  // Wax and weed down the front
  for (const [x, length] of [[-0.36, 0.2], [-0.3, 0.1], [0.34, 0.15]] as const) sculptor.strut([x, 0.49, 0.252], [x, 0.49 - length, 0.215], 0.02, 0.008, PALETTE.salt, { sides: 4 });
  for (let strand = 0; strand < 5; strand++) {
    const x = -0.12 + strand * 0.065;
    sculptor.sheet([[x, 0.515, 0.256], [x + 0.035, 0.515, 0.256], [x + 0.02, 0.5 - rng.range(0.08, 0.22), 0.262]], PALETTE.seaweed);
  }
  return { groundShade: 0.6, groundShadeHeight: 0.4 };
};

/** Left by the tide. So was what is looking up out of it. */
const tidePool: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const stones = 13;
  sculptor.lathe([[0.4, 0], [0.4, 0.07]], 14, PALETTE.seaDeep, { stretch: [1, 0.86], ...GLOSS, mottle: 0.05 });
  sculptor.lathe([[0.3, 0], [0.3, 0.072]], 12, mixColours(PALETTE.seaDeep, PALETTE.seaShallow, 0.5), { stretch: [1, 0.8], at: [0.02, 0, 0.02], ...GLOSS, mottle: 0.05 });
  for (let stone = 0; stone < stones; stone++) {
    const angle = (stone / stones) * TAU;
    const isLow = stone % 4 === 1;
    sculptor.lump([rng.range(0.1, 0.13), isLow ? 0.09 : rng.range(0.12, 0.19), rng.range(0.09, 0.12)], rng.pick([PALETTE.stoneDark, PALETTE.stone, PALETTE.stoneMossy]), {
      at: [Math.cos(angle) * 0.4, 0.04, Math.sin(angle) * 0.36], turn: [0, rng.range(0, 3), 0], topColour: stone % 3 === 0 ? PALETTE.seaweed : shadeColour(PALETTE.stone, 1.1),
    });
  }
  // Under the surface: a pale oval, hair moving round it, two dark places
  const at = 0.077;
  const pale = mixColours(PALETTE.monsterPale, PALETTE.seaShallow, 0.18);
  const patch = (x: number, z: number, width: number, depth: number, height: number, colour: number, turn = 0): void =>
    sculptor.facet(Array.from({ length: 9 }, (_, index): Vec3 => {
      const angle = (index / 9) * TAU;
      const [across, along] = [Math.sin(angle) * width, Math.cos(angle) * depth];
      return [x + across * Math.cos(turn) + along * Math.sin(turn), height, z + along * Math.cos(turn) - across * Math.sin(turn)];
    }), colour, { mottle: 0 });
  for (let strand = 0; strand < 9; strand++) {
    const angle = -2.3 + strand * 0.5;
    const root: Vec3 = [Math.sin(angle) * 0.07, at - 0.002, -0.05 - Math.cos(angle) * 0.09];
    sculptor.limb([root, [root[0] * 2.1, at, root[2] - 0.05 - Math.abs(Math.cos(angle)) * 0.05], [root[0] * 2.6 + 0.03, at, root[2] - 0.08 + (strand % 2) * 0.06]], 0.01, 0.003, PALETTE.monsterDark, { sides: 3 });
  }
  patch(0, -0.01, 0.092, 0.13, at + 0.002, shadeColour(pale, 0.75), 0.2);
  patch(0.002, -0.012, 0.074, 0.11, at + 0.004, pale, 0.2);
  for (const side of [-1, 1]) patch(side * 0.032 - 0.004, -0.032 - side * 0.006, 0.017, 0.013, at + 0.006, PALETTE.monsterDark);
  patch(0.014, 0.056, 0.022, 0.007, at + 0.006, shadeColour(pale, 0.5));
  patch(0.2, 0.14, 0.03, 0.045, at + 0.002, pale, 0.7); // and a hand, a little way off
  for (let finger = 0; finger < 4; finger++) sculptor.strut([0.19 + finger * 0.014, at + 0.003, 0.11 - finger * 0.004], [0.15 + finger * 0.03, at + 0.003, 0.045 + finger * 0.008], 0.008, 0.004, pale, { sides: 3 });
  // Ordinary tenants: a starfish, limpets, an anemone
  for (let arm = 0; arm < 5; arm++) {
    const angle = (arm / 5) * TAU;
    sculptor.strut([0.36, 0.19, 0.2], [0.36 + Math.sin(angle) * 0.07, 0.16, 0.2 + Math.cos(angle) * 0.07], 0.022, 0.008, PALETTE.oakAutumn, { sides: 4 });
  }
  for (let limpet = 0; limpet < 7; limpet++) {
    const angle = rng.range(0, TAU);
    sculptor.lathe([[0.024, 0], [0, 0.026]], 6, PALETTE.bone, { at: [Math.cos(angle) * 0.42, 0.17, Math.sin(angle) * 0.38] });
  }
  sculptor.lathe([[0.03, 0], [0.034, 0.03], [0.045, 0.045]], 8, PALETTE.crossRed, { at: [-0.24, 0.07, 0.17] });
  return { groundShade: 0.7, groundShadeHeight: 0.15 };
};

/** Slate, two centuries old, with the winged death's head the Puritans favoured. Someone has kept it clear of weeds. */
const gravestone: PropSculpt = (sculptor) => {
  const slate = mixColours(PALETTE.roofSlate, PALETTE.stone, 0.35);
  const cut = shadeColour(slate, 1.75);
  sculptor.box([0.86, 0.1, 0.4], PALETTE.stoneMossy, { at: [0, -0.02, -0.12], wobble: 0.02 });
  sculptor.within({ at: [0, 0.04, -0.12], turn: [-0.07, 0, 0.045] }, () => {
    const arch = Array.from({ length: 7 }, (_, index): readonly [number, number] => {
      const angle = Math.PI * (index / 6);
      return [Math.cos(angle) * 0.24, 0.8 + Math.sin(angle) * 0.22];
    });
    sculptor.extrude([[-0.37, 0], [0.37, 0], [0.37, 0.72], [0.31, 0.79], ...arch, [-0.31, 0.79], [-0.37, 0.72]], 0.13, slate);
    const face = 0.068;
    // Skull and wings
    sculptor.lump([0.075, 0.085, 0.022], cut, { at: [0, 0.83, face], wobble: 0.002, mottle: 0.04 });
    sculptor.box([0.07, 0.045, 0.02], cut, { at: [0, 0.735, face], mottle: 0 });
    for (const side of [-1, 1]) {
      sculptor.box([0.028, 0.03, 0.01], PALETTE.monsterDark, { at: [side * 0.03, 0.82, face + 0.018] });
      for (let feather = 0; feather < 4; feather++) {
        sculptor.strut([side * 0.07, 0.81 - feather * 0.018, face], [side * (0.27 - feather * 0.032), 0.845 - feather * 0.055, face], 0.02, 0.008, shadeColour(cut, 1 - feather * 0.08), { sides: 4 });
      }
    }
    for (let tooth = 0; tooth < 3; tooth++) sculptor.box([0.007, 0.03, 0.006], PALETTE.monsterDark, { at: [-0.018 + tooth * 0.018, 0.74, face + 0.01] });
    // Lettering, and lower down a sign no Puritan cut
    for (const [y, width] of [[0.63, 0.44], [0.57, 0.5], [0.51, 0.36]] as const) sculptor.box([width, 0.022, 0.006], shadeColour(slate, 0.5), { at: [0, y, face - 0.002] });
    sculptor.within({ at: [0, 0.16, face - 0.001] }, () => sculptSign(sculptor, ELDER_SIGN, { height: 0.27, strokeWidth: 0.022, relief: 0.01, colour: cut }));
    for (const side of [-1, 1]) sculptor.box([0.022, 0.62, 0.008], shadeColour(slate, 1.3), { at: [side * 0.325, 0.06, face - 0.002] });
    sculptor.sheet([[0.37, 0.0, 0.07], [0.37, 0.34, 0.071], [0.3, 0.2, 0.072], [0.24, 0.0, 0.072]], PALETTE.moss);
  });
  // The plot: kerb stones, short grass, a jar of flowers, a row of white shells
  sculptor.box([0.66, 0.03, 0.56], PALETTE.moss, { at: [0, 0, 0.18], wobble: 0.008 });
  for (let shell = 0; shell < 6; shell++) sculptor.lathe([[0.032, 0], [0.004, 0.034]], 6, PALETTE.salt, { at: [-0.27 + shell * 0.108, 0.03, 0.4] });
  sculptor.tube(0.045, 0.04, 0.09, 7, mixColours(PALETTE.foam, PALETTE.seaShallow, 0.4), { at: [0.2, 0.03, 0.1], ...GLOSS });
  for (let stem = 0; stem < 5; stem++) {
    const angle = stem * 1.26;
    const top: Vec3 = [0.2 + Math.sin(angle) * 0.06, 0.24 + (stem % 2) * 0.04, 0.1 + Math.cos(angle) * 0.06];
    sculptor.strut([0.2, 0.1, 0.1], top, 0.006, 0.006, PALETTE.oak, { sides: 3 });
    sculptor.lump([0.03, 0.024, 0.03], stem % 2 ? PALETTE.flowerPale : PALETTE.flowerDull, { at: top });
  }
  return { groundShade: 0.65, groundShadeHeight: 0.35 };
};

/** No roof, no bucket: an iron grate chained across it, and not to keep children out. */
const wellHead: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const courses = 3;
  const stones = 11;
  const iron = mixColours(PALETTE.metalDark, PALETTE.metalRust, 0.4);
  for (let course = 0; course < courses; course++) {
    for (let stone = 0; stone < stones; stone++) {
      const angle = ((stone + course * 0.5) / stones) * TAU;
      sculptor.box([0.25, 0.155, 0.15], rng.pick([PALETTE.stone, PALETTE.stoneDark, PALETTE.stoneMossy, shadeColour(PALETTE.stone, 0.9)]), {
        at: [Math.sin(angle) * 0.38, course * 0.15, Math.cos(angle) * 0.38], turn: [0, angle, 0], taper: [0.93, 0.95], wobble: 0.012,
      });
    }
  }
  const rim = courses * 0.15;
  sculptor.tube(0.33, 0.33, 0.02, 14, PALETTE.monsterDark, { at: [0, rim - 0.12, 0] });
  // Far down, water, and the sky in it
  sculptor.tube(0.15, 0.15, 0.012, 10, PALETTE.seaDeep, { at: [0.02, rim - 0.108, -0.02], ...GLOSS });
  sculptor.tube(0.07, 0.07, 0.012, 8, PALETTE.seaShallow, { at: [0.05, rim - 0.105, -0.05], ...GLOSS });
  for (let bar = 0; bar < 5; bar++) {
    const offset = -0.24 + bar * 0.12;
    const reach = Math.sqrt(0.41 ** 2 - offset ** 2);
    sculptor.strut([offset, rim + 0.03, -reach], [offset, rim + 0.03, reach], 0.017, 0.017, iron, { sides: 4, ...GLOSS });
    if (bar % 2 === 0) sculptor.strut([-reach, rim + 0.05, offset], [reach, rim + 0.05, offset], 0.017, 0.017, iron, { sides: 4, ...GLOSS });
  }
  const hoop = 14;
  for (let index = 0; index < hoop; index++) {
    const at = (step: number): Vec3 => [Math.sin((step / hoop) * TAU) * 0.41, rim + 0.035, Math.cos((step / hoop) * TAU) * 0.41];
    sculptor.strut(at(index), at(index + 1), 0.024, 0.024, iron, { sides: 4, isOpenEnded: true, ...GLOSS });
  }
  // Chain to a ring in the kerb, and a new brass padlock
  const chain: Vec3[] = [[-0.12, rim + 0.07, 0.24], [0, rim + 0.07, 0.36], [0.08, rim + 0.04, 0.46], [0.13, rim - 0.1, 0.48], [0.16, rim - 0.22, 0.475]];
  for (let link = 0; link + 1 < chain.length; link++) {
    for (let half = 0; half < 2; half++) {
      const [from, to] = [chain[link]!, chain[link + 1]!];
      const blend = (amount: number): Vec3 => [from[0] + (to[0] - from[0]) * amount, from[1] + (to[1] - from[1]) * amount, from[2] + (to[2] - from[2]) * amount];
      sculptor.strut(blend(half * 0.5), blend(half * 0.5 + 0.46), half ? 0.02 : 0.013, half ? 0.02 : 0.013, PALETTE.metalPale, { sides: 4, ...GLOSS });
    }
  }
  sculptor.box([0.085, 0.085, 0.04], PALETTE.brass, { at: [0.02, rim - 0.015, 0.475], turn: [-0.1, 0, 0.1], ...GLOSS });
  sculptor.limb([[-0.005, rim + 0.06, 0.475], [0.0, rim + 0.11, 0.47], [0.035, rim + 0.11, 0.47], [0.045, rim + 0.06, 0.475]], 0.01, 0.01, PALETTE.metalPale, GLOSS);
  return { groundShade: 0.6, groundShadeHeight: 0.35 };
};

/** Balanced, not piled. Whoever built it meant it to be found, and meant the bottle to be found first. */
const cairn: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const levels: readonly (readonly [count: number, radius: number, size: number, y: number])[] = [[7, 0.33, 0.16, 0.05], [5, 0.22, 0.15, 0.2], [4, 0.14, 0.13, 0.35], [2, 0.07, 0.13, 0.49]];
  sculptor.lump([0.3, 0.16, 0.28], PALETTE.stoneDark, { at: [0, 0.14, 0] });
  sculptor.lump([0.2, 0.16, 0.18], PALETTE.stoneDark, { at: [0, 0.34, 0] });
  for (const [count, radius, size, y] of levels) {
    for (let stone = 0; stone < count; stone++) {
      const angle = (stone / count) * TAU + y * 5;
      sculptor.lump([size * rng.range(0.95, 1.15), size * 0.62, size * rng.range(0.8, 1)], rng.pick([PALETTE.stone, PALETTE.stoneDark, PALETTE.stoneMossy, shadeColour(PALETTE.stone, 1.15)]), {
        at: [Math.sin(angle) * radius, y, Math.cos(angle) * radius], turn: [0, angle, rng.range(-0.1, 0.1)], topColour: y < 0.3 && stone % 3 === 0 ? PALETTE.lichen : shadeColour(PALETTE.stone, 1.12),
      });
    }
  }
  // Three balanced at the top, the last one white and marked
  sculptor.lump([0.17, 0.065, 0.14], PALETTE.stone, { at: [0.01, 0.6, 0], turn: [0, 0.4, 0.05] });
  sculptor.lump([0.115, 0.055, 0.1], PALETTE.stoneDark, { at: [-0.01, 0.71, 0], turn: [0, 1.2, -0.06] });
  sculptor.box([0.15, 0.2, 0.09], PALETTE.salt, { at: [0, 0.755, 0], taper: [0.65, 0.7], wobble: 0.01, mottle: 0.05 });
  sculptor.within({ at: [0, 0.785, 0.045], turn: [-0.07, 0, 0] }, () => sculptSign(sculptor, ELDER_SIGN, { height: 0.13, strokeWidth: 0.014, relief: 0.008, colour: PALETTE.crossRed }));
  // A bottle wedged low in front, with a paper in it; a rag on a stick to be seen from the path
  sculptor.within({ at: [0.1, 0.13, 0.36], turn: [1.15, -0.5, 0] }, () => {
    sculptor.lathe([[0.042, 0], [0.045, 0.13], [0.017, 0.18], [0.017, 0.23]], 8, mixColours(PALETTE.pine, PALETTE.foam, 0.35), GLOSS);
    sculptor.tube(0.015, 0.018, 0.03, 6, PALETTE.woodPale, { at: [0, 0.23, 0] });
  });
  sculptor.strut([-0.26, 0.02, -0.12], [-0.36, 0.86, -0.17], 0.018, 0.012, PALETTE.deadWood);
  sculptor.sheet([[-0.35, 0.85, -0.17], [-0.34, 0.7, -0.165], [-0.2, 0.68, -0.12], [-0.12, 0.74, -0.1], [-0.19, 0.8, -0.13]], PALETTE.crossRed);
  return { groundShade: 0.6, groundShadeHeight: 0.35 };
};

export const ELDER_CURIOS = {
  idol: { sculpt: idol },
  altar_niche: { sculpt: altarNiche },
  tide_pool: { sculpt: tidePool },
  gravestone: { sculpt: gravestone },
  well_head: { sculpt: wellHead },
  cairn: { sculpt: cairn },
} satisfies Record<string, CurioRecipe>;
