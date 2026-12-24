/** Leavings of the Third Oath, and of what answered it. */
import { PALETTE } from '../../palette';
import { mixColours, type Sculptor, type Vec3 } from '../geometry';
import { RUNE_GLYPHS, sculptSign } from '../signs';
import type { PropSculpt } from './propSculpt';

const TAU = Math.PI * 2;

/** One candle in a pool of its own wax. The flame is self-lit. */
export function sculptCandle(sculptor: Sculptor, at: Vec3, height: number): void {
  sculptor.tube(0.05, 0.035, 0.015, 6, PALETTE.salt, { at });
  sculptor.tube(0.026, 0.022, height, 5, PALETTE.salt, { at });
  sculptor.lathe([[0.004, 0], [0.018, 0.022], [0, 0.065]], 4, PALETTE.lamplight, { at: [at[0], at[1] + height + 0.004, at[2]], surface: 'glow' });
}

/** A sea-worn column carved with a sign and crusted by the tide it was dragged from. */
const ritualPillar: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isBroken = variant === 2;
  const height = isBroken ? 0.95 : [1.9, 1.65, 0, 2.1][variant]!;
  sculptor.box([0.62, 0.16, 0.62], PALETTE.stoneDark, { wobble: 0.025, topColour: PALETTE.stoneMossy });
  sculptor.within({ turn: [rng.range(-0.04, 0.04), 0, rng.range(-0.05, 0.05)] }, () => {
    const stone = mixColours(PALETTE.stoneDark, PALETTE.deepOneScale, 0.35);
    sculptor.lathe([[0.25, 0.1], [0.2, 0.3], [0.19, height * 0.65], [0.23, height]], 6, stone, { wobble: 0.018, mottle: 0.12 });
    if (!isBroken) {
      sculptor.box([0.5, 0.14, 0.5], stone, { at: [0, height - 0.02, 0], wobble: 0.02 });
      sculptor.lump([0.17, 0.12, 0.17], PALETTE.stoneDark, { at: [0, height + 0.18, 0] });
    }
    sculptor.within({ at: [0, 0.45, 0.185] }, () => {
      sculptSign(sculptor, RUNE_GLYPHS[variant + 1]!, { height: 0.34, strokeWidth: 0.035, relief: 0.03, colour: PALETTE.monsterDark });
    });
    for (let barnacle = 0; barnacle < 8; barnacle++) {
      const angle = rng.range(0, TAU);
      const size = rng.range(0.03, 0.055);
      sculptor.lathe([[size, 0], [size * 0.5, size]], 5, PALETTE.bone, { at: [Math.cos(angle) * 0.2, rng.range(0.15, 0.55), Math.sin(angle) * 0.2], turn: [Math.sin(angle) * 1.4, 0, -Math.cos(angle) * 1.4] });
    }
  });
  if (isBroken) sculptor.lathe([[0.2, 0], [0.19, 0.5]], 6, PALETTE.stoneDark, { at: [0.3, 0.16, 0.42], turn: [1.45, 0.5, 0], wobble: 0.02 });
  return { groundShade: 0.55, groundShadeHeight: 0.6 };
};

/** Driftwood and rope lashed into something that is not quite a person: too long, and looking out to sea. */
const effigy: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const wood = PALETTE.deadWood;
  const height = [1.35, 1.1, 1.6, 1.25][variant]!;
  const shoulder = height * 0.78;
  sculptor.within({ turn: [0.05, 0, rng.range(-0.08, 0.08)] }, () => {
    sculptor.limb([[-0.18, 0, 0.05], [-0.06, height * 0.4, 0], [0, shoulder, 0]], 0.045, 0.04, wood);
    sculptor.limb([[0.2, 0, -0.04], [0.07, height * 0.42, 0], [0, shoulder, 0]], 0.045, 0.04, wood);
    for (const side of [-1, 1]) {
      const elbow: Vec3 = [side * 0.32, shoulder * (variant === 2 ? 1.15 : 0.86), 0.06];
      const hand: Vec3 = [side * 0.38, shoulder * (variant === 2 ? 1.45 : 0.5), 0.16];
      sculptor.limb([[0, shoulder, 0], elbow, hand], 0.035, 0.022, wood);
      for (let finger = -1; finger <= 1; finger++) {
        sculptor.strut(hand, [hand[0] + side * 0.05 + finger * 0.05, hand[1] + (variant === 2 ? 0.15 : -0.15), hand[2] + finger * 0.04], 0.013, 0.004, PALETTE.woodPale, { sides: 3 });
      }
    }
    for (let rib = 0; rib < 3; rib++) {
      const y = shoulder - 0.1 - rib * 0.1;
      sculptor.limb([[-0.13 + rib * 0.02, y, -0.03], [0, y + 0.02, 0.09], [0.13 - rib * 0.02, y, -0.03]], 0.016, 0.016, PALETTE.bone, { sides: 3 });
    }
    for (let wrap = 0; wrap < 3; wrap++) sculptor.tube(0.07, 0.07, 0.03, 5, PALETTE.rope, { at: [0, shoulder - 0.06 + wrap * 0.045, 0] });
    // A long fish skull for a face
    sculptor.lathe([[0.03, 0], [0.09, 0.1], [0.08, 0.24], [0, 0.32]], 5, PALETTE.bone, { at: [0, shoulder + 0.22, -0.02], turn: [1.15, 0, 0], stretch: [0.75, 1] });
    for (const side of [-1, 1]) sculptor.lump([0.025, 0.03, 0.03], PALETTE.monsterDark, { at: [side * 0.06, shoulder + 0.27, 0.12] });
    const strips = variant === 1 ? 6 : 4;
    for (let strip = 0; strip < strips; strip++) {
      const x = -0.2 + (strip / (strips - 1)) * 0.4;
      const length = rng.range(0.2, 0.45);
      sculptor.sheet([[x - 0.03, shoulder - 0.05, 0.07], [x + 0.03, shoulder - 0.05, 0.07], [x + 0.01, shoulder - length, 0.12]], strip % 2 ? PALETTE.cultRobe : PALETTE.seaweed);
    }
  });
};

