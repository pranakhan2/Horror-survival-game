/**
 * Heads: skull, face, hair, beards and hats. The head joint sits at the top of the
 * neck; the chin is just below it and the crown 0.165 above.
 */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { grow, loft, pointOn, sectionAt, wrap, wrapRows, type Section } from './form';
import type { HairStyle, HumanLook } from './looks';

const TAU = Math.PI * 2;
const HEAD_SIDES = 12;
const EYE_HEIGHT = 0.071;

export function skullForm(look: HumanLook): Section[] {
  const jaw = look.jaw * (look.isWoman ? 0.9 : 1);
  return [
    { y: -0.014, side: 0.026 * jaw, front: 0.034, back: 0.02, z: 0.026, shade: 0.72 },
    { y: -0.002, side: 0.04 * jaw, front: 0.068, back: 0.034, shade: 0.86 },
    { y: 0.018, side: 0.051 * jaw, front: 0.074, back: 0.05, shade: 0.95 },
    { y: 0.042, side: 0.058, front: 0.072, back: 0.066 },
    { y: 0.062, side: 0.061, front: 0.071, back: 0.078, shade: 0.98 },
    { y: 0.078, side: 0.06, front: 0.067, back: 0.084, shade: 0.88 },
    { y: 0.092, side: 0.062, front: 0.075, back: 0.087, shade: 1.02 },
    { y: 0.118, side: 0.062, front: 0.071, back: 0.087, shade: 1.06 },
    { y: 0.143, side: 0.051, front: 0.054, back: 0.074, shade: 1.06 },
    { y: 0.16, side: 0.029, front: 0.03, back: 0.044, shade: 1.06 },
    { y: 0.165, side: 0.004, front: 0.004, back: 0.006, shade: 1.06 },
  ];
}

export function sculptHead(sculptor: Sculptor, look: HumanLook): void {
  const skull = skullForm(look);
  const warm = mixColours(look.skin, PALETTE.crossRed, look.isElderly ? 0.16 : 0.1);
  // Hair or hat hides the crown, unless there is nothing to hide it
  const visible = look.hairStyle === 'balding' && look.hat === 'none' ? skull : skull.filter(({ y }) => y < 0.15);
  loft(sculptor, visible, HEAD_SIDES, look.skin, {
    // Colour in the cheeks; everything else is the light's business
    paint: (row, column) => {
      const isCheek = (row === 3 || row === 4) && (column === 1 || column === 11 || column === 2 || column === 10);
      return shadeColour(isCheek ? warm : look.skin, skull[row]!.shade ?? 1);
    },
  });
  sculptFace(sculptor, look, warm);
  sculptBeard(sculptor, look, skull);
  sculptHair(sculptor, look, skull);
  sculptHat(sculptor, look, skull);
}

function sculptFace(sculptor: Sculptor, look: HumanLook, warm: number): void {
  const { skin } = look;
  // Nose: bridge, wings and an underside in shadow
  const reach = 0.02 * look.nose;
  const bridge: Vec3 = [0, 0.086, 0.07];
  const tip: Vec3 = [0, 0.05, 0.072 + reach];
  const wing = (side: number): Vec3 => [side * 0.0125 * look.nose, 0.044, 0.069];
  const nose = shadeColour(warm, 1.06);
  sculptor.facet([bridge, wing(-1), tip], nose);
  sculptor.facet([bridge, tip, wing(1)], nose);
  sculptor.facet([wing(-1), wing(1), tip], shadeColour(skin, 0.7));

  const brow = look.hairStyle === 'balding' || !look.isElderly ? shadeColour(look.hair, 0.9) : look.hair;
  for (const side of [-1, 1]) {
    // Almond eyes: a rim of shadow, a pale ball, a dark iris
    const eye = (x: number, y: number, z: number): Vec3 => [side * x, EYE_HEIGHT + y, z];
    const almond = (scale: number, z: number, colour: number): void => {
      const corners = [eye(0.028 - 0.0125 * scale, -0.001, z), eye(0.027, -0.007 * scale, z + 0.0005), eye(0.028 + 0.0135 * scale, 0.001, z - 0.009), eye(0.029, 0.007 * scale, z)];
      sculptor.sheet(corners, colour, { mottle: 0 });
    };
    almond(1.12, 0.0695, shadeColour(skin, look.isWoman ? 0.3 : 0.48));
    almond(0.82, 0.0708, PALETTE.salt);
    sculptor.box([0.0078, 0.0088, 0.0016], PALETTE.monsterDark, { at: [side * 0.0275, EYE_HEIGHT - 0.0044, 0.0702], mottle: 0 });
    const thickness = look.isWoman ? 0.0028 : 0.0042;
    sculptor.limb([[side * 0.012, 0.0865, 0.0755], [side * 0.03, 0.0915, 0.071], [side * 0.045, 0.087, 0.057]], thickness, thickness * 0.5, brow, { sides: 3 });
    // Ears
    sculptor.lump([0.008, 0.02, 0.013], shadeColour(warm, 0.96), { at: [side * 0.064, 0.062, -0.006], turn: [-0.15, side * 0.35, 0], wobble: 0 });
  }
  // Lips
  const lips = look.isWoman ? mixColours(skin, PALETTE.crossRed, 0.55) : mixColours(shadeColour(skin, 0.72), PALETTE.crossRed, 0.22);
  const height = look.isWoman ? 0.0055 : 0.0038;
  sculptor.sheet([[-0.02, 0.022, 0.0675], [0, 0.022 - height, 0.0768], [0.02, 0.022, 0.0675], [0.007, 0.022 + height, 0.0762], [-0.007, 0.022 + height, 0.0762]], lips, { mottle: 0 });

  if (look.accessory === 'glasses') sculptGlasses(sculptor);
}

