/**
 * What the islanders wear. A garment is a layer over the body, open or buttoned,
 * with a collar, sleeves and perhaps a skirt that swings with the legs. Cloth is
 * smooth where it follows the body and crisp at lapels, collars and hems.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { NECK_TOP, torsoForm } from './anatomy';
import { grow, loft, pointOn, round, sectionAt, wrap, type Section } from './form';
import type { SleeveStyle } from './limbs';
import type { Garment, HumanLook } from './looks';

const TAU = Math.PI * 2;
const TORSO_SIDES = 12;
const WAIST = -0.03;
const NECK_BASE = 0.325;

type Collar = 'lapels' | 'fold' | 'band' | 'roll' | 'hood' | 'none';

interface GarmentCut {
  /** How far the cloth stands off the shirt. */
  thickness: number;
  /** Half-angle of the front opening at neck, chest and waist; null for a garment without one. */
  opening: readonly [neck: number, chest: number, waist: number] | null;
  collar: Collar;
  /** Length below the waist, if it hangs lower than the hips. */
  skirt: number | null;
  /** Extra fullness of the skirt at its hem. */
  flare: number;
  hasCuff: boolean;
  buttons: number;
}

const CUTS: Record<Garment, GarmentCut> = {
  overcoat: { thickness: 0.017, opening: [0.62, 0.5, 0.42], collar: 'lapels', skirt: 0.44, flare: 0.05, hasCuff: true, buttons: 0 },
  raincoat: { thickness: 0.018, opening: [0.5, 0.05, 0.03], collar: 'lapels', skirt: 0.36, flare: 0.045, hasCuff: true, buttons: 4 },
  oilskin: { thickness: 0.02, opening: [0.34, 0.03, 0.03], collar: 'fold', skirt: 0.25, flare: 0.04, hasCuff: false, buttons: 4 },
  work_jacket: { thickness: 0.018, opening: [0.6, 0.3, 0.12], collar: 'fold', skirt: 0.1, flare: 0.004, hasCuff: true, buttons: 2 },
  tweed: { thickness: 0.012, opening: [0.55, 0.3, 0.04], collar: 'lapels', skirt: 0.14, flare: 0.014, hasCuff: false, buttons: 2 },
  uniform: { thickness: 0.015, opening: [0.42, 0.05, 0.03], collar: 'fold', skirt: 0.12, flare: 0.008, hasCuff: false, buttons: 4 },
  cardigan: { thickness: 0.011, opening: [0.5, 0.3, 0.05], collar: 'none', skirt: 0.12, flare: 0.006, hasCuff: true, buttons: 3 },
  jumper: { thickness: 0.012, opening: null, collar: 'roll', skirt: null, flare: 0, hasCuff: true, buttons: 0 },
  overalls: { thickness: 0.004, opening: null, collar: 'none', skirt: null, flare: 0, hasCuff: false, buttons: 0 },
  clerical: { thickness: 0.01, opening: [0.03, 0.03, 0.03], collar: 'band', skirt: 0.14, flare: 0.012, hasCuff: false, buttons: 5 },
  dress: { thickness: 0.004, opening: null, collar: 'fold', skirt: null, flare: 0, hasCuff: true, buttons: 3 },
};

export function sleeveStyle(look: HumanLook): SleeveStyle {
  const cut = CUTS[look.garment];
  const isShirtSleeved = look.garment === 'overalls';
  return {
    colour: isShirtSleeved ? look.shirtColour : look.garmentColour,
    thickness: isShirtSleeved ? 0.002 : cut.thickness * 0.4,
    hasCuff: cut.hasCuff,
    ...(look.garment === 'overcoat' || look.garment === 'tweed' || look.garment === 'uniform' ? { shirtCuff: look.shirtColour } : {}),
  };
}

export function sculptHips(sculptor: Sculptor, look: HumanLook): void {
  const width = look.girth * (look.isWoman ? 1.06 : 1);
  loft(sculptor, [
    { y: -0.07, side: 0.075 * width, front: 0.055, back: 0.065, shade: 0.75 },
    { y: -0.035, side: 0.112 * width, front: 0.074 * width, back: 0.088 * width, shade: 0.88 },
    { y: 0.03, side: 0.108 * width, front: 0.079 * width, back: 0.085 * width, shade: 0.9 },
    { y: 0.075, side: 0.095 * look.girth, front: 0.076 * look.girth, back: 0.07 * look.girth, shade: 0.8 },
  ], TORSO_SIDES, look.legColour, { isCapped: true });
}

