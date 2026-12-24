/** What the survivors build around the family home. Each fills a 2x2-tile plot, centred on the origin. */
import type { StructureKind } from '../../content/ids';
import { PALETTE } from '../palette';
import { sculptCrate } from './containers';
import { FLAT_ON_GROUND } from './devices';
import { mixColours, shadeColour, type Vec2, type Vec3 } from './geometry';
import type { PropSculpt } from './props/propSculpt';
import { sculptLegs } from './props/furniture';
import { sculptFireRing } from './props/manmade';
import { sculptCandle } from './props/uncanny';
import { ELDER_SIGN, sculptSign } from './signs';

const TAU = Math.PI * 2;

/** Sharpened stakes, crossed timbers, doors off their hinges, barbed wire. */
const barricades: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const sculptHurdle = (length: number): void => {
    const trestles = 3;
    for (let index = 0; index < trestles; index++) {
      const x = -length / 2 + (length * (index + 0.5)) / trestles;
      sculptor.strut([x, 0, -0.26], [x + 0.05, 0.92, 0.2], 0.05, 0.04, PALETTE.woodDark);
      sculptor.strut([x, 0, 0.26], [x - 0.04, 0.88, -0.2], 0.05, 0.04, PALETTE.woodDark);
    }
    sculptor.strut([-length / 2 - 0.08, 0.6, 0], [length / 2 + 0.08, 0.63, 0], 0.055, 0.05, PALETTE.woodWeathered);
    const stakes = Math.round(length / 0.26);
    for (let stake = 0; stake < stakes; stake++) {
      const x = -length / 2 + (length * (stake + 0.5)) / stakes;
      const tip: Vec3 = [x + rng.range(-0.05, 0.05), rng.range(0.78, 0.95), 0.52];
      const base: Vec3 = [x, 0.08, -0.12];
      const neck: Vec3 = [base[0] + (tip[0] - base[0]) * 0.8, base[1] + (tip[1] - base[1]) * 0.8, base[2] + (tip[2] - base[2]) * 0.8];
      sculptor.strut(base, neck, 0.045, 0.04, PALETTE.woodWeathered, { sides: 5 });
      sculptor.strut(neck, tip, 0.04, 0.003, PALETTE.woodPale, { sides: 5 });
    }
  };
  sculptor.within({ at: [0, 0, 0.42] }, () => sculptHurdle(1.75));
  sculptor.within({ at: [-0.62, 0, -0.42], turn: [0, -1.45, 0] }, () => sculptHurdle(0.95));
  // A door and planks braced against the right side
  sculptor.within({ at: [0.72, 0, -0.35], turn: [0, 1.35, 0] }, () => {
    sculptor.box([0.62, 1.0, 0.06], PALETTE.pine, { turn: [-0.25, 0, 0.04] });
    for (const y of [0.3, 0.62]) sculptor.box([0.86, 0.1, 0.035], PALETTE.woodPale, { at: [0, y, 0.07 - y * 0.25], turn: [-0.25, 0, y * 0.3 - 0.12] });
    sculptor.strut([-0.1, 0, -0.55], [-0.05, 0.7, -0.18], 0.04, 0.04, PALETTE.woodDark);
  });
  // Sandbags
  for (let bag = 0; bag < 5; bag++) sculptor.lump([0.19, 0.09, 0.12], PALETTE.canvas, { at: [-0.2 + (bag % 3) * 0.32 + (bag > 2 ? 0.16 : 0), 0.08 + (bag > 2 ? 0.14 : 0), 0.02], wobble: 0.012 });
  return { groundShade: 0.6 };
};

