/** The machines and stones the story turns on. Each faces +Z and reads at a glance from above. */
import type { DeviceSpot } from '../../world/types';
import { PALETTE } from '../palette';
import { sculptDesk, sculptInnsmouthTiara } from './containers';
import { mixColours, shadeColour, type Vec3 } from './geometry';
import type { PropSculpt } from './props/propSculpt';
import { sculptBookRow, sculptLegs } from './props/furniture';
import { sculptCandle } from './props/uncanny';
import { ELDER_SIGN, RUNE_GLYPHS, sculptSign } from './signs';

const TAU = Math.PI * 2;
/** Lays a drawn sign flat on the ground or a slab: its top points north, its relief upwards. */
export const FLAT_ON_GROUND: Vec3 = [-Math.PI / 2, 0, 0];

const generator: PropSculpt = (sculptor) => {
  const green = mixColours(PALETTE.pine, PALETTE.metalPale, 0.3);
  for (const x of [-0.34, 0.34]) sculptor.box([0.08, 0.09, 0.66], PALETTE.metalDark, { at: [x, 0, 0], surface: 'gloss' });
  sculptor.box([0.4, 0.38, 0.44], green, { at: [-0.18, 0.09, 0], surface: 'gloss' }); // engine block
  for (let fin = 0; fin < 5; fin++) sculptor.box([0.42, 0.018, 0.47], PALETTE.metalDark, { at: [-0.18, 0.17 + fin * 0.05, 0], surface: 'gloss' });
  sculptor.strut([0.02, 0.29, 0], [0.4, 0.29, 0], 0.19, 0.17, PALETTE.metalPale, { sides: 9, surface: 'gloss' }); // dynamo
  sculptor.strut([0.4, 0.29, 0], [0.44, 0.29, 0], 0.1, 0.08, PALETTE.metalDark, { sides: 7 });
  // Fuel tank on top, red so it says "fill me"
  sculptor.strut([-0.36, 0.64, 0], [0.3, 0.64, 0], 0.155, 0.155, PALETTE.lighthouseRed, { sides: 9, surface: 'gloss' });
  for (const x of [-0.24, 0.18]) sculptor.box([0.05, 0.12, 0.26], PALETTE.metalDark, { at: [x, 0.43, 0] });
  sculptor.tube(0.05, 0.05, 0.05, 7, PALETTE.brass, { at: [-0.03, 0.78, 0], surface: 'gloss' });
  // Exhaust
  sculptor.limb([[-0.38, 0.38, -0.12], [-0.47, 0.42, -0.12], [-0.47, 0.98, -0.12]], 0.035, 0.035, PALETTE.metalRust, { sides: 6 });
  sculptor.strut([-0.47, 0.58, -0.12], [-0.47, 0.82, -0.12], 0.065, 0.065, PALETTE.metalRust, { sides: 7 });
  // Switch box with a knife switch and gauge
  sculptor.box([0.24, 0.24, 0.07], PALETTE.metalDark, { at: [0.2, 0.33, 0.24], surface: 'gloss' });
  sculptor.tube(0.05, 0.05, 0.02, 8, PALETTE.paper, { at: [0.15, 0.5, 0.275], turn: [Math.PI / 2, 0, 0] });
  sculptor.strut([0.26, 0.42, 0.28], [0.26, 0.52, 0.36], 0.014, 0.014, PALETTE.lighthouseRed);
  // Cables snaking off
  sculptor.limb([[0.3, 0.33, 0.25], [0.38, 0.06, 0.34], [0.2, 0.025, 0.46], [0.46, 0.025, 0.5]], 0.022, 0.022, PALETTE.tyre, { sides: 5 });
  sculptor.limb([[0.42, 0.24, 0], [0.5, 0.04, 0.08], [0.48, 0.025, 0.3], [0.5, 0.025, 0.5]], 0.018, 0.018, PALETTE.tyre, { sides: 5 });
};