function sculptGlasses(sculptor: Sculptor): void {
  const frame = PALETTE.tyre;
  for (const side of [-1, 1]) {
    const rim = Array.from({ length: 7 }, (_, index): Vec3 => {
      const angle = (index / 6) * TAU;
      return [side * (0.027 + Math.sin(angle) * 0.017), EYE_HEIGHT + Math.cos(angle) * 0.0145, 0.083 - Math.max(0, Math.sin(angle)) * 0.005];
    });
    sculptor.limb(rim, 0.0022, 0.0022, frame, { sides: 3 });
    sculptor.strut([side * 0.044, EYE_HEIGHT + 0.004, 0.078], [side * 0.066, EYE_HEIGHT, 0], 0.002, 0.002, frame, { sides: 3 });
  }
  sculptor.strut([-0.011, EYE_HEIGHT + 0.004, 0.083], [0.011, EYE_HEIGHT + 0.004, 0.083], 0.0022, 0.0022, frame, { sides: 3 });
}

function sculptBeard(sculptor: Sculptor, look: HumanLook, skull: readonly Section[]): void {
  if (look.beard === 'none') return;
  if (look.beard === 'stubble') {
    // A day's growth: a shade on the jaw, lying almost flush
    wrap(sculptor, wrapRows(skull, -0.006, 0.034, 4, () => ({ from: -1.5, to: 1.5, lift: 0.0012 })), 10, mixColours(look.skin, look.hair, 0.3));
    const lips = mixColours(shadeColour(look.skin, 0.72), PALETTE.crossRed, 0.22);
    sculptor.sheet([[-0.019, 0.022, 0.0705], [0, 0.0185, 0.0792], [0.019, 0.022, 0.0705], [0, 0.0255, 0.0788]], lips, { mottle: 0 });
    return;
  }
  const hair = look.hair;
  for (const side of [-1, 1]) {
    sculptor.facet(side > 0
      ? [[0, 0.041, 0.078], [0, 0.027, 0.083], [0.03, 0.02, 0.066], [0.022, 0.036, 0.071]]
      : [[0, 0.041, 0.078], [-0.022, 0.036, 0.071], [-0.03, 0.02, 0.066], [0, 0.027, 0.083]], hair);
  }
  if (look.beard === 'moustache') return;
  const length = 0.03;
  const jaw = [sectionAt(skull, 0.05), sectionAt(skull, 0.03), sectionAt(skull, 0.012), sectionAt(skull, -0.002)];
  wrap(sculptor, [
    { section: jaw[0]!, from: -1.55, to: 1.55, lift: 0.001 },
    { section: jaw[1]!, from: -1.5, to: 1.5, lift: 0.007 },
    { section: { ...jaw[2]!, shade: 1.1 }, from: -1.45, to: 1.45, lift: 0.012 },
    { section: jaw[3]!, from: -1.35, to: 1.35, lift: 0.014 },
    { section: { ...jaw[3]!, y: -length, side: 0.024, front: 0.062, shade: 0.8 }, from: -1.35, to: 1.35, lift: 0 },
  ], 8, hair, { wobble: 0.002, isDoubleSided: true });
  // The mouth, clear of all that
  sculptor.sheet([[-0.013, 0.0215, 0.083], [0, 0.0175, 0.0875], [0.013, 0.0215, 0.083], [0, 0.025, 0.0865]], mixColours(look.skin, PALETTE.blood, 0.45), { mottle: 0 });
}