/** The first thing built: a proper fire, a pot over it, somewhere to sit. */
const campfire: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  sculptor.tube(0.4, 0.34, 0.05, 9, PALETTE.ash, { mottle: 0.2 });
  sculptFireRing(sculptor, 0.44, 11);
  for (let log = 0; log < 5; log++) {
    const angle = (log / 5) * TAU;
    sculptor.strut([Math.cos(angle) * 0.3, 0.05, Math.sin(angle) * 0.3], [-Math.cos(angle) * 0.05, 0.26, -Math.sin(angle) * 0.05], 0.05, 0.035, PALETTE.soot, { sides: 5 });
  }
  sculptor.lump([0.2, 0.06, 0.2], PALETTE.ember, { at: [0, 0.06, 0], surface: 'ember', wobble: 0.03 });
  for (let flame = 0; flame < 6; flame++) {
    const angle = flame * 1.9;
    const reach = flame === 0 ? 0 : 0.1;
    const height = flame === 0 ? 0.48 : rng.range(0.2, 0.34);
    sculptor.lathe([[0.03, 0], [0.075, height * 0.3], [0, height]], 4, PALETTE.ember, {
      at: [Math.cos(angle) * reach, 0.08, Math.sin(angle) * reach], turn: [rng.range(-0.15, 0.15), angle, rng.range(-0.15, 0.15)], surface: flame % 2 === 0 ? 'glow' : 'ember',
    });
  }
  // Tripod and pot
  const apex: Vec3 = [0, 1.18, 0];
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * TAU + 0.5;
    sculptor.strut([Math.cos(angle) * 0.58, 0, Math.sin(angle) * 0.58], [-Math.cos(angle) * 0.05, 1.24, -Math.sin(angle) * 0.05], 0.028, 0.022, PALETTE.woodDark);
  }
  sculptor.strut(apex, [0, 0.82, 0], 0.01, 0.01, PALETTE.metalDark, { sides: 3 });
  sculptor.lathe([[0.1, 0], [0.16, 0.07], [0.15, 0.18], [0.17, 0.2]], 8, PALETTE.metalDark, { at: [0, 0.62, 0], surface: 'gloss' });
  // Log seats and firewood
  for (const [x, z, turn] of [[-0.78, 0.1, 1.35], [0.3, 0.8, 0.2]] as const) {
    sculptor.within({ at: [x, 0.11, z], turn: [0, turn, 0] }, () => {
      sculptor.strut([-0.36, 0, 0], [0.36, 0, 0], 0.13, 0.125, PALETTE.woodWeathered, { sides: 7 });
      for (const end of [-1, 1]) sculptor.strut([end * 0.355, 0, 0], [end * 0.365, 0, 0], 0.1, 0.1, PALETTE.woodPale, { sides: 7 });
    });
  }
  for (let log = 0; log < 5; log++) sculptor.strut([0.58 + (log % 3) * 0.13, 0.06 + Math.floor(log / 3) * 0.1, -0.85], [0.58 + (log % 3) * 0.13, 0.06 + Math.floor(log / 3) * 0.1, -0.45], 0.06, 0.055, PALETTE.deadWood, { sides: 5 });
};