const radioTransmitter: PropSculpt = (sculptor) => {
  const steel = mixColours(PALETTE.metalPale, PALETTE.pine, 0.35);
  sculptLegs(sculptor, 0.44, 0.2, 0.44, 0.05, PALETTE.metalDark);
  sculptor.box([1.0, 0.05, 0.52], PALETTE.metalDark, { at: [0, 0.44, 0] });
  // Sloped console and upright rack behind
  sculptor.box([0.96, 0.2, 0.3], steel, { at: [0, 0.49, 0.02], taper: [1, 0.4], surface: 'gloss' });
  sculptor.box([0.96, 0.7, 0.18], steel, { at: [0, 0.49, -0.17], surface: 'gloss' });
  sculptor.box([0.98, 0.04, 0.22], PALETTE.metalDark, { at: [0, 1.19, -0.17] });
  for (const x of [-0.32, 0.0]) {
    sculptor.tube(0.1, 0.1, 0.025, 10, PALETTE.metalDark, { at: [x, 0.98, -0.085], turn: [Math.PI / 2, 0, 0] });
    sculptor.tube(0.085, 0.085, 0.03, 10, PALETTE.paper, { at: [x, 0.98, -0.083], turn: [Math.PI / 2, 0, 0] });
    sculptor.box([0.01, 0.07, 0.006], PALETTE.crossRed, { at: [x, 0.98, -0.05], turn: [0, 0, x * 2 + 0.3] });
  }
  sculptor.box([0.24, 0.3, 0.012], PALETTE.monsterDark, { at: [0.31, 0.84, -0.077] }); // speaker cloth
  for (let slat = 0; slat < 4; slat++) sculptor.box([0.22, 0.02, 0.02], steel, { at: [0.31, 0.875 + slat * 0.07, -0.072] });
  for (let knob = 0; knob < 6; knob++) sculptor.tube(0.03, 0.025, 0.03, 6, knob % 3 === 0 ? PALETTE.lighthouseRed : PALETTE.soot, { at: [-0.38 + knob * 0.15, 0.585, 0.12], turn: [0.75, 0, 0], surface: 'gloss' });
  for (let lamp = 0; lamp < 3; lamp++) sculptor.lump([0.017, 0.017, 0.017], PALETTE.lamplight, { at: [-0.4 + lamp * 0.07, 0.78, -0.07], surface: 'glow' });
  // Desk microphone and headphones
  sculptor.tube(0.055, 0.045, 0.02, 7, PALETTE.metalDark, { at: [0.3, 0.49, 0.2] });
  sculptor.strut([0.3, 0.5, 0.2], [0.3, 0.66, 0.2], 0.012, 0.012, PALETTE.metalPale);
  sculptor.lump([0.035, 0.05, 0.035], PALETTE.metalPale, { at: [0.3, 0.7, 0.2], surface: 'gloss' });
  sculptor.limb([[0.2, 1.23, -0.17], [0.2, 1.75, -0.2]], 0.012, 0.006, PALETTE.metalPale);
};

/** A brass-bound Fresnel lens on its turntable: rings of prisms around an empty heart. */
const lighthouseLamp: PropSculpt = (sculptor) => {
  sculptor.lathe([[0.4, 0], [0.4, 0.08], [0.24, 0.14], [0.2, 0.42], [0.36, 0.5], [0.36, 0.56]], 10, PALETTE.metalDark, { surface: 'gloss' });
  sculptor.tube(0.39, 0.39, 0.04, 10, PALETTE.brass, { at: [0, 0.54, 0], surface: 'gloss' });
  const glass = mixColours(PALETTE.foam, PALETTE.seaShallow, 0.3);
  const tiers: readonly (readonly [number, number])[] = [[0.27, 0.3], [0.32, 0.34], [0.35, 0.37], [0.37, 0.37], [0.37, 0.35], [0.34, 0.32], [0.3, 0.24]];
  tiers.forEach(([low, high], tier) => sculptor.tube(low, high * 0.94, 0.1, 10, shadeColour(glass, 0.85 + (tier % 2) * 0.2), { at: [0, 0.6 + tier * 0.115, 0], surface: 'gloss', mottle: 0.12 }));
  for (const front of [0, 1, 2, 3]) { // bull's-eyes
    const angle = (front / 4) * TAU;
    for (const [radius, reach] of [[0.15, 0.36], [0.09, 0.39]] as const) {
      sculptor.strut([Math.sin(angle) * (reach - 0.04), 1.0, Math.cos(angle) * (reach - 0.04)], [Math.sin(angle) * reach, 1.0, Math.cos(angle) * reach], radius, radius * 0.85, shadeColour(glass, radius > 0.1 ? 0.95 : 1.15), { sides: 9, surface: 'gloss' });
    }
  }
  for (let rib = 0; rib < 5; rib++) {
    const angle = ((rib + 0.5) / 5) * TAU;
    sculptor.limb([[Math.cos(angle) * 0.36, 0.56, Math.sin(angle) * 0.36], [Math.cos(angle) * 0.4, 1.0, Math.sin(angle) * 0.4], [Math.cos(angle) * 0.24, 1.42, Math.sin(angle) * 0.24]], 0.02, 0.02, PALETTE.brass, { surface: 'gloss' });
  }
  sculptor.lathe([[0.26, 0], [0.22, 0.08], [0.06, 0.14], [0, 0.24]], 10, PALETTE.brass, { at: [0, 1.4, 0], surface: 'gloss' });
  sculptor.strut([0.38, 0.3, 0], [0.48, 0.3, 0], 0.02, 0.02, PALETTE.metalPale);
  sculptor.strut([0.48, 0.3, 0], [0.48, 0.44, 0.06], 0.02, 0.02, PALETTE.woodDark);
};