// ---------------------------------------------------------------------------
// Hair
// ---------------------------------------------------------------------------

/**
 * How a head of hair is cut. `edge` is the height of the hairline at nine points from the
 * middle of the forehead (first) round to the nape (last), the same on both sides.
 */
interface HairCut {
  edge: readonly number[];
  /** Thickness of the hair over the skull. */
  volume: number;
  /** Extra height over the forehead. */
  quiff: number;
  isParted: boolean;
}

const SHORT_EDGE = [0.136, 0.137, 0.129, 0.078, 0.089, 0.052, 0.016, 0.006, 0.004];
const HAIR_CUTS: Record<Exclude<HairStyle, 'balding'>, HairCut> = {
  parted: { edge: SHORT_EDGE, volume: 0.012, quiff: 0.005, isParted: true },
  swept: { edge: [0.135, 0.136, 0.128, 0.078, 0.088, 0.05, 0.014, 0.002, 0], volume: 0.013, quiff: 0.014, isParted: false },
  cropped: { edge: SHORT_EDGE, volume: 0.005, quiff: 0, isParted: false },
  curly: { edge: [0.122, 0.12, 0.108, 0.06, 0.045, 0.03, 0.01, 0, 0], volume: 0.026, quiff: 0.004, isParted: false },
  bob: { edge: [0.112, 0.112, 0.104, 0.01, -0.012, -0.012, -0.01, -0.008, -0.008], volume: 0.019, quiff: 0, isParted: false },
  long: { edge: [0.132, 0.128, 0.108, -0.03, -0.075, -0.09, -0.1, -0.105, -0.105], volume: 0.015, quiff: 0.002, isParted: true },
  bun: { edge: SHORT_EDGE, volume: 0.009, quiff: 0.003, isParted: true },
  ponytail: { edge: SHORT_EDGE, volume: 0.009, quiff: 0.003, isParted: false },
};

const HAIR_SIDES = 16;
/** The column of the hair along which it is parted: over the left eye. */
const PARTING_COLUMN = 2;
/** How far up from the hairline to the turn of the crown each row lies, and how much of the volume it has. */
const HAIR_LEVELS = [[0, 0.08], [0.14, 0.6], [0.55, 0.9], [1, 1.15]] as const;
/** Rows that close the crown: height above its turn, and width. */
const CROWN_LEVELS = [[0.021, 0.76], [0.031, 0.4], [0.033, 0.01]] as const;
const CROWN_TURN = 0.143;
/** Beside the jaw, hair hangs clear of it rather than following it inwards. */
const HANGING_SECTION = { side: 0.058, front: 0.05, back: 0.07 };