export function sculptTorso(sculptor: Sculptor, look: HumanLook): void {
  const body = torsoForm(look);
  const cut = CUTS[look.garment];
  sculptNeck(sculptor, look);
  const isWholeGarment = cut.opening === null && look.garment !== 'overalls';
  // Under a jacket only the shirt front can be seen
  if (cut.opening !== null) wrap(sculptor, body.map((section) => ({ section, from: -1.05, to: 1.05 })), 5, look.shirtColour);
  else if (!isWholeGarment) loft(sculptor, body, TORSO_SIDES, look.shirtColour);
  if (look.garment === 'overcoat') sculptSuitJacket(sculptor, body, look);
  if (look.garment === 'overalls') sculptBib(sculptor, body, look);
  else if (cut.opening === null) loft(sculptor, grow(body, cut.thickness), TORSO_SIDES, look.garmentColour);
  else sculptOpenGarment(sculptor, body, look, cut);
  if (look.garment === 'jumper') {
    // Pulled down over the hips, with a ribbed welt
    const hips = sectionAt(body, -0.05);
    loft(sculptor, [{ ...hips, y: -0.1, shade: 0.8 }, { ...hips, y: -0.07, shade: 0.92 }, { ...hips, shade: 0.9 }].map((section) => grow([section], cut.thickness + 0.004)[0]!), TORSO_SIDES, look.garmentColour);
  }
  sculptCollar(sculptor, body, look, cut);
  sculptButtons(sculptor, body, look, cut);
  sculptAccessory(sculptor, body, look, cut);
}

function sculptNeck(sculptor: Sculptor, look: HumanLook): void {
  const size = look.isWoman ? 0.84 : 1;
  loft(sculptor, [
    round(0.29, 0.056 * size, { shade: 0.85 }), round(0.335, 0.046 * size, { z: 0.002, shade: 0.8 }), round(0.365, 0.043 * size, { z: 0.006, shade: 0.72 }), round(NECK_TOP + 0.025, 0.044 * size, { z: 0.008, shade: 0.66 }),
  ], 10, look.skin);
}

function openingAt(opening: readonly [number, number, number], y: number): number {
  const [neck, chest, waist] = opening;
  const CHEST = 0.17;
  return y > CHEST ? chest + (neck - chest) * Math.min(1, (y - CHEST) / (NECK_BASE - CHEST)) : waist + (chest - waist) * Math.max(0, (y - WAIST) / (CHEST - WAIST));
}

function sculptOpenGarment(sculptor: Sculptor, body: readonly Section[], look: HumanLook, cut: GarmentCut): void {
  const layer = grow(body, cut.thickness);
  const opening = cut.opening!;
  const edges = (y: number): { from: number; to: number } => ({ from: openingAt(opening, y), to: TAU - openingAt(opening, y) });
  const heights = [WAIST - 0.02, 0.03, 0.1, 0.17, 0.225, 0.27, 0.31, 0.34];
  wrap(sculptor, heights.map((y) => ({ section: sectionAt(layer, y), ...edges(y) })), TORSO_SIDES + 2, look.garmentColour);
  // The turned edge of the cloth, so that an open coat has thickness
  for (const sign of [1, -1]) {
    const strip = heights.map((y): Vec3[] => {
      const angle = sign * openingAt(opening, y);
      return [pointOn(sectionAt(layer, y), angle), pointOn(sectionAt(layer, y), angle, -cut.thickness * 0.8)];
    });
    sculptor.shell(strip, shadeColour(look.garmentColour, 0.7), { isDoubleSided: true, isFaceted: true });
  }
  if (cut.collar === 'lapels') sculptLapels(sculptor, layer, look.garmentColour, opening, look.garment === 'overcoat' ? 0.05 : look.garment === 'raincoat' ? 0.17 : 0.09, look.garment === 'overcoat' ? 0.52 : 0.4);
}