function createRuneStoneSculpt(glyph: number): PropSculpt {
  return (sculptor) => {
    const { rng } = sculptor;
    const height = 1.35 + (glyph % 3) * 0.14;
    const strokes = RUNE_GLYPHS[glyph % RUNE_GLYPHS.length]!;
    sculptor.lathe([[0.44, -0.12], [0.42, height * 0.35], [0.37, height * 0.8], [0.22, height]], 8, PALETTE.stone, { stretch: [1, 0.6], wobble: 0.03, mottle: 0.11, topColour: PALETTE.stoneMossy });
    sculptor.box([0.56, 0.72, 0.1], shadeColour(PALETTE.stoneDark, 0.85), { at: [0, height * 0.31, 0.2], taper: [0.86, 0.8], wobble: 0.012 }); // dressed face
    sculptor.within({ at: [0, height * 0.31 + 0.1, 0.262], turn: [-0.03, 0, 0] }, () => {
      sculptSign(sculptor, strokes, { height: 0.5, strokeWidth: 0.055, relief: 0.03, colour: PALETTE.eldritch, surface: 'eldritch' });
    });
    for (let chock = 0; chock < 5; chock++) {
      const angle = (chock / 5) * TAU + 0.5;
      sculptor.lump([0.14, 0.09, 0.12], PALETTE.stoneDark, { at: [Math.cos(angle) * 0.47, 0.03, Math.sin(angle) * 0.33], topColour: PALETTE.stoneMossy, turn: [0, rng.range(0, 3), 0] });
    }
    return { groundShade: 0.6, groundShadeHeight: 0.6 };
  };
}

