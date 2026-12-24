/**
 * Arms, legs, hands and shoes. Every segment is rounded off a little beyond its
 * joint, so that a bent knee or elbow shows a rounded cap and never a gap.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { limbGirth } from './anatomy';
import { loft, round, type Section } from './form';
import type { HumanLook } from './looks';

const LIMB_SIDES = 8;

/** Scales the thickness of a limb's slices, then adds a layer of cloth. */
function thicken(form: readonly Section[], factor: number, cloth = 0): Section[] {
  return form.map((section) => ({ ...section, side: section.side * factor + cloth, front: section.front * factor + cloth, back: section.back * factor + cloth }));
}

export interface SleeveStyle {
  colour: number;
  /** Thickness of the cloth. */
  thickness: number;
  /** A line of shirt showing past the sleeve. */
  shirtCuff?: number;
  /** A darker turned-back cuff. */
  hasCuff?: boolean;
}

/** The top of the sleeve leans in towards the neck, to carry on the slope of the shoulder. */
export function sculptUpperArm(sculptor: Sculptor, look: HumanLook, sleeve: SleeveStyle, sign: number): void {
  const inward = -sign;
  loft(sculptor, thicken([
    round(0.03, 0.014, { x: inward * 0.02, shade: 1.18 }), round(0.018, 0.033, { x: inward * 0.012, shade: 1.18 }), round(-0.014, 0.043, { shade: 1.1 }), round(-0.075, 0.042),
    round(-0.15, 0.037, { shade: 0.95 }), round(-0.215, 0.035, { shade: 0.85 }), round(-0.24, 0.024, { shade: 0.8 }),
  ], limbGirth(look), sleeve.thickness), LIMB_SIDES, sleeve.colour, { isCapped: true });
}

export function sculptForearm(sculptor: Sculptor, look: HumanLook, sleeve: SleeveStyle): void {
  const girth = limbGirth(look);
  loft(sculptor, thicken([
    round(0.026, 0.022, { shade: 0.82 }), round(0, 0.035, { shade: 0.86 }), round(-0.05, 0.036), round(-0.178, 0.029, { shade: 0.94 }),
  ], girth, sleeve.thickness), LIMB_SIDES, sleeve.colour, { isCapped: true });
  if (sleeve.hasCuff) {
    loft(sculptor, thicken([round(-0.145, 0.031), round(-0.18, 0.031)], girth, sleeve.thickness + 0.003), LIMB_SIDES, shadeColour(sleeve.colour, 0.86), { isCapped: true });
  }
  if (sleeve.shirtCuff !== undefined) loft(sculptor, [round(-0.17, 0.029), round(-0.188, 0.028)], LIMB_SIDES, sleeve.shirtCuff, { isCapped: true });
}

/**
 * A mitten of four fingers and a separate thumb, hanging from the wrist with the palm
 * towards the body. A gripping hand has its fingers closed round whatever `heldItems` puts there.
 */
export function sculptHand(sculptor: Sculptor, look: HumanLook, sign: number, isGripping: boolean): void {
  const size = look.isWoman ? 0.88 : 1;
  const skin = look.skin;
  const knuckles = mixColours(skin, PALETTE.crossRed, 0.12);
  const palmward = -sign;
  sculptor.within({ scale: size }, () => {
    const slice = (y: number, thickness: number, width: number, x: number, shade = 1): Section => ({ y, side: thickness, front: width, back: width, x: palmward * x, shade });
    const palm = [slice(0.02, 0.02, 0.021, 0, 0.8), slice(-0.012, 0.017, 0.021, 0, 0.92), slice(-0.036, 0.018, 0.031, 0, 1.03), slice(-0.06, 0.016, 0.032, 0.002)];
    const relaxed = [slice(-0.085, 0.013, 0.028, 0.008, 0.95), slice(-0.105, 0.009, 0.02, 0.017, 0.9)];
    const closed = [slice(-0.072, 0.014, 0.029, 0.007, 0.92)];
    loft(sculptor, [...palm, ...(isGripping ? closed : relaxed)], LIMB_SIDES, skin, { isCapped: true });
    if (isGripping) {
      // Fingers folded back up across the palm
      sculptor.shell([-0.026, 0.028].map((z) => [
        [palmward * -0.006, -0.062, z], [palmward * 0.012, -0.082, z * 0.95], [palmward * 0.036, -0.074, z * 0.9],
        [palmward * 0.044, -0.054, z * 0.85], [palmward * 0.034, -0.046, z * 0.85], [palmward * 0.022, -0.062, z * 0.9],
      ] as Vec3[]), knuckles, { isClosed: true, isCapped: true, isFaceted: true });
    }
    const thumb: Vec3[] = isGripping
      ? [[palmward * 0.004, -0.022, 0.024], [palmward * 0.022, -0.036, 0.04], [palmward * 0.04, -0.05, 0.034]]
      : [[palmward * 0.004, -0.022, 0.022], [palmward * 0.008, -0.044, 0.04], [palmward * 0.012, -0.066, 0.042]];
    sculptor.limb(thumb, 0.012, 0.008, skin, { sides: 5, isOpenEnded: false });
  });
}

