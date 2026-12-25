/** Natural rock, dry-stone walls and carved memorials. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type PartOptions, type Sculptor, type Vec2, type Vec3 } from '../geometry';
import type { PropSculpt } from './propSculpt';

const TAU = Math.PI * 2;
const STONE_TONES = [PALETTE.stone, PALETTE.stoneDark, PALETTE.stoneMossy, shadeColour(PALETTE.stone, 1.08)] as const;

/** An irregular block: the building brick of walls, cairns and rubble. */
export function sculptStoneBlock(sculptor: Sculptor, size: Vec3, options: PartOptions & { taper?: Vec2 } = {}): void {
  const { rng } = sculptor;
  sculptor.box(size, rng.pick(STONE_TONES), {
    wobble: Math.min(size[0], size[1], size[2]) * 0.14,
    taper: [rng.range(0.82, 0.97), rng.range(0.82, 0.97)],
    ...options,
  });
}

const rock: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const stones = [1, 3, 2, 4][variant]!;
  for (let index = 0; index < stones; index++) {
    const isMain = index === 0;
    const size = isMain ? rng.range(0.22, 0.3) : rng.range(0.09, 0.16);
    const angle = index * 2.3 + variant;
    const reach = isMain ? 0 : 0.32;
    sculptor.lump([size * rng.range(1, 1.3), size * 0.75, size], rng.pick(STONE_TONES), {
      at: [Math.cos(angle) * reach, size * 0.35, Math.sin(angle) * reach],
      turn: [0, rng.range(0, 6), 0],
      wobble: size * 0.17,
      topColour: rng.chance(0.5) ? PALETTE.stoneMossy : undefined,
    });
  }
};

const boulder: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const height = [0.62, 0.85, 0.5, 0.7][variant]!;
  sculptor.lump([0.62, height, 0.55], PALETTE.stone, {
    at: [0, height * 0.42, 0],
    turn: [rng.range(-0.2, 0.2), rng.range(0, 6), rng.range(-0.2, 0.2)],
    detail: 1, wobble: 0.085, mottle: 0.12, topColour: mixColours(PALETTE.stone, PALETTE.moss, 0.5),
  });
  sculptor.lump([0.32, 0.26, 0.28], PALETTE.stoneDark, { at: [0.52, 0.12, 0.28], topColour: PALETTE.stoneMossy });
  if (variant !== 2) sculptor.lump([0.2, 0.16, 0.2], PALETTE.stone, { at: [-0.48, 0.08, 0.4] });
  return { groundShade: 0.55, groundShadeHeight: 0.7 };
};

const standingStone: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const height = [2.1, 1.75, 2.45, 1.3][variant]!;
  const topRadius = variant === 3 ? 0.3 : 0.2;
  sculptor.within({ turn: [rng.range(-0.1, 0.1), rng.range(-0.3, 0.3), rng.range(-0.12, 0.12)] }, () => {
    sculptor.lathe([[0.4, -0.15], [0.42, height * 0.3], [0.36, height * 0.7], [topRadius, height]], 6, PALETTE.stone, {
      stretch: [1, 0.58], wobble: 0.06, mottle: 0.13, topColour: PALETTE.moss,
    });
    for (let patch = 0; patch < 3; patch++) {
      sculptor.lump([0.1, 0.13, 0.04], PALETTE.lichen, { at: [rng.range(-0.18, 0.18), rng.range(0.4, height * 0.75), 0.19] });
    }
  });
  for (let chock = 0; chock < 4; chock++) {
    const angle = chock * 1.6 + variant;
    sculptor.lump([0.15, 0.1, 0.13], PALETTE.stoneDark, {
      at: [Math.cos(angle) * 0.48, 0.04, Math.sin(angle) * 0.36], topColour: PALETTE.stoneMossy,
    });
  }
  return { groundShade: 0.6, groundShadeHeight: 0.8 };
};