/** The altar: older than the island's name, with a runnel to the sea and a place for a broken tablet. */
const ritualAltar: PropSculpt = (sculptor) => {
  const soapstone = mixColours(PALETTE.stoneDark, PALETTE.deepOneScale, 0.4);
  for (const x of [-0.46, 0.46]) sculptor.box([0.34, 0.5, 0.6], PALETTE.stoneDark, { at: [x, 0, 0], wobble: 0.03, taper: [0.85, 0.9] });
  sculptor.box([1.6, 0.2, 0.92], soapstone, { at: [0, 0.48, 0], wobble: 0.02, taper: [0.97, 0.95], mottle: 0.06 });
  const top = 0.685;
  // Carved channel: a dark ring round the recess, running off the front edge
  const channel: readonly Vec3[] = [[-0.56, top, -0.3], [0.56, top, -0.3], [0.6, top, 0.28], [0.08, top, 0.3], [-0.6, top, 0.28]];
  channel.forEach((point, index) => sculptor.strut(point, channel[(index + 1) % channel.length]!, 0.025, 0.025, PALETTE.monsterDark));
  sculptor.strut([0.08, top, 0.3], [0.1, top - 0.01, 0.46], 0.03, 0.03, PALETTE.monsterDark);
  sculptor.strut([0.1, top, 0.45], [0.1, 0.1, 0.475], 0.025, 0.012, PALETTE.monsterDark);
  // The recess: one square bed scored into four unequal pieces
  sculptor.box([0.48, 0.02, 0.44], shadeColour(soapstone, 0.45), { at: [0, top - 0.008, -0.02] });
  for (const [from, to] of [[[-0.24, -0.06], [0.05, 0.0]], [[0.05, 0.0], [0.24, 0.07]], [[0.05, 0.0], [-0.03, -0.24]], [[0.05, 0.0], [0.08, 0.2]]] as const) {
    sculptor.strut([from[0], top + 0.012, from[1]], [to[0], top + 0.012, to[1]], 0.01, 0.01, PALETTE.eldritch, { surface: 'eldritch', sides: 3 });
  }
  for (const [x, z, height] of [[-0.68, -0.32, 0.2], [-0.62, 0.0, 0.1], [0.7, -0.3, 0.13], [0.66, 0.02, 0.22]] as const) sculptCandle(sculptor, [x, top - 0.01, z], height);
  for (let barnacle = 0; barnacle < 12; barnacle++) {
    const size = sculptor.rng.range(0.025, 0.05);
    sculptor.lathe([[size, 0], [size * 0.5, size]], 5, PALETTE.bone, { at: [sculptor.rng.range(-0.6, 0.6), sculptor.rng.range(0.05, 0.35), 0.3], turn: [1.4, 0, 0] });
  }
  return { groundShade: 0.55, groundShadeHeight: 0.6 };
};

const uncleDesk: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  sculptDesk(sculptor, 1.24, PALETTE.woodDark);
  const top = 0.512;
  for (let page = 0; page < 9; page++) {
    sculptor.box([0.17, 0.006, 0.23], shadeColour(PALETTE.paper, rng.range(0.9, 1.1)), { at: [rng.range(-0.42, 0.25), top + page * 0.004, rng.range(-0.05, 0.18)], turn: [0, rng.range(-0.7, 0.7), 0] });
  }
  sculptBookRow(sculptor, [-0.56, top, -0.18], 0.55, 0.22);
  // The open book he was reading last
  for (const side of [-1, 1]) sculptor.box([0.17, 0.025, 0.25], PALETTE.paper, { at: [0.02 + side * 0.085, top + 0.04, 0.08], turn: [0, 0, side * 0.12] });
  sculptor.box([0.37, 0.018, 0.28], PALETTE.crossRed, { at: [0.02, top + 0.028, 0.08] });
  sculptor.within({ at: [-0.3, top + 0.045, 0.16], turn: FLAT_ON_GROUND }, () => sculptSign(sculptor, ELDER_SIGN, { height: 0.15, strokeWidth: 0.014, relief: 0.008, colour: PALETTE.woodDark }));
  // Oil lamp, burning
  sculptor.lathe([[0.075, 0], [0.05, 0.03], [0.07, 0.1], [0.035, 0.14]], 8, PALETTE.brass, { at: [0.42, top, -0.08], surface: 'gloss' });
  sculptor.lathe([[0.035, 0], [0.055, 0.06], [0.03, 0.17]], 7, PALETTE.lamplight, { at: [0.42, top + 0.14, -0.08], surface: 'glow' });
  // Green inkwell and the chair pushed back
  sculptor.box([0.06, 0.05, 0.06], PALETTE.pine, { at: [0.28, top, 0.18], surface: 'gloss' });
  sculptor.strut([0.28, top + 0.05, 0.18], [0.35, top + 0.22, 0.14], 0.01, 0.004, PALETTE.foam, { sides: 3 });
};

