/**
 * Things worth searching. Each stands on one tile with its opening side towards +Z,
 * and carries a small bright detail (a handle, a clasp, a dial) that says "touch me".
 */
import type { ContainerKind } from '../../world/types';
import { PALETTE } from '../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from './geometry';
import type { PropSculpt } from './props/propSculpt';
import { sculptLegs } from './props/furniture';
import { sculptCarTrunk } from './vehicles';

function sculptKnob(sculptor: Sculptor, at: Vec3, size = 0.022): void {
  sculptor.lump([size, size, size], PALETTE.brass, { at, surface: 'gloss' });
}

function sculptHandle(sculptor: Sculptor, at: Vec3, width: number): void {
  sculptor.box([width, 0.025, 0.03], PALETTE.brass, { at, surface: 'gloss' });
}

/** A plank box with corner battens: crates of any size. */
export function sculptCrate(sculptor: Sculptor, size: number, height: number, colour: number): void {
  const half = size / 2;
  sculptor.box([size * 0.96, height * 0.96, size * 0.96], shadeColour(colour, 0.72), { at: [0, 0.01, 0] });
  const boards = 3;
  for (let board = 0; board < boards; board++) {
    const y = (height * board) / boards + 0.012;
    const boardHeight = height / boards - 0.02;
    sculptor.box([size, boardHeight, size], shadeColour(colour, sculptor.rng.range(0.92, 1.1)), { at: [0, y, 0] });
    sculptor.box([size, 0.03, size / boards - 0.02], shadeColour(colour, sculptor.rng.range(0.92, 1.1)), { at: [0, height, -half + (size * (board + 0.5)) / boards] });
  }
  for (const x of [-half, half]) for (const z of [-half, half]) sculptor.box([0.07, height + 0.02, 0.07], shadeColour(colour, 0.85), { at: [x * 0.96, 0, z * 0.96] });
}

const cupboard: PropSculpt = (sculptor) => {
  const wood = PALETTE.woodWeathered;
  sculptor.box([0.8, 0.06, 0.42], shadeColour(wood, 0.7));
  sculptor.box([0.8, 0.58, 0.42], wood, { at: [0, 0.06, 0] });
  sculptor.box([0.88, 0.05, 0.48], PALETTE.woodPale, { at: [0, 0.64, 0] });
  for (const side of [-1, 1]) {
    sculptor.box([0.36, 0.48, 0.025], shadeColour(wood, 1.12), { at: [side * 0.19, 0.11, 0.215] });
    sculptor.box([0.24, 0.32, 0.012], shadeColour(wood, 0.85), { at: [side * 0.19, 0.19, 0.23] });
    sculptKnob(sculptor, [side * 0.045, 0.36, 0.245]);
  }
  // Open plate rack above
  sculptor.box([0.8, 0.6, 0.025], shadeColour(wood, 0.62), { at: [0, 0.69, -0.18] });
  for (const x of [-0.39, 0.39]) sculptor.box([0.035, 0.6, 0.2], wood, { at: [x, 0.69, -0.1] });
  for (const y of [0.94, 1.27]) sculptor.box([0.84, 0.035, 0.24], wood, { at: [0, y, -0.09] });
  for (let plate = 0; plate < 3; plate++) sculptor.tube(0.085, 0.085, 0.015, 8, PALETTE.salt, { at: [-0.24 + plate * 0.22, 1.07, -0.13], turn: [1.35, 0, 0] });
  for (let jar = 0; jar < 4; jar++) sculptor.tube(0.045, 0.045, sculptor.rng.range(0.1, 0.15), 6, sculptor.rng.pick([PALETTE.oak, PALETTE.crossRed, PALETTE.brass, PALETTE.hullBlue]), { at: [-0.27 + jar * 0.18, 0.69, -0.08], surface: 'gloss' });
};

const chest: PropSculpt = (sculptor) => {
  const wood = PALETTE.woodDark;
  sculptor.box([0.76, 0.3, 0.46], wood, { at: [0, 0.03, 0] });
  // Barrelled lid
  sculptor.within({ at: [0, 0.33, 0], turn: [0, Math.PI / 2, 0] }, () => {
    sculptor.extrude([[-0.24, 0], [0.24, 0], [0.22, 0.09], [0.12, 0.16], [-0.12, 0.16], [-0.22, 0.09]], 0.78, shadeColour(wood, 1.2), { mottle: 0.09 });
    for (const along of [-0.28, 0.28]) sculptor.extrude([[-0.25, -0.3], [0.25, -0.3], [0.25, 0], [0.23, 0.1], [0.125, 0.175], [-0.125, 0.175], [-0.23, 0.1], [-0.25, 0]], 0.06, PALETTE.metalRust, { at: [0, 0, along], surface: 'gloss' });
  });
  sculptor.box([0.13, 0.13, 0.03], PALETTE.brass, { at: [0, 0.25, 0.24], surface: 'gloss' });
  sculptor.box([0.025, 0.05, 0.012], PALETTE.monsterDark, { at: [0, 0.28, 0.257] });
};