/** Folded-back cloth beside an opening: widest at the notch, narrowing to nothing at the button. */
function sculptLapels(sculptor: Sculptor, layer: readonly Section[], colour: number, opening: readonly [number, number, number], bottom: number, width: number): void {
  const LAPEL_ROWS = 5;
  const top = 0.325;
  for (const sign of [1, -1]) {
    const rows = Array.from({ length: LAPEL_ROWS }, (_, index): Vec3[] => {
      const progress = index / (LAPEL_ROWS - 1);
      const y = bottom + (top - bottom) * progress;
      const inner = openingAt(opening, y) - 0.03;
      const breadth = width * Math.min(progress * 1.35, 1.25 - progress * 0.45);
      const section = sectionAt(layer, y);
      return [pointOn(section, sign * inner, 0.003), pointOn(section, sign * (inner + breadth * 0.55), 0.009), pointOn(section, sign * (inner + breadth), 0.005)];
    });
    sculptor.shell(rows, colour, { isDoubleSided: true, isFaceted: true, paint: (row, column) => shadeColour(colour, column === 2 ? 1.12 : row === 0 ? 1.1 : 1.32) });
  }
}

/** Beneath the overcoat: the black suit he wore to the funeral. */
function sculptSuitJacket(sculptor: Sculptor, body: readonly Section[], look: HumanLook): void {
  const opening = [0.46, 0.27, -0.32] as const; // buttoned, one side over the other
  const layer = grow(body, 0.008);
  const heights = [WAIST - 0.02, 0.04, 0.11, 0.17, 0.25, 0.325];
  // Only the front shows; the coat covers the rest
  for (const sign of [1, -1]) {
    wrap(sculptor, heights.map((y) => ({ section: sectionAt(layer, y), from: sign * openingAt(opening, y), to: sign * 1.05 })), 3, look.legColour);
  }
  sculptLapels(sculptor, layer, look.legColour, opening, 0.07, 0.3);
  for (const y of [0.045, 0.085]) sculptButton(sculptor, layer, y, 0.03, PALETTE.soot);
}

function sculptBib(sculptor: Sculptor, body: readonly Section[], look: HumanLook): void {
  const layer = grow(body, 0.007);
  const colour = look.garmentColour;
  loft(sculptor, [WAIST - 0.02, 0.03, 0.085].map((y) => sectionAt(layer, y)), TORSO_SIDES, colour);
  const chest = [0.08, 0.14, 0.21].map((y) => sectionAt(layer, y));
  wrap(sculptor, chest.map((section, row) => ({ section, from: -0.95 + row * 0.12, to: 0.95 - row * 0.12 })), 6, colour);
  wrap(sculptor, [0.12, 0.175].map((y) => ({ section: sectionAt(layer, y), from: -0.35, to: 0.35, lift: 0.004 })), 2, shadeColour(colour, 0.82), { isFaceted: true });
  for (const sign of [1, -1]) {
    // Straps over the shoulders, crossing behind
    const path: (readonly [y: number, angle: number])[] = [[0.2, 0.62], [0.27, 0.8], [0.325, 1.2], [0.325, 2.0], [0.27, 2.45], [0.18, 2.75], [0.08, 3.0]];
    const strap = path.map(([y, angle]): Vec3[] => [-0.13, 0.13].map((spread) => pointOn(sectionAt(layer, y), sign * (angle + spread), 0.004)));
    sculptor.shell(strap, colour, { isDoubleSided: true });
    sculptor.box([0.018, 0.014, 0.004], PALETTE.brass, { at: pointOn(sectionAt(layer, 0.196), sign * 0.62, 0.006), turn: [0, sign * 0.6, 0] });
  }
}