const ferryRamp: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  sculptor.within({ at: [0, 0.03, 0], turn: [-0.07, 0, 0] }, () => {
    for (let plate = 0; plate < 3; plate++) {
      sculptor.box([0.52, 0.06, 1.1], mixColours(PALETTE.metalPale, PALETTE.metalRust, rng.range(0.2, 0.5)), { at: [-0.54 + plate * 0.54, 0, 0], surface: 'gloss' });
    }
    for (let tread = 0; tread < 6; tread++) sculptor.box([1.5, 0.022, 0.035], PALETTE.metalDark, { at: [0, 0.06, -0.44 + tread * 0.175], surface: 'gloss' });
    for (const x of [-0.8, 0.8]) sculptor.box([0.05, 0.13, 1.1], PALETTE.oakAutumn, { at: [x, 0, 0], surface: 'gloss' });
  });
  for (const x of [-0.78, 0.78]) {
    sculptor.lathe([[0.15, 0], [0.12, 0.06], [0.1, 0.36], [0.16, 0.42], [0.15, 0.5], [0.05, 0.54]], 8, PALETTE.metalDark, { at: [x * 1.24, 0, 0.3], surface: 'gloss' });
    sculptor.tube(0.108, 0.106, 0.09, 8, PALETTE.oakAutumn, { at: [x * 1.24, 0.22, 0.3] });
  }
  for (let coil = 0; coil < 3; coil++) sculptor.tube(0.2 - coil * 0.02, 0.19 - coil * 0.02, 0.045, 9, shadeColour(PALETTE.rope, 0.9 + coil * 0.1), { at: [-0.97, coil * 0.042, -0.22] });
  // Winch post with its handle
  sculptor.box([0.14, 0.62, 0.14], PALETTE.metalRust, { at: [0.97, 0, -0.25] });
  sculptor.strut([0.86, 0.5, -0.25], [1.08, 0.5, -0.25], 0.075, 0.075, PALETTE.metalDark, { sides: 8 });
  sculptor.limb([[0.86, 0.5, -0.25], [0.8, 0.5, -0.25], [0.8, 0.66, -0.17], [0.74, 0.66, -0.17]], 0.016, 0.016, PALETTE.lighthouseRed);
};

/** The uncle's grave: raw earth, shop-bought flowers, and a sign someone scratched into the back of the board. */
const grave: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  sculptor.lump([0.4, 0.2, 0.74], PALETTE.earthFresh, { at: [0, 0, 0.14], detail: 1, wobble: 0.035, mottle: 0.17 });
  for (let clod = 0; clod < 9; clod++) {
    const angle = rng.range(0, TAU);
    sculptor.lump([0.07, 0.05, 0.07], shadeColour(PALETTE.earthFresh, rng.range(0.85, 1.3)), { at: [Math.cos(angle) * 0.46, 0.02, 0.14 + Math.sin(angle) * 0.8] });
  }
  sculptor.within({ at: [0, 0, -0.62], turn: [-0.04, 0, 0.03] }, () => {
    const stone = shadeColour(PALETTE.stone, 1.15);
    sculptor.extrude([[-0.26, 0], [0.26, 0], [0.26, 0.58], [0.17, 0.74], [0, 0.8], [-0.17, 0.74], [-0.26, 0.58]], 0.13, stone);
    for (let line = 0; line < 2; line++) sculptor.box([0.3 - line * 0.1, 0.028, 0.012], shadeColour(stone, 0.5), { at: [0, 0.27 - line * 0.09, 0.066] });
    sculptor.within({ at: [0, 0.4, 0.068] }, () => sculptSign(sculptor, ELDER_SIGN, { height: 0.24, strokeWidth: 0.024, relief: 0.012, colour: shadeColour(stone, 0.45) }));
  });
  // Flowers laid at the headstone's foot
  for (let stem = 0; stem < 9; stem++) {
    const spread = (stem - 4) * 0.09;
    const head: Vec3 = [spread + rng.range(-0.02, 0.02), 0.24 + rng.range(0, 0.06), -0.2 + rng.range(-0.08, 0.05)];
    sculptor.strut([spread * 0.2, 0.17, 0.12], head, 0.009, 0.009, PALETTE.oak, { sides: 3 });
    sculptor.lump([0.042, 0.035, 0.042], rng.pick([PALETTE.flowerPale, PALETTE.salt, PALETTE.flowerDull]), { at: head });
  }
  sculptor.box([0.1, 0.05, 0.05], PALETTE.linen, { at: [0, 0.17, 0.02] });
  // The sexton's spade, left standing
  sculptor.strut([0.46, 0, -0.18], [0.53, 0.82, -0.24], 0.018, 0.018, PALETTE.woodPale);
  sculptor.box([0.16, 0.03, 0.03], PALETTE.woodPale, { at: [0.53, 0.82, -0.24] });
  sculptor.box([0.15, 0.2, 0.025], PALETTE.metalDark, { at: [0.45, -0.05, -0.17], turn: [0.05, 0, -0.08], surface: 'gloss' });
  return { groundShade: 0.7, groundShadeHeight: 0.25 };
};