const crate: PropSculpt = (sculptor) => {
  sculptCrate(sculptor, 0.62, 0.5, PALETTE.woodPale);
  sculptor.box([0.26, 0.12, 0.012], PALETTE.woodDark, { at: [0.03, 0.2, 0.315], turn: [0, 0, 0.05] }); // stencil
  sculptor.within({ at: [-0.02, 0.53, 0.02], turn: [0, 0.35, 0.05] }, () => sculptor.box([0.58, 0.03, 0.17], shadeColour(PALETTE.woodPale, 1.1))); // prised-up lid board
};

const barrel: PropSculpt = (sculptor) => {
  sculptor.lathe([[0.23, 0], [0.29, 0.2], [0.3, 0.36], [0.29, 0.52], [0.23, 0.72]], 10, PALETTE.woodWeathered, { mottle: 0.16 });
  for (const [height, radius] of [[0.1, 0.268], [0.24, 0.302], [0.46, 0.303], [0.6, 0.272]] as const) sculptor.tube(radius, radius, 0.045, 10, PALETTE.metalRust, { at: [0, height, 0], surface: 'gloss' });
  sculptor.tube(0.2, 0.2, 0.012, 10, PALETTE.woodPale, { at: [0, 0.715, 0] });
  sculptor.tube(0.035, 0.035, 0.03, 6, PALETTE.brass, { at: [0, 0.36, 0.29], turn: [Math.PI / 2, 0, 0], surface: 'gloss' });
};

const locker: PropSculpt = (sculptor) => {
  const steel = mixColours(PALETTE.metalPale, PALETTE.hullBlue, 0.4);
  sculptor.box([0.8, 1.35, 0.42], steel, { surface: 'gloss' });
  for (const side of [-1, 1]) {
    const isAjar = side === 1;
    const hinge = side * 0.385;
    sculptor.within({ at: [hinge, 0.05, 0.22], turn: [0, isAjar ? 0.35 : 0, 0] }, () => {
      sculptor.box([0.365, 1.25, 0.025], shadeColour(steel, 1.12), { at: [-side * 0.19, 0, 0], surface: 'gloss' });
      for (let slot = 0; slot < 4; slot++) sculptor.box([0.2, 0.02, 0.012], PALETTE.monsterDark, { at: [-side * 0.19, 0.98 + slot * 0.055, 0.014] });
      sculptHandle(sculptor, [-side * 0.32, 0.62, 0.025], 0.03);
      sculptor.box([0.12, 0.06, 0.01], PALETTE.paper, { at: [-side * 0.19, 0.84, 0.015] });
    });
  }
  sculptor.box([0.16, 0.3, 0.012], PALETTE.metalRust, { at: [-0.3, 0.06, 0.24] });
};

/** Shared by the ordinary desk and the uncle's: pedestal drawers either side of a knee-hole. */
export function sculptDesk(sculptor: Sculptor, width: number, wood: number): void {
  const depth = 0.52;
  const height = 0.46;
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.17);
    sculptor.box([0.32, height, depth], wood, { at: [x, 0, 0] });
    for (let drawer = 0; drawer < 3; drawer++) {
      sculptor.box([0.26, 0.12, 0.025], shadeColour(wood, 1.18), { at: [x, 0.04 + drawer * 0.14, depth / 2] });
      sculptHandle(sculptor, [x, 0.095 + drawer * 0.14, depth / 2 + 0.022], 0.08);
    }
  }
  sculptor.box([width - 0.6, 0.12, 0.03], wood, { at: [0, height - 0.12, -depth / 2 + 0.03] });
  sculptor.box([width + 0.06, 0.05, depth + 0.08], shadeColour(wood, 1.1), { at: [0, height, 0] });
}