/** Fieldstone, laid dry: three rough courses and upright coping stones, one tile long along x. */
const stoneWall: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isCollapsing = variant === 3;
  const isInBreach = (x: number): boolean => isCollapsing && x > -0.3 && x < 0.35;
  const courseHeights = [0.2, 0.17, 0.14];
  let courseBase = -0.05;
  courseHeights.forEach((courseHeight, course) => {
    const depth = 0.38 - course * 0.05;
    let x = -0.52;
    while (x < 0.46) {
      const width = Math.min(rng.range(0.2, 0.36), 0.54 - x);
      const isMissing = course === courseHeights.length - 1 && isInBreach(x);
      if (!isMissing) {
        sculptStoneBlock(sculptor, [width + 0.02, courseHeight + 0.03, depth], {
          at: [x + width / 2, courseBase, rng.range(-0.02, 0.02)],
          turn: [0, rng.range(-0.08, 0.08), rng.range(-0.05, 0.05)],
        });
      }
      x += width;
    }
    courseBase += courseHeight;
  });
  for (let coping = 0; coping < 6; coping++) {
    const x = -0.42 + coping * 0.17;
    if (isInBreach(x)) continue;
    sculptStoneBlock(sculptor, [0.12, rng.range(0.12, 0.17), 0.26], {
      at: [x, courseBase - 0.01, 0], turn: [0, rng.range(-0.1, 0.1), rng.range(-0.25, 0.05)], topColour: PALETTE.stoneMossy,
    });
  }
  if (isCollapsing) {
    for (let fallen = 0; fallen < 4; fallen++) {
      sculptStoneBlock(sculptor, [0.18, 0.12, 0.16], {
        at: [rng.range(-0.3, 0.3), -0.02, rng.range(0.25, 0.42)], turn: [0, rng.range(0, 3), rng.range(-0.3, 0.3)],
      });
    }
  }
  return { groundShade: 0.6, groundShadeHeight: 0.4 };
};

const ROUNDED_HEADSTONE: readonly Vec2[] = [[-0.2, 0], [0.2, 0], [0.2, 0.48], [0.13, 0.62], [0, 0.68], [-0.13, 0.62], [-0.2, 0.48]];
/** The winged-shoulder slate of old New England burying grounds. */
const SHOULDERED_HEADSTONE: readonly Vec2[] = [
  [-0.22, 0], [0.22, 0], [0.22, 0.5], [0.18, 0.58], [0.13, 0.55], [0.11, 0.68], [0, 0.76], [-0.11, 0.68], [-0.13, 0.55], [-0.18, 0.58], [-0.22, 0.5],
];

const gravestone: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const stone = [PALETTE.stone, PALETTE.stoneDark, shadeColour(PALETTE.stone, 1.12), PALETTE.stoneMossy][variant]!;
  sculptor.box([0.5, 0.09, 0.26], PALETTE.stoneDark, { wobble: 0.015, topColour: PALETTE.stoneMossy });
  const lean: Vec3 = [rng.range(-0.16, 0.08), rng.range(-0.1, 0.1), rng.range(-0.13, 0.13)];
  sculptor.within({ at: [0, 0.05, 0], turn: lean }, () => {
    switch (variant) {
      case 0:
      case 1:
        sculptor.extrude(variant === 0 ? ROUNDED_HEADSTONE : SHOULDERED_HEADSTONE, 0.1, stone, { wobble: 0.006 });
        for (let line = 0; line < 3; line++) {
          sculptor.box([0.22 - line * 0.05, 0.025, 0.012], shadeColour(stone, 0.55), { at: [0, 0.4 - line * 0.08, 0.05] });
        }
        break;
      case 2: // obelisk
        sculptor.box([0.32, 0.16, 0.26], stone);
        sculptor.box([0.2, 0.75, 0.18], stone, { at: [0, 0.16, 0], taper: [0.7, 0.7] });
        sculptor.box([0.14, 0.13, 0.126], stone, { at: [0, 0.91, 0], taper: [0.05, 0.05] });
        break;
      default: // snapped: the top half lies in the grass
        sculptor.extrude([[-0.2, 0], [0.2, 0], [0.2, 0.22], [0.05, 0.34], [-0.06, 0.26], [-0.2, 0.36]], 0.1, stone, { wobble: 0.006 });
    }
  });
  if (variant === 3) {
    sculptor.within({ at: [0.1, 0.06, 0.36], turn: [-1.45, 0, 0.4] }, () => {
      sculptor.extrude([[-0.2, 0.05], [0.2, 0], [0.2, 0.2], [0, 0.33], [-0.2, 0.2]], 0.09, stone);
    });
  }
  return { groundShade: 0.62, groundShadeHeight: 0.4 };
};