function sculptHair(sculptor: Sculptor, look: HumanLook, skull: readonly Section[]): void {
  const { hair, hairStyle } = look;
  const isCovered = look.hat !== 'none';
  if (hairStyle === 'balding') {
    wrap(sculptor, [[0.008, 2.4, 0.002], [0.04, 1.95, 0.007], [0.07, 1.4, 0.008], [0.092, 1.5, 0.009], [0.108, 1.8, 0.002]].map(([y, from, lift]) =>
      ({ section: { ...sectionAt(skull, y!), shade: y! < 0.05 ? 0.85 : 1.05 }, from: from!, to: TAU - from!, lift: lift! })), 12, hair, { wobble: 0.0015 });
    return;
  }
  const cut = HAIR_CUTS[hairStyle];
  const isParted = cut.isParted && !isCovered;
  const turn = isCovered ? 0.104 : CROWN_TURN;
  const volume = cut.volume * (isCovered ? 0.55 : 1);
  const hangingAt = (y: number): Section => (y < 0.03 ? { y, ...HANGING_SECTION, z: Math.min(0, y) * 0.12 } : sectionAt(skull, y));
  const columns = Array.from({ length: HAIR_SIDES }, (_, column) => ({
    angle: (column / HAIR_SIDES) * TAU,
    edge: Math.min(turn, cut.edge[Math.min(column, HAIR_SIDES - column)]!),
    isParting: isParted && column === PARTING_COLUMN,
  }));
  const rows = HAIR_LEVELS.map(([rise, fullness]) => columns.map(({ angle, edge, isParting }) => {
    const quiff = Math.max(0, Math.cos(angle)) * cut.quiff * rise;
    return pointOn(hangingAt(edge + (turn - edge) * rise), angle, isParting && rise > 0.05 ? 0.002 : (volume + quiff) * fullness);
  }));
  if (!isCovered) {
    const rim = grow([{ ...sectionAt(skull, CROWN_TURN) }], volume)[0]!;
    for (const [rise, width] of CROWN_LEVELS) {
      rows.push(columns.map(({ angle, isParting }): Vec3 => {
        const [x, , z] = pointOn(rim, angle);
        const height = CROWN_TURN + rise + volume * 0.6 - 0.007 + Math.max(0, Math.cos(angle)) * cut.quiff * width;
        return [x * width, height - (isParting ? 0.012 * width : 0), z * width - 0.004];
      }));
    }
  }
  sculptor.shell(rows, hair, {
    isClosed: true,
    wobble: hairStyle === 'curly' ? 0.005 : 0.001,
    isDoubleSided: hairStyle === 'long',
    // Alternate locks catch the light; the parting shows a line of scalp
    paint: (row, column) => {
      if (columns[column]!.isParting && row >= 1 && row <= 5) return mixColours(hair, look.skin, row >= 5 ? 0.25 : 0.5);
      return shadeColour(hair, (column % 2 === 0 ? 1.12 : 0.9) * (row === 0 ? 0.85 : row >= HAIR_LEVELS.length ? 1.15 : 1));
    },
  });

  if (look.hairStyle === 'bun') sculptor.lump([0.036, 0.034, 0.03], hair, { at: [0, 0.078, -0.108], wobble: 0.002, detail: 1 });
  if (look.hairStyle === 'ponytail') {
    sculptor.limb([[0, 0.1, -0.09], [0, 0.085, -0.125], [0, 0.02, -0.13], [0, -0.06, -0.112]], 0.022, 0.008, hair, { sides: 6 });
    sculptor.lump([0.017, 0.016, 0.012], look.accessoryColour, { at: [0, 0.1, -0.1], wobble: 0 });
  }
}

// ---------------------------------------------------------------------------
// Hats
// ---------------------------------------------------------------------------