const desk: PropSculpt = (sculptor) => {
  sculptDesk(sculptor, 0.94, PALETTE.woodWeathered);
  sculptor.box([0.26, 0.012, 0.2], PALETTE.paper, { at: [-0.1, 0.51, 0.05], turn: [0, 0.2, 0] });
  // Typewriter
  sculptor.box([0.26, 0.09, 0.2], PALETTE.metalDark, { at: [0.22, 0.51, -0.05], taper: [0.9, 0.6], surface: 'gloss' });
  sculptor.strut([0.07, 0.61, -0.09], [0.37, 0.61, -0.09], 0.025, 0.025, PALETTE.soot, { sides: 6 });
  sculptor.box([0.16, 0.14, 0.008], PALETTE.paper, { at: [0.22, 0.61, -0.1], turn: [-0.15, 0, 0] });
};

const medicineCabinet: PropSculpt = (sculptor) => {
  const white = PALETTE.clapboardWhite;
  sculptLegs(sculptor, 0.27, 0.14, 0.34, 0.04, PALETTE.metalPale);
  sculptor.box([0.64, 0.82, 0.36], white, { at: [0, 0.32, 0], surface: 'gloss', mottle: 0.05 });
  for (const side of [-1, 1]) {
    sculptor.box([0.29, 0.74, 0.02], shadeColour(white, 1.08), { at: [side * 0.155, 0.36, 0.185], surface: 'gloss' });
    sculptHandle(sculptor, [side * 0.035, 0.62, 0.205], 0.022);
  }
  sculptor.box([0.09, 0.27, 0.012], PALETTE.crossRed, { at: [0, 0.77, 0.2] });
  sculptor.box([0.27, 0.09, 0.012], PALETTE.crossRed, { at: [0, 0.86, 0.202] });
  for (let bottle = 0; bottle < 4; bottle++) sculptor.tube(0.035, 0.03, sculptor.rng.range(0.08, 0.14), 6, [PALETTE.metalRust, PALETTE.hullBlue, PALETTE.salt, PALETTE.oak][bottle]!, { at: [-0.2 + bottle * 0.13, 1.14, 0.02], surface: 'gloss' });
};

const toolboxBench: PropSculpt = (sculptor) => {
  sculptLegs(sculptor, 0.42, 0.18, 0.5, 0.08, PALETTE.woodDark);
  sculptor.box([0.96, 0.07, 0.5], PALETTE.woodWeathered, { at: [0, 0.5, 0], wobble: 0.01 });
  sculptor.box([0.84, 0.03, 0.38], PALETTE.woodDark, { at: [0, 0.16, 0] });
  // The toolbox itself, red and unmistakable
  sculptor.box([0.4, 0.17, 0.2], PALETTE.lighthouseRed, { at: [-0.18, 0.57, 0.03], surface: 'gloss' });
  sculptor.box([0.42, 0.06, 0.22], shadeColour(PALETTE.lighthouseRed, 1.15), { at: [-0.18, 0.74, 0.03], taper: [0.95, 0.55], surface: 'gloss' });
  sculptor.limb([[-0.3, 0.79, 0.03], [-0.28, 0.86, 0.03], [-0.08, 0.86, 0.03], [-0.06, 0.79, 0.03]], 0.014, 0.014, PALETTE.metalPale, { surface: 'gloss' });
  sculptor.box([0.05, 0.05, 0.02], PALETTE.brass, { at: [-0.18, 0.7, 0.14], surface: 'gloss' });
  // Vice, saw, and a paint tin below
  sculptor.box([0.13, 0.12, 0.09], PALETTE.metalDark, { at: [0.33, 0.57, 0.14], surface: 'gloss' });
  sculptor.strut([0.33, 0.63, 0.14], [0.33, 0.63, 0.32], 0.018, 0.018, PALETTE.metalPale, { surface: 'gloss' });
  sculptor.sheet([[0.08, 0.585, -0.14], [0.42, 0.585, -0.08], [0.4, 0.585, -0.17]], PALETTE.metalPale);
  sculptor.tube(0.08, 0.08, 0.15, 8, PALETTE.metalPale, { at: [0.2, 0.19, 0], surface: 'gloss' });
};

const carTrunk: PropSculpt = (sculptor) => sculptCarTrunk(sculptor);