const workbench: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  sculptLegs(sculptor, 0.72, 0.26, 0.52, 0.11, PALETTE.woodDark);
  for (let plank = 0; plank < 4; plank++) sculptor.box([1.65, 0.08, 0.17], shadeColour(PALETTE.woodPale, rng.range(0.85, 1.05)), { at: [0, 0.52, -0.27 + plank * 0.18], wobble: 0.006 });
  sculptor.box([1.4, 0.04, 0.5], PALETTE.woodDark, { at: [0, 0.16, 0] });
  // Tool board behind
  for (const x of [-0.76, 0.76]) sculptor.box([0.08, 1.35, 0.08], PALETTE.woodDark, { at: [x, 0, -0.4] });
  for (let board = 0; board < 4; board++) sculptor.box([1.62, 0.17, 0.03], shadeColour(PALETTE.woodWeathered, rng.range(0.85, 1.1)), { at: [0, 0.62 + board * 0.18, -0.37] });
  const steel = { surface: 'gloss' } as const;
  sculptor.sheet([[-0.65, 1.1, -0.34], [-0.3, 1.15, -0.34], [-0.3, 0.98, -0.34], [-0.65, 1.04, -0.34]], PALETTE.metalPale, steel); // saw
  sculptor.box([0.1, 0.16, 0.03], PALETTE.woodDark, { at: [-0.26, 0.98, -0.33] });
  sculptor.box([0.03, 0.34, 0.03], PALETTE.woodPale, { at: [-0.08, 0.85, -0.33] }); // hammer
  sculptor.box([0.15, 0.06, 0.05], PALETTE.metalDark, { at: [-0.08, 1.16, -0.33], ...steel });
  for (let tool = 0; tool < 4; tool++) sculptor.box([0.025, 0.2 + (tool % 2) * 0.06, 0.02], tool % 2 ? PALETTE.metalPale : PALETTE.lighthouseRed, { at: [0.12 + tool * 0.1, 0.92, -0.34], ...steel });
  // Vice, work in progress, grindstone
  sculptor.box([0.2, 0.16, 0.12], PALETTE.metalDark, { at: [-0.6, 0.6, 0.2], ...steel });
  sculptor.strut([-0.6, 0.68, 0.24], [-0.6, 0.68, 0.46], 0.022, 0.022, PALETTE.metalPale, steel);
  sculptor.strut([-0.7, 0.68, 0.45], [-0.5, 0.68, 0.45], 0.013, 0.013, PALETTE.metalPale, steel);
  sculptor.box([0.6, 0.05, 0.12], PALETTE.woodWeathered, { at: [0.08, 0.6, 0.06], turn: [0, 0.25, 0] });
  for (let curl = 0; curl < 6; curl++) sculptor.lump([0.035, 0.015, 0.03], PALETTE.woodPale, { at: [rng.range(-0.3, 0.5), 0.61, rng.range(-0.1, 0.25)] });
  sculptor.strut([0.62, 0.78, 0.06], [0.7, 0.78, 0.06], 0.15, 0.15, PALETTE.stone, { sides: 10 });
  sculptor.box([0.2, 0.1, 0.22], PALETTE.woodDark, { at: [0.66, 0.6, 0.06] });
  sculptor.within({ at: [0.42, 0.2, 0.02] }, () => sculptCrate(sculptor, 0.34, 0.2, PALETTE.woodWeathered));
  sculptor.tube(0.1, 0.1, 0.2, 8, PALETTE.lighthouseRed, { at: [-0.35, 0.2, 0], ...steel });
  // Sawhorse in front
  for (const x of [-0.35, 0.35]) for (const z of [0.6, 0.86]) sculptor.strut([x, 0, z], [x * 0.95, 0.36, 0.73], 0.03, 0.03, PALETTE.woodDark);
  sculptor.box([0.95, 0.07, 0.09], PALETTE.woodWeathered, { at: [0, 0.34, 0.73] });
};

const storage: PropSculpt = (sculptor) => {
  const wood = PALETTE.woodWeathered;
  // Lean-to over shelves and stacked crates
  for (const [x, z, height] of [[-0.85, -0.8, 1.55], [0.85, -0.8, 1.55], [-0.85, 0.55, 1.15], [0.85, 0.55, 1.15]] as const) sculptor.box([0.09, height, 0.09], PALETTE.woodDark, { at: [x, 0, z], wobble: 0.008 });
  for (let sheet = 0; sheet < 7; sheet++) {
    const left = -1.0 + sheet * 0.286;
    const colour = mixColours(PALETTE.metalPale, PALETTE.metalRust, sculptor.rng.range(0.2, 0.7));
    sculptor.hexahedron(
      [[left, 1.55, -0.95], [left + 0.28, 1.55, -0.95], [left + 0.28, 1.1, 0.75], [left, 1.1, 0.75]],
      [[left, 1.59, -0.95], [left + 0.28, 1.58, -0.95], [left + 0.28, 1.13, 0.75], [left, 1.15, 0.75]], colour,
    );
  }
  for (let board = 0; board < 6; board++) sculptor.box([1.7, 0.2, 0.035], shadeColour(wood, sculptor.rng.range(0.82, 1.08)), { at: [0, 0.05 + board * 0.23, -0.84], turn: [0, 0, sculptor.rng.range(-0.01, 0.01)] });
  sculptor.within({ at: [-0.5, 0, -0.42] }, () => sculptCrate(sculptor, 0.56, 0.46, PALETTE.woodPale));
  sculptor.within({ at: [-0.46, 0.5, -0.46], turn: [0, 0.2, 0] }, () => sculptCrate(sculptor, 0.42, 0.34, wood));
  sculptor.within({ at: [0.18, 0, -0.45], turn: [0, -0.1, 0] }, () => sculptCrate(sculptor, 0.5, 0.4, wood));
  sculptor.lathe([[0.18, 0], [0.23, 0.28], [0.18, 0.56]], 9, PALETTE.woodDark, { at: [0.62, 0, -0.4], mottle: 0.14 });
  for (const y of [0.12, 0.4]) sculptor.tube(0.222, 0.222, 0.035, 9, PALETTE.metalRust, { at: [0.62, y, -0.4] });
  for (let sack = 0; sack < 4; sack++) sculptor.lump([0.17, 0.15, 0.13], sack % 2 ? PALETTE.linen : PALETTE.canvas, { at: [-0.62 + sack * 0.26, 0.12, 0.2 + (sack % 2) * 0.1], wobble: 0.018 });
  for (let tin = 0; tin < 5; tin++) sculptor.tube(0.05, 0.05, 0.11, 7, [PALETTE.crossRed, PALETTE.hullBlue, PALETTE.metalPale][tin % 3]!, { at: [0.05 + (tin % 3) * 0.11, 0.43 + Math.floor(tin / 3) * 0.11, -0.42], surface: 'gloss' });
  // Hinged ledger box at the front
  sculptor.box([0.5, 0.26, 0.3], PALETTE.woodDark, { at: [0.52, 0, 0.35] });
  sculptor.box([0.09, 0.09, 0.02], PALETTE.brass, { at: [0.52, 0.16, 0.505], surface: 'gloss' });
};