const crossGrave: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isStone = variant % 2 === 0;
  const colour = isStone ? PALETTE.stone : PALETTE.woodWeathered;
  const thickness = isStone ? 0.12 : 0.08;
  sculptor.lump([0.32, 0.1, 0.24], isStone ? PALETTE.stoneMossy : PALETTE.earthFresh);
  sculptor.within({ turn: [rng.range(-0.12, 0.12), rng.range(-0.15, 0.15), rng.range(-0.16, 0.16)] }, () => {
    const height = rng.range(0.8, 0.95);
    const armHeight = height * 0.64;
    sculptor.box([thickness, height, thickness * 0.8], colour, { wobble: 0.01, topColour: PALETTE.moss });
    sculptor.box([0.46, thickness, thickness * 0.75], colour, {
      at: [0, armHeight, isStone ? 0 : 0.03], turn: [0, 0, isStone ? 0 : rng.range(-0.14, 0.14)], wobble: 0.01, topColour: PALETTE.moss,
    });
    if (variant === 0) sculptStoneRing(sculptor, armHeight + thickness / 2, 0.16, colour);
    if (variant === 3) sculptor.strut([-0.12, height * 0.72, 0.05], [0.1, height * 0.62, 0.08], 0.03, 0.03, PALETTE.rope, { sides: 3 });
  });
  return { groundShade: 0.65, groundShadeHeight: 0.4 };
};

/** The ring of a ringed cross: short straight arcs in the x-y plane. */
function sculptStoneRing(sculptor: Sculptor, centreHeight: number, radius: number, colour: number): void {
  const arcs = 8;
  const pointAt = (index: number): Vec3 => {
    const angle = (index / arcs) * TAU;
    return [Math.cos(angle) * radius, centreHeight + Math.sin(angle) * radius, 0];
  };
  for (let arc = 0; arc < arcs; arc++) sculptor.strut(pointAt(arc), pointAt(arc + 1), 0.03, 0.03, colour);
}

const well: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const stonesPerCourse = 9;
  for (let course = 0; course < 3; course++) {
    for (let index = 0; index < stonesPerCourse; index++) {
      const angle = ((index + course * 0.5) / stonesPerCourse) * TAU;
      sculptStoneBlock(sculptor, [0.3, 0.19, 0.17], {
        at: [Math.cos(angle) * 0.4, course * 0.17 - 0.03, Math.sin(angle) * 0.4],
        turn: [0, -angle + Math.PI / 2 + rng.range(-0.06, 0.06), 0],
        topColour: course === 2 ? PALETTE.stoneMossy : undefined,
      });
    }
  }
  sculptor.tube(0.33, 0.33, 0.02, 9, PALETTE.monsterDark, { at: [0, 0.3, 0] });
  const hasRoof = variant !== 3;
  for (const side of [-1, 1]) {
    sculptor.box([0.08, hasRoof ? 1.15 : 0.85, 0.08], PALETTE.woodWeathered, { at: [side * 0.46, 0.3, 0], turn: [0, 0, side * 0.03], wobble: 0.01 });
  }
  sculptor.strut([-0.5, 1.0, 0], [0.5, 1.02, 0], 0.045, 0.045, PALETTE.woodDark, { sides: 6 });
  sculptor.strut([0.04, 1, 0], [0.04, 0.62, 0], 0.014, 0.014, PALETTE.rope, { sides: 3 });
  sculptor.tube(0.07, 0.1, 0.16, 6, PALETTE.woodPale, { at: [0.04, 0.48, 0] });
  if (hasRoof) sculptWellRoof(sculptor, variant);
  return { groundShade: 0.6, groundShadeHeight: 0.5 };
};

function sculptWellRoof(sculptor: Sculptor, variant: number): void {
  const colour = variant === 1 ? PALETTE.shingleGrey : PALETTE.roofSlate;
  const hasLostABoard = variant === 2;
  for (const side of [-1, 1]) {
    for (let board = 0; board < 4; board++) {
      if (hasLostABoard && side === 1 && board === 2) continue;
      const left = -0.61 + board * 0.305;
      const right = left + 0.3;
      sculptor.hexahedron(
        [[left, 1.28, side * 0.42], [right, 1.28, side * 0.42], [right, 1.66, 0], [left, 1.66, 0]],
        [[left, 1.33, side * 0.44], [right, 1.33, side * 0.44], [right, 1.72, 0], [left, 1.72, 0]],
        colour, { wobble: 0.012, mottle: 0.13 },
      );
    }
  }
}

export const STONE_SCULPTS = {
  rock, boulder, gravestone, well,
  standing_stone: standingStone,
  stone_wall: stoneWall,
  cross_grave: crossGrave,
} satisfies Record<string, PropSculpt>;