function sculptCollar(sculptor: Sculptor, body: readonly Section[], look: HumanLook, cut: GarmentCut): void {
  const neck = look.isWoman ? 0.044 : 0.053;
  const colour = look.garmentColour;
  const layer = grow(body, cut.thickness);
  /** A turned-down collar: up from the coat, over, and down to a crisp edge resting on the shoulders. */
  const foldCollar = (gap: number, size: number, radius: number, cloth: number, tips: number): void => {
    const isOuter = cloth === colour;
    const rise = 0.332 + size * 0.3 + (isOuter ? 0.01 : 0);
    const edge = 0.341 - size * 0.7;
    const row = (y: number, reach: number, from: number): { section: Section; from: number; to: number } =>
      ({ section: { y, side: reach, front: reach * 0.94, back: reach * 0.98, z: 0.001 }, from, to: TAU - from });
    wrap(sculptor, [row(0.31, radius + 0.004, gap), row(rise + 0.002, radius + 0.004, gap)], 10, shadeColour(cloth, 0.75), { isDoubleSided: true });
    const resting = sectionAt(isOuter ? layer : body, edge);
    const fold = { section: { ...resting, side: Math.max(resting.side, radius + 0.012), front: Math.max(resting.front, radius + 0.012), back: Math.max(resting.back, radius + 0.012) }, from: gap - tips, to: TAU - gap + tips, lift: 0.011 };
    wrap(sculptor, [row(rise + 0.002, radius + 0.004, gap), fold], 10, shadeColour(cloth, 1.2), { isDoubleSided: true, isFaceted: true });
  };
  switch (cut.collar) {
    case 'lapels':
      foldCollar(look.garment === 'overcoat' ? 0.75 : 0.62, 0.036, neck + 0.014, colour, 0.1);
      foldCollar(0.2, 0.026, neck - 0.003, look.shirtColour, 0.06);
      break;
    case 'fold':
      foldCollar(0.24, look.garment === 'dress' ? 0.034 : 0.046, neck + 0.008, look.garment === 'dress' ? look.shirtColour : colour, 0.08);
      break;
    case 'band': // a clerical collar: black, with the white showing in front
      loft(sculptor, [round(0.315, neck + 0.003), round(0.362, neck - 0.004)], 12, colour);
      wrap(sculptor, [round(0.33, neck), round(0.366, neck - 0.004)].map((section) => ({ section, from: -0.55, to: 0.55, lift: 0.003 })), 4, look.shirtColour);
      break;
    case 'roll':
      loft(sculptor, [round(0.31, neck + 0.014), round(0.335, neck + 0.017, { shade: 1.15 }), round(0.358, neck + 0.007, { shade: 1.2 }), round(0.356, neck - 0.008, { shade: 0.7 })], 12, colour);
      break;
    default:
      foldCollar(0.2, 0.032, neck - 0.002, look.shirtColour, 0.08);
  }
}

function sculptButton(sculptor: Sculptor, layer: readonly Section[], y: number, angle: number, colour: number): void {
  const [x, , z] = pointOn(sectionAt(layer, y), angle, 0);
  const [half, front] = [0.0055, z + 0.004];
  sculptor.facet([[x, y - half, front], [x + half, y, front], [x, y + half, front], [x - half, y, front]], colour);
}

function sculptButtons(sculptor: Sculptor, body: readonly Section[], look: HumanLook, cut: GarmentCut): void {
  if (cut.buttons === 0) return;
  const layer = grow(body, cut.thickness);
  const colour = look.garment === 'uniform' || look.garment === 'oilskin' ? PALETTE.brass : look.garment === 'dress' ? look.shirtColour : PALETTE.woodDark;
  const top = cut.collar === 'lapels' ? 0.14 : 0.25;
  for (let index = 0; index < cut.buttons; index++) {
    const y = top - (index * (top + 0.01)) / Math.max(1, cut.buttons - 0.5);
    sculptButton(sculptor, layer, y, cut.opening ? 0.04 + openingAt(cut.opening, y) : 0, colour);
  }
  if (look.garment === 'uniform') {
    const [x, , z] = pointOn(sectionAt(layer, 0.215), 0.75, 0.003);
    sculptor.box([0.024, 0.026, 0.005], PALETTE.brass, { at: [x, 0.205, z], turn: [0, 0.75, 0], taper: [0.5, 1] });
    loft(sculptor, [0.0, 0.028].map((y) => sectionAt(grow(layer, 0.004), y)), TORSO_SIDES, PALETTE.soot);
  }
}