/** Driftwood, whale bone and gold set up facing the sea. */
const shrine: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  for (let stone = 0; stone < 8; stone++) {
    const angle = (stone / 8) * TAU;
    sculptor.lump([0.15, 0.1, 0.13], rng.pick([PALETTE.stoneDark, PALETTE.stoneMossy]), { at: [Math.cos(angle) * 0.36, 0.04, Math.sin(angle) * 0.3] });
  }
  sculptor.lump([0.34, 0.2, 0.28], PALETTE.stoneDark, { at: [0, 0.08, 0], topColour: PALETTE.stoneMossy });
  for (const side of [-1, 1]) {
    // Paired ribs make an arch
    sculptor.limb([[side * 0.36, 0, -0.08], [side * 0.44, 0.45, -0.1], [side * 0.34, 0.88, -0.1], [side * 0.08, 1.12, -0.08]], 0.045, 0.02, PALETTE.bone, { sides: 5 });
    sculptor.limb([[side * 0.2, 0.1, -0.14], [side * 0.24, 0.5, -0.18], [side * 0.14, 0.98, -0.14]], 0.05, 0.025, PALETTE.deadWood, { sides: 4 });
  }
  sculptor.strut([-0.38, 0.68, -0.12], [0.38, 0.72, -0.12], 0.035, 0.03, PALETTE.deadWood);
  for (let wrap = 0; wrap < 2; wrap++) sculptor.tube(0.05, 0.05, 0.06, 5, PALETTE.rope, { at: [-0.2 + wrap * 0.42, 0.67, -0.12] });
  // Carved idol: squat, finned, patient
  sculptor.lathe([[0.12, 0], [0.13, 0.12], [0.08, 0.24], [0.1, 0.32], [0.04, 0.4]], 6, mixColours(PALETTE.deepOneScale, PALETTE.stoneDark, 0.4), { at: [0, 0.26, -0.02], stretch: [1, 0.8] });
  for (const side of [-1, 1]) sculptor.lump([0.03, 0.03, 0.03], PALETTE.eldritch, { at: [side * 0.055, 0.56, 0.055], surface: 'eldritch' });
  sculptInnsmouthTiara(sculptor, [0, 0.64, -0.03], 0.075);
  for (let strand = 0; strand < 5; strand++) {
    const x = -0.3 + strand * 0.15;
    const length = rng.range(0.16, 0.32);
    sculptor.strut([x, 0.69, -0.1], [x, 0.69 - length, -0.07], 0.006, 0.006, PALETTE.rope, { sides: 3 });
    sculptor.lump([0.03, 0.035, 0.02], strand % 2 === 0 ? PALETTE.innsmouthGold : PALETTE.bone, { at: [x, 0.67 - length, -0.07], surface: strand % 2 === 0 ? 'gloss' : 'matte' });
  }
  for (const [x, height] of [[-0.24, 0.12], [0.27, 0.08], [0.16, 0.16]] as const) sculptCandle(sculptor, [x, 0.14, 0.2], height);
  return { groundShade: 0.6, groundShadeHeight: 0.4 };
};

/** Everything but curios, which are drawn by their look: see curios/index.ts. */
export const DEVICE_SCULPTS: Record<Exclude<DeviceSpot['kind'], 'rune_stone' | 'curio'>, PropSculpt> & { rune_stone: (glyph: number) => PropSculpt } = {
  generator, grave, shrine,
  radio_transmitter: radioTransmitter,
  lighthouse_lamp: lighthouseLamp,
  ritual_altar: ritualAltar,
  uncle_desk: uncleDesk,
  ferry_ramp: ferryRamp,
  rune_stone: createRuneStoneSculpt,
};