function stockingColour(look: HumanLook): number {
  return mixColours(look.skin, PALETTE.woodDark, 0.45);
}

export function sculptThigh(sculptor: Sculptor, look: HumanLook): void {
  const isTrousered = look.legwear === 'trousers';
  const form = [
    round(0.04, 0.045, { shade: 0.8 }), round(0, 0.063, { shade: 0.86 }), round(-0.1, 0.06), round(-0.2, 0.051, { shade: 1.03 }),
    round(-0.28, 0.046, { shade: 0.92 }), round(-0.312, 0.028, { shade: 0.85 }),
  ];
  loft(sculptor, thicken(form, limbGirth(look) * (isTrousered ? 1 : 0.86)), LIMB_SIDES, isTrousered ? look.legColour : stockingColour(look), { isCapped: true });
}

export function sculptShin(sculptor: Sculptor, look: HumanLook): void {
  const girth = limbGirth(look);
  if (look.legwear === 'trousers') {
    // Cut straight and a little wide at the ankle, breaking over the shoe
    loft(sculptor, thicken([
      round(0.03, 0.03, { shade: 0.9 }), round(0, 0.046, { shade: 0.95 }), { y: -0.09, side: 0.045, front: 0.041, back: 0.05 },
      round(-0.19, 0.041, { shade: 0.94 }), round(-0.25, 0.043, { shade: 0.84 }), round(-0.263, 0.046, { z: 0.004, shade: 0.8 }),
    ], girth), LIMB_SIDES, look.legColour, { isCapped: true });
  } else {
    loft(sculptor, thicken([
      round(0.03, 0.026), round(0, 0.037), { y: -0.08, side: 0.036, front: 0.03, back: 0.045 },
      round(-0.17, 0.027, { shade: 0.95 }), round(-0.255, 0.021, { shade: 0.85 }), round(-0.285, 0.024),
    ], girth), LIMB_SIDES, stockingColour(look), { isCapped: true });
  }
  if (look.footwear === 'boots') {
    loft(sculptor, thicken([round(-0.135, 0.05, { shade: 1.2 }), round(-0.15, 0.05), round(-0.27, 0.045, { shade: 0.85 })], girth), LIMB_SIDES, look.shoeColour, { isCapped: true });
  }
}

/** One slice through a shoe, across the foot. */
interface ShoeSlice {
  z: number;
  halfWidth: number;
  top: number;
  /** Lifts the sole at the toe. */
  sole?: number;
}

const MANS_SHOE: readonly ShoeSlice[] = [
  { z: -0.046, halfWidth: 0.02, top: 0.042 }, { z: -0.03, halfWidth: 0.03, top: 0.062 }, { z: 0.02, halfWidth: 0.031, top: 0.066 },
  { z: 0.06, halfWidth: 0.036, top: 0.045 }, { z: 0.1, halfWidth: 0.034, top: 0.033, sole: 0.002 }, { z: 0.128, halfWidth: 0.016, top: 0.021, sole: 0.007 },
];
const WOMANS_SHOE: readonly ShoeSlice[] = [
  { z: -0.036, halfWidth: 0.017, top: 0.05, sole: 0.01 }, { z: -0.022, halfWidth: 0.024, top: 0.06, sole: 0.01 }, { z: 0.02, halfWidth: 0.024, top: 0.045, sole: 0.006 },
  { z: 0.055, halfWidth: 0.029, top: 0.032 }, { z: 0.085, halfWidth: 0.025, top: 0.025 }, { z: 0.106, halfWidth: 0.01, top: 0.016, sole: 0.005 },
];

/** Hangs from the ankle; `ankleHeight` below it is the ground. */
export function sculptShoe(sculptor: Sculptor, look: HumanLook, sign: number, ankleHeight: number): void {
  const isSlight = look.isWoman && look.footwear === 'shoes';
  const slices = isSlight ? WOMANS_SHOE : MANS_SHOE;
  const bulk = look.footwear === 'boots' ? 1.14 : 1;
  const sole = shadeColour(look.shoeColour, 0.55);
  const upper = look.shoeColour;
  sculptor.within({ at: [0, -ankleHeight, 0], turn: [0, sign * 0.12, 0] }, () => {
    const rows = slices.map(({ z, halfWidth, top, sole: lift = 0 }): Vec3[] => {
      const width = halfWidth * bulk;
      const height = top * bulk;
      return [
        [-width, lift, z], [-width * 1.02, lift + 0.012, z], [-width * 0.86, height * 0.72, z], [-width * 0.3, height, z],
        [width * 0.3, height, z], [width * 0.86, height * 0.72, z], [width * 1.02, lift + 0.012, z], [width, lift, z],
      ];
    });
    const paint = (row: number, column: number): number =>
      column === 0 || column === 7 ? sole : shadeColour(upper, column === 3 || column === 4 ? 1.35 : row >= slices.length - 2 ? 1.2 : 1);
    sculptor.shell(rows, upper, { isClosed: true, isCapped: true, paint });
    if (!isSlight) sculptor.box([0.054 * bulk, 0.012, 0.04], sole, { at: [0, 0, -0.024] });
  });
}