/** Someone laid a blanket over them. A shoe and a hand show; nothing more needs to. */
const corpse: PropSculpt = (sculptor) => {
  const blanket = PALETTE.cloth[0];
  sculptor.within({ turn: [0, 0.35, 0] }, () => {
    sculptor.lump([0.15, 0.13, 0.15], blanket, { at: [-0.02, 0.1, -0.46], detail: 1, wobble: 0.012 });
    sculptor.lump([0.27, 0.15, 0.3], blanket, { at: [0, 0.09, -0.14], detail: 1, wobble: 0.02 });
    sculptor.lump([0.2, 0.11, 0.3], shadeColour(blanket, 0.93), { at: [0.03, 0.07, 0.18], detail: 1, wobble: 0.018 });
    sculptor.lump([0.15, 0.09, 0.2], shadeColour(blanket, 0.88), { at: [0.1, 0.06, 0.42], wobble: 0.015 });
    for (const [x, z, turn] of [[-0.03, 0.58, 0.3], [0.14, 0.62, -0.5]] as const) sculptor.box([0.08, 0.13, 0.08], PALETTE.woodDark, { at: [x, 0, z], turn: [-0.35, 0, turn], taper: [0.8, 0.6] });
    sculptor.limb([[-0.22, 0.07, -0.16], [-0.38, 0.05, -0.05], [-0.46, 0.03, 0.06]], 0.045, 0.03, PALETTE.funeralSuit, { sides: 5 });
    sculptor.lump([0.045, 0.02, 0.055], PALETTE.skin[4], { at: [-0.48, 0.025, 0.11] });
    // The hem of the blanket, spread on the ground
    sculptor.lathe([[0.36, -0.02], [0.33, 0.025]], 9, shadeColour(blanket, 0.8), { stretch: [0.85, 1.6], wobble: 0.025 });
  });
  sculptor.box([0.24, 0.12, 0.17], PALETTE.woodPale, { at: [0.42, 0, 0.1], turn: [0, 0.5, 0], wobble: 0.01 }); // satchel, still buckled
  sculptor.box([0.05, 0.05, 0.02], PALETTE.brass, { at: [0.46, 0.05, 0.19], turn: [0, 0.5, 0], surface: 'gloss' });
  return { groundShade: 0.75, groundShadeHeight: 0.15 };
};

const washedUpDebris: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  for (let spar = 0; spar < 5; spar++) {
    const angle = 0.4 + spar * 0.55;
    const half = rng.range(0.3, 0.5);
    sculptor.strut([-Math.cos(angle) * half, 0.03, -Math.sin(angle) * half], [Math.cos(angle) * half, rng.range(0.05, 0.22), Math.sin(angle) * half], 0.055, 0.035, rng.pick([PALETTE.deadWood, PALETTE.woodPale]), { sides: 5 });
  }
  sculptor.within({ at: [0.1, 0.02, 0.06], turn: [0.22, 0.4, -0.25] }, () => sculptCrate(sculptor, 0.4, 0.3, PALETTE.woodWeathered));
  sculptor.lathe([[0.1, 0], [0.13, 0.15], [0.1, 0.3]], 7, PALETTE.metalRust, { at: [-0.28, 0.1, 0.22], turn: [1.4, 0, 0.6] });
  for (let weed = 0; weed < 5; weed++) sculptor.lump([0.17, 0.05, 0.12], PALETTE.seaweed, { at: [rng.range(-0.4, 0.4), 0.04 + (weed % 2) * 0.12, rng.range(-0.35, 0.4)], wobble: 0.03 });
  sculptor.lump([0.07, 0.07, 0.07], PALETTE.oakAutumn, { at: [0.38, 0.07, 0.33], surface: 'gloss' }); // net float
};

/** A tide-worn bowl holding whitish gold of unsettling marine design. */
const offeringBowl: PropSculpt = (sculptor) => {
  sculptor.lathe([[0.27, 0], [0.24, 0.08], [0.13, 0.14], [0.12, 0.34], [0.2, 0.42]], 8, PALETTE.stoneDark, { wobble: 0.01, topColour: PALETTE.stoneMossy });
  const bowl = mixColours(PALETTE.deepOneScale, PALETTE.stone, 0.4);
  const sides = 10;
  const ring = (radius: number, y: number): Vec3[] => Array.from({ length: sides }, (_, index): Vec3 => [Math.cos((index / sides) * Math.PI * 2) * radius, y, Math.sin((index / sides) * Math.PI * 2) * radius]);
  const [outerLow, outerHigh, innerHigh, innerLow] = [ring(0.14, 0.42), ring(0.36, 0.6), ring(0.31, 0.6), ring(0.2, 0.52)];
  for (let index = 0; index < sides; index++) {
    const next = (index + 1) % sides;
    sculptor.facet([outerLow[index]!, outerHigh[index]!, outerHigh[next]!, outerLow[next]!], bowl);
    sculptor.facet([outerHigh[index]!, innerHigh[index]!, innerHigh[next]!, outerHigh[next]!], shadeColour(bowl, 1.25));
    sculptor.facet([innerHigh[index]!, innerLow[index]!, innerLow[next]!, innerHigh[next]!], shadeColour(bowl, 0.6));
  }
  sculptor.facet([...innerLow].reverse(), PALETTE.monsterDark);
  // Armlet, tiara and loose beads
  sculptInnsmouthTiara(sculptor, [0.02, 0.54, 0.02], 0.13, [-0.35, 0.4, 0.1]);
  for (let bead = 0; bead < 6; bead++) {
    const angle = bead * 1.05;
    sculptor.lump([0.028, 0.022, 0.028], PALETTE.innsmouthGold, { at: [Math.cos(angle) * 0.17, 0.54, Math.sin(angle) * 0.17], surface: 'gloss' });
  }
  return { groundShade: 0.6 };
};