const candles: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const count = [3, 5, 7, 2][variant]!;
  for (let index = 0; index < count; index++) {
    const angle = index * 2.4 + variant;
    const reach = index === 0 ? 0 : 0.1 + index * 0.02;
    sculptCandle(sculptor, [Math.cos(angle) * reach, 0, Math.sin(angle) * reach], rng.range(0.07, 0.24));
  }
  return { groundShade: 0.85, groundShadeHeight: 0.1 };
};

/** Where the fog has touched the ground too long: reef-flesh, brittle fronds, pale bulbs that seem to listen. */
const strangeGrowth: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const flesh = mixColours(PALETTE.monsterFlesh, PALETTE.slime[2], 0.35);
  sculptor.lump([0.4, 0.12, 0.34], flesh, { at: [0, 0.02, 0], wobble: 0.05, surface: 'slime' });
  const stalks = [5, 4, 7, 3][variant]!;
  for (let stalk = 0; stalk < stalks; stalk++) {
    const angle = (stalk / stalks) * TAU + rng.range(-0.3, 0.3);
    const reach = rng.range(0.05, 0.24);
    const height = rng.range(0.25, 0.65) * (variant === 3 ? 1.5 : 1);
    const foot: Vec3 = [Math.cos(angle) * reach, 0.05, Math.sin(angle) * reach];
    const bend: Vec3 = [Math.cos(angle) * (reach + 0.05), height * 0.6, Math.sin(angle) * (reach + 0.05)];
    const tip: Vec3 = [Math.cos(angle + 0.6) * (reach + 0.2), height, Math.sin(angle + 0.6) * (reach + 0.2)];
    sculptor.limb([foot, bend, tip], 0.045, 0.018, flesh, { sides: 4 });
    if (stalk % 2 === 0) {
      sculptor.lump([0.07, 0.085, 0.07], PALETTE.monsterPale, { at: tip });
      sculptor.lump([0.03, 0.03, 0.03], PALETTE.eldritch, { at: [tip[0] + Math.cos(angle) * 0.055, tip[1] + 0.02, tip[2] + Math.sin(angle) * 0.055], surface: 'eldritch' });
    } else {
      for (let frond = 0; frond < 3; frond++) {
        const spread = angle + (frond - 1) * 0.7;
        sculptor.sheet([tip, [tip[0] + Math.cos(spread) * 0.12, tip[1] + 0.12, tip[2] + Math.sin(spread) * 0.12], [tip[0] + Math.cos(spread + 0.4) * 0.05, tip[1] + 0.05, tip[2] + Math.sin(spread + 0.4) * 0.05]], PALETTE.flowerDull);
      }
    }
  }
  return { groundShade: 0.7, groundShadeHeight: 0.2 };
};

const bones: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isRibcage = variant === 1;
  const hasSkull = variant !== 3;
  if (isRibcage) {
    // A stranded porpoise, probably.
    sculptor.limb([[-0.5, 0.05, 0], [0, 0.1, 0.02], [0.45, 0.04, 0]], 0.035, 0.02, PALETTE.bone, { sides: 4 });
    for (let rib = 0; rib < 6; rib++) {
      const x = -0.35 + rib * 0.12;
      for (const side of [-1, 1]) sculptor.limb([[x, 0.09, 0], [x + 0.02, 0.26, side * 0.13], [x + 0.05, 0.22, side * 0.24], [x + 0.06, 0.04, side * 0.27]], 0.016, 0.008, PALETTE.bone, { sides: 3 });
    }
  } else {
    for (let bone = 0; bone < 5 + variant; bone++) {
      const angle = rng.range(0, TAU);
      const centre: Vec3 = [rng.range(-0.28, 0.28), 0.03, rng.range(-0.28, 0.28)];
      const half = rng.range(0.1, 0.17);
      const from: Vec3 = [centre[0] - Math.cos(angle) * half, 0.03, centre[2] - Math.sin(angle) * half];
      const to: Vec3 = [centre[0] + Math.cos(angle) * half, rng.range(0.03, 0.08), centre[2] + Math.sin(angle) * half];
      sculptor.strut(from, to, 0.018, 0.018, PALETTE.bone);
      for (const end of [from, to]) sculptor.lump([0.03, 0.025, 0.03], PALETTE.bone, { at: end });
    }
  }
  if (hasSkull) {
    const at: Vec3 = isRibcage ? [-0.62, 0.08, 0] : [0.08, 0.1, 0.12];
    sculptor.lump(isRibcage ? [0.2, 0.09, 0.1] : [0.1, 0.1, 0.12], PALETTE.bone, { at, wobble: 0.01 });
    if (!isRibcage) {
      sculptor.box([0.1, 0.05, 0.06], PALETTE.bone, { at: [at[0], 0.02, at[2] + 0.09] });
      for (const side of [-1, 1]) sculptor.lump([0.026, 0.028, 0.02], PALETTE.monsterDark, { at: [at[0] + side * 0.04, at[1] + 0.005, at[2] + 0.1] });
    }
  }
  return { groundShade: 0.75, groundShadeHeight: 0.15 };
};

export const UNCANNY_SCULPTS = {
  effigy, candles, bones,
  ritual_pillar: ritualPillar,
  strange_growth: strangeGrowth,
} satisfies Record<string, PropSculpt>;