/** Two double bunks under a tarpaulin roof. */
const bunks: PropSculpt = (sculptor) => {
  const blankets = [PALETTE.cloth[0], PALETTE.cloth[5], PALETTE.cloth[2], PALETTE.linen];
  [-0.55, 0.55].forEach((x, column) => {
    for (const dx of [-0.36, 0.36]) for (const z of [-0.82, 0.82]) sculptor.box([0.08, 1.15, 0.08], PALETTE.woodDark, { at: [x + dx, 0, z], wobble: 0.006 });
    [0.2, 0.74].forEach((height, tier) => {
      const blanket = blankets[column * 2 + tier]!;
      sculptor.box([0.76, 0.07, 1.68], PALETTE.woodWeathered, { at: [x, height, 0] });
      sculptor.box([0.68, 0.09, 1.56], PALETTE.linen, { at: [x, height + 0.07, 0], wobble: 0.01 });
      sculptor.box([0.72, 0.07, 1.02], blanket, { at: [x, height + 0.13, 0.26], wobble: 0.018, mottle: 0.1 });
      sculptor.box([0.46, 0.09, 0.24], PALETTE.salt, { at: [x, height + 0.15, -0.6], wobble: 0.012, taper: [0.85, 0.8] });
    });
    for (let rung = 0; rung < 3; rung++) sculptor.box([0.3, 0.035, 0.035], PALETTE.woodPale, { at: [x, 0.32 + rung * 0.2, 0.86] });
    for (const dx of [-0.15, 0.15]) sculptor.box([0.035, 0.82, 0.035], PALETTE.woodPale, { at: [x + dx, 0, 0.86] });
  });
  sculptor.box([0.24, 0.2, 0.34], PALETTE.woodDark, { at: [0, 0, 0.55] });
  sculptor.tube(0.04, 0.045, 0.12, 5, PALETTE.lamplight, { at: [0, 0.22, 0.55], surface: 'glow' });
  sculptor.cone(0.06, 0.05, 5, PALETTE.metalDark, { at: [0, 0.34, 0.55] });
};