/** The tall-fronted, oddly elliptical tiara of the Order, as if made for a head not quite human. */
export function sculptInnsmouthTiara(sculptor: Sculptor, at: Vec3, radius: number, turn: Vec3 = [0, 0, 0]): void {
  const points = 10;
  sculptor.within({ at, turn }, () => {
    for (let index = 0; index < points; index++) {
      const edge = (offset: number, y: number, flare: number): Vec3 => {
        const angle = ((index + offset) / points) * Math.PI * 2;
        return [Math.sin(angle) * radius * flare * 0.85, y, Math.cos(angle) * radius * flare * 1.1];
      };
      const frontness = 0.5 + 0.5 * Math.cos(((index + 0.5) / points) * Math.PI * 2);
      const height = radius * (0.45 + frontness * 0.95);
      const peak = height * (index % 2 === 0 ? 1.25 : 0.95);
      sculptor.sheet([edge(0, 0, 1), edge(1, 0, 1), edge(1, height * 0.75, 1.1), edge(0.5, peak, 1.16), edge(0, height * 0.75, 1.1)], PALETTE.innsmouthGold, { surface: 'gloss', mottle: 0.16 });
    }
  });
}

const safe: PropSculpt = (sculptor) => {
  const steel = mixColours(PALETTE.metalDark, PALETTE.pine, 0.3);
  for (const x of [-0.24, 0.24]) for (const z of [-0.2, 0.2]) sculptor.tube(0.045, 0.045, 0.06, 6, PALETTE.metalDark, { at: [x, 0, z] });
  sculptor.box([0.64, 0.68, 0.56], steel, { at: [0, 0.05, 0], surface: 'gloss', mottle: 0.05 });
  sculptor.box([0.52, 0.56, 0.05], shadeColour(steel, 1.3), { at: [0, 0.11, 0.275], surface: 'gloss' });
  sculptor.box([0.56, 0.025, 0.02], PALETTE.brass, { at: [0, 0.68, 0.285], surface: 'gloss' });
  sculptor.tube(0.085, 0.075, 0.04, 10, PALETTE.brass, { at: [-0.07, 0.42, 0.295], turn: [Math.PI / 2, 0, 0], surface: 'gloss' });
  sculptor.tube(0.04, 0.03, 0.05, 6, PALETTE.metalDark, { at: [-0.07, 0.42, 0.32], turn: [Math.PI / 2, 0, 0], surface: 'gloss' });
  for (let spoke = 0; spoke < 3; spoke++) {
    const angle = (spoke / 3) * Math.PI;
    sculptor.strut([0.13 - Math.cos(angle) * 0.07, 0.3 - Math.sin(angle) * 0.07, 0.33], [0.13 + Math.cos(angle) * 0.07, 0.3 + Math.sin(angle) * 0.07, 0.33], 0.012, 0.012, PALETTE.metalPale, { surface: 'gloss' });
  }
  for (const y of [0.2, 0.55]) sculptor.tube(0.025, 0.025, 0.1, 6, PALETTE.metalPale, { at: [0.27, y, 0.3], surface: 'gloss' });
};

export const CONTAINER_SCULPTS: Record<ContainerKind, PropSculpt> = {
  cupboard, chest, crate, barrel, locker, desk, corpse, safe,
  medicine_cabinet: medicineCabinet,
  toolbox_bench: toolboxBench,
  car_trunk: carTrunk,
  washed_up_debris: washedUpDebris,
  offering_bowl: offeringBowl,
};