function sculptAccessory(sculptor: Sculptor, body: readonly Section[], look: HumanLook, cut: GarmentCut): void {
  const colour = look.accessoryColour;
  if (look.accessory === 'necktie') {
    const lift = 0.005;
    const at = (y: number, halfWidth: number): Vec3[] => {
      const [, , z] = pointOn(sectionAt(body, y), 0, lift);
      return [[-halfWidth, y, z - 0.002], [0, y, z + 0.002], [halfWidth, y, z - 0.002]];
    };
    sculptor.shell([at(0.06, 0.017), at(0.12, 0.018), at(0.2, 0.014), at(0.27, 0.01), at(0.312, 0.008)], colour, { isDoubleSided: true });
    const [, , z] = pointOn(sectionAt(body, 0.32), 0, 0.009);
    sculptor.box([0.017, 0.024, 0.014], shadeColour(colour, 1.35), { at: [0, 0.309, z], turn: [-0.3, 0, 0], taper: [1.45, 1] });
    return;
  }
  if (look.accessory === 'scarf') {
    const neck = look.isWoman ? 0.07 : 0.08;
    loft(sculptor, [round(0.312, neck - 0.006, { shade: 0.8 }), round(0.328, neck + 0.01), round(0.35, neck + 0.008, { shade: 1.12 }), round(0.366, neck - 0.012), round(0.35, neck - 0.022, { shade: 0.65 })], 10, colour, { wobble: 0.003 });
    const layer = grow(body, cut.thickness + 0.007);
    const tail = [0.325, 0.25, 0.17, 0.09].map((y): Vec3[] => [0.16, 0.62].map((angle) => pointOn(sectionAt(layer, y), angle, 0.004)));
    sculptor.shell(tail, colour, { isDoubleSided: true, paint: (row) => shadeColour(colour, [0.95, 1.05, 1, 0.8][row]!) });
    return;
  }
  if (look.accessory === 'shawl') {
    const layer = grow(body, cut.thickness + 0.008);
    wrap(sculptor, [
      { section: { ...sectionAt(layer, 0.13), shade: 0.85 }, from: 1.5, to: TAU - 1.5, lift: 0.035 },
      { section: { ...sectionAt(layer, 0.21), shade: 1 }, from: 0.85, to: TAU - 0.85, lift: 0.05 },
      { section: { ...sectionAt(layer, 0.29), shade: 1.1 }, from: 0.35, to: TAU - 0.35, lift: 0.03 },
      { section: { ...sectionAt(layer, 0.34), shade: 1.1 }, from: 0.3, to: TAU - 0.3, lift: 0.008 },
    ], 12, colour, { isDoubleSided: true });
  }
}

// ---------------------------------------------------------------------------
// Skirts and coat tails
// ---------------------------------------------------------------------------

/** Whether a figure has cloth hanging from the waist that must follow the legs. */
export function hangsBelowWaist(look: HumanLook): boolean {
  return look.legwear === 'skirt' || CUTS[look.garment].skirt !== null;
}

const DRESS_LENGTH = 0.36;

/** One side's half of whatever hangs from the waist. The halves overlap, so that striding opens no gap. */
export function sculptSkirtHalf(sculptor: Sculptor, look: HumanLook, sign: number): void {
  const cut = CUTS[look.garment];
  const waist = sectionAt(torsoForm(look), -0.045);
  if (look.legwear === 'skirt') {
    sculptPanel(sculptor, waist, { colour: look.legColour, length: DRESS_LENGTH, lift: 0.004, flare: 0.045, front: -0.5, back: Math.PI + 0.5, sign, folds: 0.012, hasLining: false });
  }
  if (cut.skirt !== null) {
    const front = cut.opening ? cut.opening[2] : -0.3;
    sculptPanel(sculptor, waist, { colour: look.garmentColour, length: cut.skirt, lift: cut.thickness + 0.002, flare: cut.flare, front, back: Math.PI + 0.12, sign, folds: cut.skirt > 0.2 ? 0.007 : 0.002, hasLining: cut.opening !== null && cut.skirt > 0.2 });
  }
}

interface Panel {
  colour: number;
  length: number;
  lift: number;
  flare: number;
  /** Angles of the front and back edges, for the left-hand side. */
  front: number;
  back: number;
  sign: number;
  /** Depth of the folds at the hem. */
  folds: number;
  /** Open coats show their lining; a closed skirt does not. */
  hasLining: boolean;
}

function sculptPanel(sculptor: Sculptor, waist: Section, panel: Panel): void {
  const columns = 7;
  const levels = panel.length > 0.2 ? [0.03, 0, -0.33, -0.7, -1] : [0.03, 0, -1];
  const rows = levels.map((level) => {
    const fall = Math.max(0, -level);
    const y = level > 0 ? level : level * panel.length;
    // Hips first, then the flare
    const hips = Math.min(1, (fall * panel.length) / 0.1) * 0.012;
    return Array.from({ length: columns + 1 }, (_, column) => {
      const angle = panel.sign * (panel.front + ((panel.back - panel.front) * column) / columns);
      const fold = (column % 2 === 0 ? 1 : -1) * panel.folds * fall;
      return pointOn({ ...waist, y }, angle, panel.lift + hips + panel.flare * fall * (0.35 + 0.65 * Math.abs(Math.sin(angle))) + fold);
    });
  });
  const hem = mixColours(panel.colour, PALETTE.monsterDark, 0.22);
  sculptor.shell(rows, panel.colour, {
    isDoubleSided: panel.hasLining,
    paint: (row, column) => row === rows.length - 1 ? hem : shadeColour(panel.colour, (column % 2 === 0 ? 1.06 : 0.86) * (row <= 1 ? 0.92 : 1)),
  });
}