const garden: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  for (const z of [-0.88, 0.88]) sculptor.box([1.84, 0.2, 0.08], PALETTE.woodWeathered, { at: [0, 0, z], wobble: 0.01 });
  for (const x of [-0.88, 0.88]) sculptor.box([0.08, 0.2, 1.84], PALETTE.woodWeathered, { at: [x, 0, 0], wobble: 0.01 });
  sculptor.box([1.7, 0.12, 1.7], PALETTE.earthFresh, { mottle: 0.1 });
  for (let row = 0; row < 4; row++) {
    const x = -0.6 + row * 0.4;
    sculptor.within({ at: [x, 0.1, 0] }, () => sculptor.extrude([[-0.15, 0], [0.15, 0], [0.05, 0.1], [-0.05, 0.1]], 1.6, shadeColour(PALETTE.earthFresh, 1.18), { wobble: 0.015, mottle: 0.1 }));
    for (let plant = 0; plant < 5; plant++) {
      const z = -0.64 + plant * 0.32 + rng.range(-0.03, 0.03);
      if (row === 0) { // cabbages
        sculptor.lump([0.11, 0.09, 0.11], mixColours(PALETTE.lichen, PALETTE.oak, 0.35), { at: [x, 0.25, z], wobble: 0.02, mottle: 0.15 });
      } else if (row === 1) { // leeks
        for (let leaf = 0; leaf < 4; leaf++) {
          const angle = leaf * 1.6 + plant;
          sculptor.sheet([[x - 0.015, 0.18, z], [x + 0.015, 0.18, z], [x + Math.cos(angle) * 0.09, 0.44, z + Math.sin(angle) * 0.09]], PALETTE.bush);
        }
      } else if (row === 2) { // beans on canes
        if (plant % 2 === 1) continue;
        for (const side of [-1, 1]) sculptor.strut([x + side * 0.11, 0.1, z], [x - side * 0.02, 0.85, z], 0.014, 0.012, PALETTE.woodPale, { sides: 3 });
        for (let leaf = 0; leaf < 4; leaf++) sculptor.lump([0.075, 0.06, 0.065], PALETTE.bush, { at: [x + rng.range(-0.06, 0.06), 0.28 + leaf * 0.14, z + rng.range(-0.05, 0.05)] });
      } else { // medicinal herbs
        sculptor.lump([0.09, 0.08, 0.09], PALETTE.oak, { at: [x, 0.24, z], wobble: 0.02 });
        for (let flower = 0; flower < 3; flower++) sculptor.lump([0.025, 0.025, 0.025], PALETTE.flowerDull, { at: [x + rng.range(-0.07, 0.07), 0.33, z + rng.range(-0.07, 0.07)] });
      }
    }
  }
  sculptor.lathe([[0.1, 0], [0.11, 0.17]], 8, PALETTE.metalPale, { at: [0.75, 0.2, 0.72], surface: 'gloss' });
  sculptor.strut([0.68, 0.24, 0.7], [0.5, 0.42, 0.66], 0.016, 0.022, PALETTE.metalPale, { surface: 'gloss' });
};

const rainCollector: PropSculpt = (sculptor) => {
  // A canvas funnel on poles, draining into barrels
  const corners: Vec2[] = [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.5], [-0.85, 0.5]];
  const heights = [1.5, 1.42, 1.28, 1.36];
  const drain: Vec3 = [0, 0.92, -0.15];
  corners.forEach(([x, z], index) => {
    const next = (index + 1) % 4;
    const [nextX, nextZ] = corners[next]!;
    const here: Vec3 = [x, heights[index]!, z];
    const there: Vec3 = [nextX, heights[next]!, nextZ];
    const middle: Vec3 = [(x + nextX) / 2, (heights[index]! + heights[next]!) / 2 - 0.1, (z + nextZ) / 2];
    sculptor.strut([x * 1.04, 0, z * 1.04], [x, heights[index]! + 0.06, z], 0.045, 0.035, PALETTE.woodDark);
    sculptor.sheet([here, middle, drain], shadeColour(PALETTE.canvas, 0.95 + (index % 2) * 0.1));
    sculptor.sheet([middle, there, drain], shadeColour(PALETTE.canvas, 1.02 - (index % 2) * 0.1));
    sculptor.strut(here, there, 0.015, 0.015, PALETTE.rope, { sides: 3 });
  });
  sculptor.strut(drain, [0, 0.66, -0.15], 0.05, 0.035, PALETTE.metalPale, { sides: 6 });
  const sculptButt = (x: number, z: number, hasWater: boolean): void => {
    sculptor.lathe([[0.24, 0], [0.3, 0.32], [0.26, 0.64]], 10, PALETTE.woodWeathered, { at: [x, 0, z], mottle: 0.15 });
    for (const y of [0.12, 0.46]) sculptor.tube(0.295, 0.295, 0.04, 10, PALETTE.metalRust, { at: [x, y, z] });
    sculptor.tube(0.22, 0.22, 0.012, 10, hasWater ? PALETTE.seaShallow : PALETTE.woodPale, { at: [x, 0.635, z], surface: hasWater ? 'windows' : 'matte' });
  };
  sculptButt(0, -0.15, true);
  sculptButt(0.6, 0.28, false);
  sculptor.limb([[0.2, 0.2, -0.05], [0.4, 0.16, 0.1]], 0.022, 0.022, PALETTE.metalPale);
  sculptor.lathe([[0.09, 0], [0.12, 0.2]], 8, PALETTE.metalPale, { at: [-0.45, 0, 0.62], surface: 'gloss' });
  sculptor.limb([[-0.57, 0.19, 0.62], [-0.52, 0.32, 0.62], [-0.38, 0.32, 0.62], [-0.33, 0.19, 0.62]], 0.009, 0.009, PALETTE.metalDark, { sides: 3 });
};