function sculptHat(sculptor: Sculptor, look: HumanLook, skull: readonly Section[]): void {
  const colour = look.hatColour;
  const band = grow(skull, 0.012);
  /** The part of any hat that sits on the head: rows at heights with an outward lift. */
  const crown = (levels: readonly (readonly [y: number, lift: number, shade?: number])[]): Section[] =>
    levels.map(([y, lift, shade = 1]) => ({ ...sectionAt(grow(band, lift), Math.min(y, 0.143)), y, shade }));
  const closing = (y: number, scale: number, z = -0.006): Section => ({ y, side: 0.062 * scale, front: 0.066 * scale, back: 0.078 * scale, z, shade: 1.12 });
  switch (look.hat) {
    case 'none':
      return;
    case 'watch_cap':
      loft(sculptor, [...crown([[0.088, 0.004, 0.8], [0.12, 0.005, 0.92]]), ...crown([[0.12, 0], [0.15, 0.004]]), closing(0.182, 0.62), closing(0.192, 0.05)], HEAD_SIDES, colour);
      return;
    case 'flat_cap':
      loft(sculptor, [...crown([[0.1, 0, 0.8], [0.118, 0.012]]), { ...closing(0.146, 1.18), front: 0.092 }, closing(0.166, 0.8, 0.004), closing(0.17, 0.05, 0.006)], HEAD_SIDES, colour);
      sculptPeak(sculptor, 0.112, 0.036, shadeColour(colour, 0.8));
      return;
    case 'peaked_cap':
      loft(sculptor, [...crown([[0.1, 0, 0.6], [0.128, 0.001, 0.6]]), ...crown([[0.128, 0.001]]), { ...closing(0.16, 1.42, 0), y: 0.162 }, { ...closing(0.176, 1.2, 0) }, closing(0.178, 0.05)], HEAD_SIDES, colour);
      sculptPeak(sculptor, 0.108, 0.04, PALETTE.soot);
      sculptor.box([0.022, 0.026, 0.006], PALETTE.brass, { at: [0, 0.126, 0.09], turn: [0.25, 0, 0], taper: [0.6, 1] });
      return;
    case 'fedora':
      loft(sculptor, [...crown([[0.106, 0.002, 0.5], [0.122, 0.002, 0.5]]), ...crown([[0.122, 0]]), { ...closing(0.17, 0.96) }, closing(0.196, 0.7), { ...closing(0.186, 0.3), shade: 0.8 }, closing(0.186, 0.05)], HEAD_SIDES, colour);
      sculptBrim(sculptor, band, 0.108, 0.044, 0.044, colour);
      return;
    case 'souwester':
      loft(sculptor, [...crown([[0.1, 0.004, 0.9], [0.145, 0.004]]), closing(0.184, 0.62), closing(0.192, 0.05)], HEAD_SIDES, colour);
      sculptBrim(sculptor, band, 0.104, 0.028, 0.08, colour);
      return;
    case 'beret':
      loft(sculptor, [...crown([[0.112, 0, 0.8], [0.126, 0.001, 0.9]]), { ...closing(0.15, 1.42), x: -0.016 }, { ...closing(0.17, 1.2), x: -0.02 }, { ...closing(0.182, 0.4), x: -0.012 }, { ...closing(0.184, 0.05), x: -0.01 }], HEAD_SIDES, colour);
      return;
    case 'headscarf': {
      const rows = wrapRows(skull, -0.004, 0.14, 6, (progress) => ({ from: 1.25 - progress * 0.75, to: TAU - 1.25 + progress * 0.75, lift: 0.02 }));
      const jawClear = rows.map((row) => (row.section.y < 0.03 ? { ...row, section: { ...HANGING_SECTION, y: row.section.y } } : row));
      wrap(sculptor, [...jawClear, { section: closing(0.18, 0.72), from: 0.3, to: TAU - 0.3 }, { section: closing(0.188, 0.05), from: 0, to: TAU }], 12, colour, { isDoubleSided: true });
      // Tied under the chin
      for (const side of [-1, 1]) sculptor.sheet([[side * 0.062, 0.03, 0.03], [side * 0.07, -0.004, 0.02], [0, -0.03, 0.066], [0, -0.012, 0.07]], shadeColour(colour, 0.85));
      sculptor.lump([0.014, 0.01, 0.01], colour, { at: [0, -0.022, 0.07], wobble: 0 });
      for (const side of [-1, 1]) sculptor.sheet([[0, -0.02, 0.07], [side * 0.03, -0.055, 0.082], [side * 0.008, -0.06, 0.084]], colour);
      return;
    }
  }
}

function sculptPeak(sculptor: Sculptor, y: number, reach: number, colour: number): void {
  const edge = (lift: number, drop: number): Vec3[] =>
    Array.from({ length: 7 }, (_, step) => {
      const angle = -1.05 + (step / 6) * 2.1;
      const bulge = lift * Math.cos(angle * 1.3);
      return [Math.sin(angle) * (0.076 + bulge * 0.4), y - drop * Math.cos(angle), Math.cos(angle) * 0.084 + bulge];
    });
  sculptor.shell([edge(0, 0), edge(reach, 0.012)], colour, { isDoubleSided: true, isFaceted: true });
}

function sculptBrim(sculptor: Sculptor, band: readonly Section[], y: number, frontReach: number, backReach: number, colour: number): void {
  const inner = sectionAt(band, y);
  const ring = (section: Section): Vec3[] => Array.from({ length: 17 }, (_, step) => {
    const angle = (step / 16) * TAU;
    const [x, height, z] = pointOn(section, angle);
    return [x, height - Math.max(0, -Math.cos(angle)) * (section === inner ? 0 : backReach * 0.45), z];
  });
  const outer: Section = { y: y - 0.004, side: inner.side + (frontReach + backReach) / 2, front: inner.front + frontReach, back: inner.back + backReach };
  sculptor.shell([ring(inner), ring(outer)], colour, { isDoubleSided: true, paint: (row) => shadeColour(colour, row === 0 ? 0.8 : 1.1) });
}