/** A wall tent with a red cross on the slope that faces the camera most often. */
const infirmary: PropSculpt = (sculptor) => {
  const canvas = PALETTE.linen;
  const [halfWidth, halfLength, wall, ridge] = [0.82, 0.88, 0.62, 1.42];
  for (const side of [-1, 1]) {
    const x = side * halfWidth;
    sculptor.sheet([[x, 0, -halfLength], [x, 0, halfLength], [x * 1.02, wall, halfLength], [x * 1.02, wall, -halfLength]], shadeColour(canvas, 0.88));
    const panels = 3;
    for (let panel = 0; panel < panels; panel++) {
      const from = -halfLength - 0.08 + (panel * (halfLength * 2 + 0.16)) / panels;
      const to = from + (halfLength * 2 + 0.16) / panels;
      const sag = (z: number): number => -0.05 * Math.cos((z / halfLength) * 1.3);
      sculptor.sheet([[x * 1.14, wall - 0.06, from], [x * 1.14, wall - 0.06, to], [0, ridge + sag(to), to], [0, ridge + sag(from), from]], shadeColour(canvas, 1.02 + (panel % 2) * 0.05));
    }
    // Red cross painted on each slope
    const slope = Math.atan2(ridge - wall + 0.06, halfWidth * 1.14);
    sculptor.within({ at: [side * halfWidth * 0.57, (wall + ridge) / 2 - 0.055, 0], turn: [0, 0, side * -slope] }, () => {
      sculptor.box([0.5, 0.035, 0.16], PALETTE.crossRed);
      sculptor.box([0.16, 0.036, 0.5], PALETTE.crossRed);
    });
    sculptor.sheet([[x, 0, halfLength], [x * 1.02, wall, halfLength], [side * 0.18, ridge - 0.16, halfLength], [side * 0.42, 0, halfLength + 0.12]], shadeColour(canvas, 0.95));
    for (const z of [-0.85, 0.85]) sculptor.strut([x * 1.14, wall - 0.06, z], [side * 1.0, 0, z * 1.08], 0.008, 0.008, PALETTE.rope, { sides: 3 });
  }
  sculptor.sheet([[-halfWidth, 0, -halfLength], [halfWidth, 0, -halfLength], [halfWidth, wall, -halfLength], [0, ridge, -halfLength], [-halfWidth, wall, -halfLength]], shadeColour(canvas, 0.8));
  sculptor.strut([0, 0, halfLength], [0, ridge + 0.1, halfLength], 0.03, 0.025, PALETTE.woodDark);
  sculptor.box([1.5, 0.02, 1.7], PALETTE.woodWeathered);
  // Cot just inside, bag and lantern at the door
  sculptor.box([0.46, 0.2, 1.1], PALETTE.salt, { at: [-0.4, 0.02, 0.15], wobble: 0.01 });
  sculptor.box([0.3, 0.2, 0.16], PALETTE.woodDark, { at: [0.55, 0, 0.98] });
  sculptor.box([0.1, 0.035, 0.012], PALETTE.salt, { at: [0.55, 0.1, 1.065] });
  sculptor.box([0.035, 0.1, 0.012], PALETTE.salt, { at: [0.55, 0.068, 1.066] });
  sculptor.tube(0.045, 0.05, 0.12, 5, PALETTE.lamplight, { at: [0, 1.0, halfLength + 0.1], surface: 'glow' });
  sculptor.cone(0.07, 0.06, 5, PALETTE.metalDark, { at: [0, 1.12, halfLength + 0.1] });
};

const watchLamp: PropSculpt = (sculptor) => {
  const height = 2.7;
  for (const x of [-0.4, 0.4]) for (const z of [-0.4, 0.4]) sculptor.strut([x * 1.5, 0, z * 1.5], [x * 0.45, 1.75, z * 0.45], 0.055, 0.045, PALETTE.woodDark);
  for (const y of [0.55, 1.15]) {
    const reach = 0.4 * (1.5 - (y / 1.75) * 1.05);
    for (const side of [-1, 1]) {
      sculptor.strut([-reach, y, side * reach], [reach, y + 0.08, side * reach], 0.032, 0.032, PALETTE.woodWeathered);
      sculptor.strut([side * reach, y, -reach], [side * reach, y + 0.08, reach], 0.032, 0.032, PALETTE.woodWeathered);
    }
  }
  sculptor.box([0.95, 0.07, 0.95], PALETTE.woodWeathered, { at: [0, 1.75, 0], wobble: 0.01 });
  sculptor.strut([0, 1.8, 0], [0, height + 0.25, 0], 0.06, 0.05, PALETTE.woodDark);
  sculptor.tube(0.13, 0.17, 0.05, 6, PALETTE.metalDark, { at: [0, height - 0.3, 0] });
  sculptor.tube(0.15, 0.19, 0.38, 6, PALETTE.lamplight, { at: [0, height - 0.25, 0], surface: 'glow' });
  for (let bar = 0; bar < 6; bar++) {
    const angle = ((bar + 0.5) / 6) * TAU;
    sculptor.strut([Math.cos(angle) * 0.16, height - 0.27, Math.sin(angle) * 0.16], [Math.cos(angle) * 0.2, height + 0.14, Math.sin(angle) * 0.2], 0.014, 0.014, PALETTE.metalDark, { sides: 3 });
  }
  sculptor.lathe([[0.28, 0], [0.12, 0.16], [0.04, 0.3]], 6, PALETTE.metalRust, { at: [0, height + 0.12, 0] });
  for (let rung = 0; rung < 6; rung++) sculptor.box([0.3, 0.03, 0.03], PALETTE.woodPale, { at: [0, 0.2 + rung * 0.27, 0.88 - rung * 0.08] });
  for (const x of [-0.16, 0.16]) sculptor.strut([x, 0, 0.94], [x, 1.85, 0.42], 0.022, 0.022, PALETTE.woodPale);
  sculptor.lathe([[0.1, 0], [0.12, 0.24], [0.05, 0.3]], 7, PALETTE.lighthouseRed, { at: [0.72, 0, 0.3], surface: 'gloss' }); // oil can
};

const radioSet: PropSculpt = (sculptor) => {
  sculptLegs(sculptor, 0.5, 0.24, 0.45, 0.07, PALETTE.woodDark);
  sculptor.box([1.2, 0.06, 0.66], PALETTE.woodWeathered, { at: [-0.05, 0.45, 0], wobble: 0.006 });
  const steel = mixColours(PALETTE.metalDark, PALETTE.pine, 0.4);
  sculptor.box([0.6, 0.36, 0.32], steel, { at: [-0.12, 0.51, -0.08], surface: 'gloss' });
  sculptor.box([0.54, 0.3, 0.02], shadeColour(steel, 1.35), { at: [-0.12, 0.54, 0.085], surface: 'gloss' });
  sculptor.tube(0.085, 0.085, 0.02, 10, PALETTE.lamplight, { at: [-0.24, 0.73, 0.09], turn: [Math.PI / 2, 0, 0], surface: 'glow' });
  for (let knob = 0; knob < 4; knob++) sculptor.tube(0.026, 0.024, 0.03, 6, PALETTE.soot, { at: [-0.32 + knob * 0.13, 0.59, 0.095], turn: [Math.PI / 2, 0, 0] });
  sculptor.box([0.17, 0.15, 0.012], PALETTE.monsterDark, { at: [0.02, 0.66, 0.095] });
  sculptor.box([0.22, 0.17, 0.16], PALETTE.crossRed, { at: [0.38, 0.51, -0.1], surface: 'gloss' }); // battery
  sculptor.limb([[0.38, 0.69, -0.1], [0.28, 0.74, -0.05], [0.18, 0.7, -0.05]], 0.012, 0.012, PALETTE.tyre, { sides: 3 });
  sculptor.box([0.2, 0.012, 0.15], PALETTE.paper, { at: [0.28, 0.51, 0.18], turn: [0, 0.3, 0] });
  sculptor.limb([[0.02, 0.55, 0.12], [0.08, 0.52, 0.24], [0.05, 0.53, 0.28]], 0.014, 0.014, PALETTE.tyre, { sides: 3 });
  sculptor.lump([0.04, 0.05, 0.035], PALETTE.metalDark, { at: [0.05, 0.55, 0.29], surface: 'gloss' });
  // Aerial: a scavenged mast with crossbars, guyed at the plot's corner
  const mast: Vec3 = [0.72, 0, -0.68];
  sculptor.strut(mast, [mast[0], 3.0, mast[2]], 0.04, 0.02, PALETTE.metalPale);
  for (let bar = 0; bar < 4; bar++) {
    const half = 0.4 - bar * 0.07;
    sculptor.strut([mast[0] - half, 2.1 + bar * 0.24, mast[2]], [mast[0] + half * 0.7, 2.1 + bar * 0.24, mast[2]], 0.014, 0.014, PALETTE.metalPale, { sides: 3 });
  }
  for (const [x, z] of [[-0.6, -0.9], [0.92, 0.6]] as const) sculptor.strut([mast[0], 2.0, mast[2]], [x, 0, z], 0.007, 0.007, PALETTE.rope, { sides: 3 });
  sculptor.limb([[mast[0], 1.5, mast[2]], [0.45, 0.9, -0.45], [0.1, 0.85, -0.2]], 0.01, 0.01, PALETTE.tyre, { sides: 3 });
  // Crate for a stool, spare parts
  sculptor.within({ at: [-0.1, 0, 0.62], turn: [0, 0.2, 0] }, () => sculptCrate(sculptor, 0.34, 0.27, PALETTE.woodPale));
  sculptor.box([0.32, 0.22, 0.24], PALETTE.metalPale, { at: [-0.78, 0, -0.5], turn: [0, 0.4, 0], surface: 'gloss' });
};

/** A great Elder Sign laid in salt inside a ring of salt and candles. */
const wardCircle: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const segments = 26;
  const pointAt = (index: number, radius: number): Vec3 => {
    const angle = (index / segments) * TAU;
    return [Math.cos(angle) * radius, 0.005, Math.sin(angle) * radius];
  };
  for (const [radius, thickness] of [[0.86, 0.035], [0.72, 0.018]] as const) {
    for (let index = 0; index < segments; index++) sculptor.strut(pointAt(index, radius), pointAt(index + 1, radius), thickness * rng.range(0.8, 1.2), thickness, PALETTE.salt, { mottle: 0.05 });
  }
  sculptor.within({ at: [0, 0.008, 0.56], turn: FLAT_ON_GROUND }, () => sculptSign(sculptor, ELDER_SIGN, { height: 1.12, strokeWidth: 0.085, relief: 0.03, colour: PALETTE.salt }));
  const candleCount = 7;
  for (let candle = 0; candle < candleCount; candle++) {
    const angle = ((candle + 0.5) / candleCount) * TAU;
    const at: Vec3 = [Math.cos(angle) * 0.9, 0, Math.sin(angle) * 0.9];
    sculptor.lump([0.1, 0.05, 0.09], PALETTE.stoneDark, { at });
    sculptCandle(sculptor, [at[0], 0.045, at[2]], rng.range(0.12, 0.24));
  }
  for (let grain = 0; grain < 16; grain++) sculptor.lump([0.018, 0.012, 0.018], PALETTE.salt, { at: [rng.range(-0.8, 0.8), 0.01, rng.range(-0.8, 0.8)] });
  return { groundShade: 1 };
};

export const STRUCTURE_SCULPTS: Record<StructureKind, PropSculpt> = {
  barricades, campfire, workbench, storage, bunks, garden, infirmary,
  rain_collector: rainCollector,
  watch_lamp: watchLamp,
  radio_set: radioSet,
  ward_circle: wardCircle,
};
