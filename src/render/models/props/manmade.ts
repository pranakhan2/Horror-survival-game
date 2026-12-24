/** Things people built, parked, moored and left outdoors. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec2, type Vec3 } from '../geometry';
import { sculptCar, sculptTruck, type TruckBed } from '../vehicles';
import type { PropSculpt } from './propSculpt';

const TAU = Math.PI * 2;

/** Post-and-rail on the seaward side, pickets nearer the houses. One tile long along x. */
const fence: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isPicket = variant === 1;
  const wood = isPicket ? mixColours(PALETTE.clapboardWhite, PALETTE.woodWeathered, 0.35) : PALETTE.woodWeathered;
  for (const x of [-0.46, 0.04]) {
    sculptor.box([0.09, rng.range(0.6, 0.72), 0.09], shadeColour(wood, 0.85), {
      at: [x, -0.08, 0], turn: [rng.range(-0.1, 0.1), rng.range(-0.2, 0.2), rng.range(-0.08, 0.08)], wobble: 0.008,
    });
  }
  const railHeights = isPicket ? [0.16, 0.4] : variant === 3 ? [0.4] : [0.18, 0.42];
  for (const height of railHeights) {
    const tilt = rng.range(-0.05, 0.05);
    sculptor.box([1.04, 0.065, 0.04], wood, { at: [0, height, 0.055], turn: [0, 0, tilt], wobble: 0.008 });
  }
  if (isPicket) {
    for (let picket = 0; picket < 6; picket++) {
      if (picket === 4) continue; // one has long since gone for kindling
      const height = rng.range(0.52, 0.58);
      const x = -0.42 + picket * 0.17;
      sculptor.within({ at: [x, 0, 0.09], turn: [0, 0, rng.range(-0.07, 0.07)] }, () => {
        sculptor.extrude([[-0.045, 0.03], [0.045, 0.03], [0.045, height - 0.06], [0, height], [-0.045, height - 0.06]], 0.025, wood);
      });
    }
  }
  if (variant === 3) sculptor.box([0.75, 0.06, 0.04], wood, { at: [0.15, 0.15, 0.08], turn: [0, 0.1, -0.32] }); // fallen rail
  if (variant === 2) sculptor.strut([0.04, 0.05, 0.05], [0.42, 0.44, 0.07], 0.03, 0.03, wood);
  return { groundShade: 0.6, groundShadeHeight: 0.35 };
};

const lamppost: PropSculpt = (sculptor, variant) => {
  const height = 2.15;
  const iron = PALETTE.metalDark;
  sculptor.within({ turn: [0, 0, [0.02, -0.03, 0.05, -0.015][variant]!] }, () => {
    if (variant === 2) {
      // Timber pole with a tin shade, as on the harbour road.
      sculptor.tube(0.075, 0.055, height + 0.3, 6, PALETTE.woodWeathered, { wobble: 0.01 });
      sculptor.strut([0, height, 0], [0, height + 0.12, 0.42], 0.025, 0.025, iron);
      sculptor.lathe([[0.17, 0], [0.05, 0.12]], 7, PALETTE.metalRust, { at: [0, height, 0.42] });
      sculptor.lump([0.07, 0.08, 0.07], PALETTE.lamplight, { at: [0, height - 0.02, 0.42], surface: 'glow' });
      return;
    }
    sculptor.lathe([[0.15, 0], [0.13, 0.12], [0.07, 0.2], [0.05, 0.55], [0.038, height]], 6, iron, { surface: 'gloss' });
    sculptor.strut([-0.16, height - 0.22, 0], [0.16, height - 0.22, 0], 0.016, 0.016, iron, { sides: 3 });
    sculptor.tube(0.05, 0.11, 0.07, 4, iron, { at: [0, height - 0.02, 0] });
    sculptor.tube(0.085, 0.12, 0.23, 4, PALETTE.lamplight, { at: [0, height + 0.05, 0], surface: 'glow' });
    for (let corner = 0; corner < 4; corner++) {
      const angle = ((corner + 0.5) / 4) * TAU;
      sculptor.strut([Math.cos(angle) * 0.095, height + 0.04, Math.sin(angle) * 0.095], [Math.cos(angle) * 0.13, height + 0.29, Math.sin(angle) * 0.13], 0.014, 0.014, iron, { sides: 3 });
    }
    sculptor.lathe([[0.17, 0], [0.06, 0.13], [0.03, 0.2]], 4, iron, { at: [0, height + 0.28, 0] });
  });
};

const signpost: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  sculptor.within({ turn: [rng.range(-0.05, 0.05), 0, rng.range(-0.08, 0.08)] }, () => {
    sculptor.box([0.09, 1.35, 0.09], PALETTE.woodWeathered, { at: [0, -0.05, 0], wobble: 0.01, taper: [0.9, 0.9] });
    const boards = [2, 3, 1, 2][variant]!;
    for (let board = 0; board < boards; board++) {
      const pointsRight = board % 2 === 0;
      const height = 1.05 - board * 0.21;
      sculptor.within({ at: [0, height, 0.06], turn: [0, rng.range(-0.3, 0.3), rng.range(-0.09, 0.09)], scale: 1 }, () => {
        const direction = pointsRight ? 1 : -1;
        const outline: Vec2[] = [[-0.16, 0], [0.42, 0], [0.52, 0.075], [0.42, 0.15], [-0.16, 0.15]];
        sculptor.extrude(outline.map(([x, y]): Vec2 => [x * direction, y]), 0.035, board === 1 ? PALETTE.woodPale : PALETTE.clapboardWhite, { wobble: 0.006 });
        for (let word = 0; word < 2; word++) {
          sculptor.box([0.13, 0.035, 0.01], PALETTE.woodDark, { at: [direction * (0.03 + word * 0.2), 0.058, 0.02] });
        }
      });
    }
  });
};

const scarecrow: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const coat = PALETTE.cloth[(variant * 2 + 1) % PALETTE.cloth.length]!;
  sculptor.within({ turn: [0.06, 0, rng.range(-0.12, 0.12)] }, () => {
    sculptor.box([0.07, 1.5, 0.07], PALETTE.woodDark, { at: [0, -0.1, 0] });
    sculptor.strut([-0.55, 1.02, 0], [0.55, 1.1, 0], 0.035, 0.03, PALETTE.woodDark);
    sculptor.lathe([[0.27, 0], [0.17, 0.3], [0.2, 0.55], [0.09, 0.62]], 6, coat, { at: [0, 0.5, 0], stretch: [1, 0.7], wobble: 0.025, mottle: 0.12 });
    for (const side of [-1, 1]) {
      sculptor.strut([side * 0.12, 1.05, 0], [side * 0.46, 1.04, 0], 0.09, 0.075, coat, { sides: 5 });
      for (let wisp = 0; wisp < 3; wisp++) {
        sculptor.strut([side * 0.45, 1.04, 0], [side * rng.range(0.56, 0.64), rng.range(0.9, 1.1), rng.range(-0.08, 0.08)], 0.015, 0.005, PALETTE.hay, { sides: 3 });
      }
      sculptor.sheet([[side * 0.3, 1.0, 0.05], [side * 0.42, 1.0, 0.03], [side * 0.38, 0.72, 0.06]], coat);
    }
    sculptor.lump([0.14, 0.16, 0.14], PALETTE.canvas, { at: [0.02, 1.27, 0.03] });
    for (const x of [-0.045, 0.065]) sculptor.box([0.035, 0.035, 0.02], PALETTE.monsterDark, { at: [x, 1.27, 0.155] });
    if (variant !== 2) {
      sculptor.lathe([[0.25, 0], [0.24, 0.02], [0.13, 0.04], [0.11, 0.17], [0, 0.2]], 7, PALETTE.woodDark, { at: [0.02, 1.36, 0.02], turn: [0.12, 0, 0.12] });
    }
  });
};

const hayBale: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isRound = variant % 2 === 0;
  if (isRound) {
    sculptor.strut([-0.36, 0.38, 0], [0.36, 0.38, 0], 0.4, 0.4, PALETTE.hay, { sides: 11, wobble: 0.018, mottle: 0.13 });
    for (const side of [-1, 1]) {
      for (const radius of [0.3, 0.17]) sculptor.strut([side * 0.36, 0.38, 0], [side * (0.38 + (0.3 - radius) * 0.15), 0.38, 0], radius, radius, shadeColour(PALETTE.hay, radius === 0.3 ? 0.86 : 1.05), { sides: 9 });
    }
  } else {
    const bales = variant === 1 ? 3 : 1;
    for (let bale = 0; bale < bales; bale++) {
      const at: Vec3 = bale === 2 ? [0.02, 0.32, 0] : [0, 0, bale === 0 ? (bales === 1 ? 0 : -0.21) : 0.21];
      const turn: Vec3 = [0, rng.range(-0.12, 0.12), 0];
      sculptor.box([0.78, 0.33, 0.4], PALETTE.hay, { at, turn, wobble: 0.02, mottle: 0.13 });
      for (const x of [-0.2, 0.2]) sculptor.within({ at, turn }, () => sculptor.box([0.022, 0.345, 0.42], PALETTE.rope, { at: [x, 0, 0] }));
    }
  }
  for (let wisp = 0; wisp < 8; wisp++) {
    const angle = rng.range(0, TAU);
    sculptor.strut([Math.cos(angle) * 0.4, 0.02, Math.sin(angle) * 0.38], [Math.cos(angle) * 0.62, 0.03, Math.sin(angle) * 0.58], 0.014, 0.006, PALETTE.hay, { sides: 3 });
  }
  return { groundShade: 0.65, groundShadeHeight: 0.35 };
};

/** A spoked cart wheel standing in the y-z plane. */
function sculptCartWheel(sculptor: Sculptor, at: Vec3, radius: number): void {
  const segments = 10;
  const pointAt = (index: number): Vec3 => {
    const angle = (index / segments) * TAU;
    return [at[0], at[1] + Math.sin(angle) * radius, at[2] + Math.cos(angle) * radius];
  };
  for (let index = 0; index < segments; index++) sculptor.strut(pointAt(index), pointAt(index + 1), 0.032, 0.032, PALETTE.woodDark);
  for (let spoke = 0; spoke < 5; spoke++) sculptor.strut(pointAt(spoke), pointAt(spoke + 5), 0.018, 0.018, PALETTE.woodWeathered, { sides: 3 });
  sculptor.strut([at[0] - 0.06, at[1], at[2]], [at[0] + 0.06, at[1], at[2]], 0.05, 0.05, PALETTE.metalRust, { sides: 6 });
}

const cart: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isBroken = variant === 2;
  const tilt: Vec3 = isBroken ? [0.08, 0, 0.24] : [0.16, 0, 0];
  sculptor.within({ at: [0, 0.32, 0], turn: tilt }, () => {
    for (let plank = 0; plank < 4; plank++) {
      sculptor.box([0.17, 0.04, 1.15], shadeColour(PALETTE.woodWeathered, rng.range(0.85, 1.1)), { at: [-0.27 + plank * 0.18, 0.05, 0] });
    }
    for (const side of [-1, 1]) {
      sculptor.box([0.04, 0.2, 1.15], PALETTE.woodWeathered, { at: [side * 0.37, 0.08, 0], turn: [0, 0, side * -0.15], wobble: 0.01 });
      sculptor.strut([side * 0.27, 0.05, 0.5], [side * 0.22, 0.02, 1.15], 0.03, 0.025, PALETTE.woodDark);
    }
    sculptor.box([0.74, 0.2, 0.04], PALETTE.woodDark, { at: [0, 0.08, -0.56] });
    if (variant === 0) sculptor.lump([0.32, 0.2, 0.42], PALETTE.hay, { at: [0, 0.2, -0.05], wobble: 0.05 });
    if (variant === 1) {
      sculptor.tube(0.15, 0.15, 0.36, 8, PALETTE.woodDark, { at: [-0.12, 0.09, -0.25] });
      sculptor.box([0.28, 0.22, 0.3], PALETTE.woodPale, { at: [0.12, 0.09, 0.15], turn: [0, 0.3, 0] });
    }
  });
  sculptor.strut([-0.45, 0.3, -0.05], [0.45, 0.3, -0.05], 0.03, 0.03, PALETTE.woodDark);
  sculptCartWheel(sculptor, [-0.46, 0.3, -0.05], 0.29);
  if (isBroken) {
    sculptor.within({ at: [0.62, 0.05, 0.1], turn: [0, 0, 1.45] }, () => sculptCartWheel(sculptor, [0, 0, 0], 0.29));
  } else {
    sculptCartWheel(sculptor, [0.46, 0.3, -0.05], 0.29);
  }
  return { groundShade: 0.6, groundShadeHeight: 0.4 };
};

const wreckedCar: PropSculpt = (sculptor, variant) => {
  const tilts: readonly Vec3[] = [[0.02, 0, -0.03], [-0.05, 0, 0.05], [0, 0, 0.02], [0.04, 0, -0.05]];
  sculptor.within({ at: [0, -0.03, 0], turn: tilts[variant] }, () => {
    sculptCar(sculptor, {
      paint: PALETTE.carPaint[variant]!,
      body: variant === 1 ? 'wagon' : 'sedan',
      decay: [0.7, 0.9, 1, 0.8][variant]!,
      missingWheels: [[], [3], [0, 2], [1]][variant],
    });
    if (variant === 0) sculptor.box([0.84, 0.03, 0.72], PALETTE.metalRust, { at: [0, 0.62, 0.72], turn: [-0.65, 0, 0], surface: 'gloss' }); // bonnet up
    if (variant === 2) sculptor.lump([0.3, 0.1, 0.35], PALETTE.moss, { at: [0.1, 0.82, -0.2] });
  });
  return { groundShade: 0.55, groundShadeHeight: 0.35 };
};

const TRUCK_BEDS: readonly TruckBed[] = ['open', 'canvas', 'flatbed', 'crates'];

const abandonedTruck: PropSculpt = (sculptor, variant) => {
  const paint = [PALETTE.carPaint[2], PALETTE.carPaint[0], PALETTE.carPaint[3], PALETTE.clapboardWhite][variant]!;
  sculptor.within({ turn: [0, 0, [0.02, -0.03, 0.04, 0][variant]!] }, () => sculptTruck(sculptor, { paint, bed: TRUCK_BEDS[variant]! }));
  return { groundShade: 0.55, groundShadeHeight: 0.4 };
};

/** Clinker-built dory, 2 units long, bow to +Z. */
const rowboat: PropSculpt = (sculptor, variant) => {
  const isUpturned = variant === 2;
  const paint = [PALETTE.hullBlue, PALETTE.clapboardWhite, PALETTE.woodWeathered, PALETTE.lighthouseRed][variant]!;
  const stations = [
    { z: -0.95, width: 0.24, rise: 0.04 }, { z: -0.45, width: 0.4, rise: 0 }, { z: 0.15, width: 0.42, rise: 0 }, { z: 0.7, width: 0.27, rise: 0.05 }, { z: 1.1, width: 0.02, rise: 0.14 },
  ];
  const sculptHull = (): void => {
    for (let index = 0; index + 1 < stations.length; index++) {
      const aft = stations[index]!;
      const fore = stations[index + 1]!;
      for (const side of [-1, 1]) {
        const at = (station: typeof aft, level: number): Vec3 => [side * station.width * (0.45 + level * 0.55), station.rise + level * 0.34, station.z];
        for (let strake = 0; strake < 2; strake++) {
          const low = strake / 2;
          const high = (strake + 1) / 2;
          sculptor.sheet([at(aft, low), at(fore, low), at(fore, high), at(aft, high)], strake === 1 ? paint : shadeColour(paint, 0.75));
        }
        sculptor.strut(at(aft, 1), at(fore, 1), 0.028, 0.028, PALETTE.woodDark, { sides: 4 });
      }
      sculptor.sheet([[-aft.width * 0.45, aft.rise, aft.z], [aft.width * 0.45, aft.rise, aft.z], [fore.width * 0.45, fore.rise, fore.z], [-fore.width * 0.45, fore.rise, fore.z]], PALETTE.woodDark);
    }
    sculptor.sheet([[-0.11, 0.04, -0.95], [0.11, 0.04, -0.95], [0.24, 0.38, -0.95], [-0.24, 0.38, -0.95]], paint);
    if (!isUpturned) {
      for (const z of [-0.6, 0.0, 0.5]) sculptor.box([0.72 - Math.abs(z) * 0.28, 0.03, 0.16], PALETTE.woodPale, { at: [0, 0.22, z] });
      sculptor.strut([-0.2, 0.27, -0.75], [0.15, 0.3, 0.85], 0.018, 0.018, PALETTE.woodPale);
      sculptor.box([0.09, 0.02, 0.3], PALETTE.woodPale, { at: [-0.22, 0.27, -0.88], turn: [0, -0.2, 0] });
    }
  };
  if (isUpturned) {
    sculptor.within({ at: [0, 0.38, 0], turn: [0.06, 0, Math.PI - 0.05] }, sculptHull);
    for (const z of [-0.5, 0.5]) sculptor.box([0.9, 0.09, 0.1], PALETTE.woodDark, { at: [0, 0, z] });
  } else {
    sculptor.within({ turn: [0, 0, variant === 3 ? 0.2 : 0.1] }, sculptHull);
    if (variant === 1) sculptor.lump([0.2, 0.09, 0.2], PALETTE.seaweed, { at: [0.12, 0.12, 0.3] });
  }
  return { groundShade: 0.65, groundShadeHeight: 0.35 };
};

const fishingNets: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const isDryingRack = variant % 2 === 0;
  const netColour = mixColours(PALETTE.rope, PALETTE.seaweed, 0.45);
  if (isDryingRack) {
    for (const x of [-0.55, 0.55]) {
      sculptor.strut([x, 0, -0.2], [x, 1.0, 0], 0.035, 0.03, PALETTE.woodWeathered);
      sculptor.strut([x, 0, 0.2], [x, 1.0, 0], 0.035, 0.03, PALETTE.woodWeathered);
    }
    sculptor.strut([-0.68, 0.97, 0], [0.68, 0.99, 0], 0.03, 0.03, PALETTE.woodWeathered);
    // Net drawn as a sagging lattice of cords
    const columns = 8;
    const rows = 4;
    const knot = (column: number, row: number): Vec3 => {
      const x = -0.52 + (column / columns) * 1.04;
      return [x, 0.97 - (row / rows) * (0.72 + Math.sin(column * 1.3 + variant) * 0.1), 0.03 + (row / rows) * 0.22 + Math.sin(column * 2.1) * 0.03];
    };
    for (let column = 0; column <= columns; column++) {
      for (let row = 0; row < rows; row++) {
        if (column < columns) sculptor.strut(knot(column, row), knot(column + 1, row + 1), 0.009, 0.009, netColour, { sides: 3 });
        if (column > 0) sculptor.strut(knot(column, row), knot(column - 1, row + 1), 0.009, 0.009, netColour, { sides: 3 });
      }
    }
    for (let float = 0; float < 4; float++) sculptor.lump([0.055, 0.055, 0.055], PALETTE.lighthouseRed, { at: knot(float * 2 + 1, rows) });
  } else {
    sculptor.lump([0.45, 0.2, 0.36], netColour, { at: [0, 0.1, 0], wobble: 0.07, mottle: 0.18 });
    sculptor.lump([0.25, 0.15, 0.22], shadeColour(netColour, 0.85), { at: [0.22, 0.24, -0.05], wobble: 0.05, mottle: 0.18 });
    for (let float = 0; float < 6; float++) {
      const angle = rng.range(0, TAU);
      sculptor.lump([0.065, 0.065, 0.065], float % 2 ? PALETTE.clapboardWhite : PALETTE.lighthouseRed, { at: [Math.cos(angle) * 0.4, rng.range(0.08, 0.25), Math.sin(angle) * 0.32] });
    }
    // Lobster pot beside the heap
    sculptor.within({ at: [-0.42, 0, 0.28], turn: [0, 0.5, 0] }, () => {
      sculptor.box([0.4, 0.04, 0.26], PALETTE.woodPale);
      for (const x of [-0.18, 0, 0.18]) {
        sculptor.limb([[x, 0.02, -0.12], [x, 0.18, -0.09], [x, 0.24, 0], [x, 0.18, 0.09], [x, 0.02, 0.12]], 0.013, 0.013, PALETTE.woodPale, { sides: 3 });
      }
      for (const [y, z] of [[0.1, 0.12], [0.2, 0.07], [0.24, 0], [0.2, -0.07], [0.1, -0.12]] as const) sculptor.box([0.4, 0.014, 0.03], PALETTE.woodWeathered, { at: [0, y, z] });
    });
  }
};

const dockPost: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const height = [0.75, 0.95, 0.6, 0.85][variant]!;
  sculptor.within({ turn: [rng.range(-0.06, 0.06), 0, rng.range(-0.07, 0.07)] }, () => {
    sculptor.lathe([[0.14, -0.8], [0.13, 0.1], [0.12, height]], 7, PALETTE.woodDark, { wobble: 0.012 });
    sculptor.tube(0.12, 0.1, 0.025, 7, PALETTE.woodPale, { at: [0, height, 0] });
    if (variant !== 2) {
      for (let coil = 0; coil < 3; coil++) sculptor.tube(0.155, 0.155, 0.045, 8, shadeColour(PALETTE.rope, 0.9 + coil * 0.08), { at: [0, height * 0.55 + coil * 0.05, 0], turn: [0.05, coil, 0.04] });
    }
    if (variant === 1) sculptor.strut([0.13, height * 0.6, 0.05], [0.3, 0.05, 0.25], 0.022, 0.02, PALETTE.rope, { sides: 3 });
    for (let weed = 0; weed < 3; weed++) sculptor.lump([0.05, 0.08, 0.05], PALETTE.seaweed, { at: [Math.cos(weed * 2) * 0.12, -0.05, Math.sin(weed * 2) * 0.12] });
  });
};

/** Ridge tent; the last variant has collapsed over its own poles. */
const tent: PropSculpt = (sculptor, variant) => {
  const canvas = [PALETTE.canvas, mixColours(PALETTE.canvas, PALETTE.hullBlue, 0.5), mixColours(PALETTE.canvas, PALETTE.metalRust, 0.35), PALETTE.canvas][variant]!;
  const isCollapsed = variant === 3;
  const ridge = isCollapsed ? 0.3 : 0.92;
  const backRidge = isCollapsed ? 0.75 : 0.86;
  const halfWidth = 0.68;
  const halfLength = 0.85;
  const sag = 0.06;
  for (const side of [-1, 1]) {
    const eave = side * halfWidth;
    const middleRidge: Vec3 = [0, (ridge + backRidge) / 2 - sag, 0];
    const front: Vec3 = [0, ridge, halfLength];
    const back: Vec3 = [0, backRidge, -halfLength];
    sculptor.sheet([[eave, 0, halfLength], front, middleRidge, [eave * 0.96, 0, 0]], canvas, { mottle: 0.12 });
    sculptor.sheet([[eave * 0.96, 0, 0], middleRidge, back, [eave, 0, -halfLength]], shadeColour(canvas, 0.93), { mottle: 0.12 });
    // Door flap, folded back
    sculptor.sheet([[eave, 0, halfLength], [eave * 0.45, 0.02, halfLength + 0.12], front], shadeColour(canvas, 0.85));
    for (const z of [-halfLength, halfLength]) {
      sculptor.strut([eave * 1.02, 0.05, z], [eave * 1.32, -0.02, z * 1.1], 0.008, 0.008, PALETTE.rope, { sides: 3 });
      sculptor.strut([eave * 1.32, -0.05, z * 1.1], [eave * 1.36, 0.08, z * 1.12], 0.015, 0.015, PALETTE.woodPale, { sides: 3 });
    }
  }
  sculptor.sheet([[-halfWidth, 0, -halfLength], [halfWidth, 0, -halfLength], [0, backRidge, -halfLength]], shadeColour(canvas, 0.8));
  if (!isCollapsed) {
    sculptor.strut([0, 0, halfLength], [0, ridge + 0.1, halfLength], 0.022, 0.018, PALETTE.woodPale);
    sculptor.facet([[-halfWidth * 0.95, 0.01, 0.8], [halfWidth * 0.95, 0.01, 0.8], [halfWidth * 0.95, 0.01, -0.8], [-halfWidth * 0.95, 0.01, -0.8]], PALETTE.woodDark);
    sculptor.box([0.4, 0.09, 1.1], PALETTE.cloth[2], { at: [-0.18, 0.01, -0.15], turn: [0, 0.08, 0], wobble: 0.02 });
  }
  return { groundShade: 0.65, groundShadeHeight: 0.4 };
};

export function sculptFireRing(sculptor: Sculptor, radius: number, stones: number): void {
  const { rng } = sculptor;
  for (let stone = 0; stone < stones; stone++) {
    const angle = (stone / stones) * TAU + rng.range(-0.08, 0.08);
    const size = rng.range(0.075, 0.105);
    sculptor.lump([size * 1.2, size, size], rng.pick([PALETTE.stone, PALETTE.stoneDark]), { at: [Math.cos(angle) * radius, size * 0.5, Math.sin(angle) * radius] });
  }
}

const deadCampfire: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  sculptor.tube(0.34, 0.26, 0.04, 8, PALETTE.ash, { mottle: 0.2 });
  sculptFireRing(sculptor, 0.36, [9, 7, 8, 5][variant]!);
  for (let log = 0; log < 4; log++) {
    const angle = log * 1.7 + variant;
    sculptor.strut([Math.cos(angle) * 0.26, 0.05, Math.sin(angle) * 0.26], [-Math.cos(angle) * 0.1, rng.range(0.08, 0.14), -Math.sin(angle) * 0.1], 0.04, 0.03, PALETTE.soot, { sides: 5 });
  }
  if (variant === 1) sculptor.lathe([[0.1, 0], [0.13, 0.13]], 7, PALETTE.metalDark, { at: [0.5, 0, 0.2], turn: [0, 0, 1.2] });
};

const woodpile: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const rows = [4, 3, 4, 2][variant]!;
  const logRadius = 0.09;
  for (let row = 0; row < rows; row++) {
    const count = 6 - (variant === 2 ? row : row % 2);
    for (let log = 0; log < count; log++) {
      const x = (log - (count - 1) / 2) * logRadius * 1.95;
      const y = logRadius + row * logRadius * 1.7;
      const radius = logRadius * rng.range(0.85, 1.05);
      const half = rng.range(0.26, 0.32);
      sculptor.strut([x, y, -half], [x, y, half], radius, radius, rng.pick([PALETTE.woodDark, PALETTE.deadWood, PALETTE.woodWeathered]), { sides: 6 });
      sculptor.strut([x, y, half - 0.01], [x, y, half + 0.006], radius * 0.8, radius * 0.8, PALETTE.woodPale, { sides: 6 });
    }
  }
  if (variant !== 2) {
    for (const x of [-0.62, 0.62]) sculptor.box([0.06, rows * 0.17 + 0.1, 0.06], PALETTE.woodWeathered, { at: [x, 0, 0], turn: [0, 0, x * 0.08] });
  }
  if (variant === 0) sculptor.box([1.3, 0.03, 0.7], PALETTE.metalRust, { at: [0, rows * 0.16 + 0.05, 0], turn: [0.08, 0, 0.03], wobble: 0.015 });
  return { groundShade: 0.55, groundShadeHeight: 0.4 };
};

const bench: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  if (variant === 3) {
    // A plank on two stones
    for (const x of [-0.42, 0.42]) sculptor.lump([0.17, 0.2, 0.17], PALETTE.stone, { at: [x, 0.1, 0] });
    sculptor.box([1.25, 0.07, 0.32], PALETTE.woodWeathered, { at: [0, 0.28, 0], turn: [0, 0, 0.03], wobble: 0.015 });
    return;
  }
  const wood = [PALETTE.woodWeathered, PALETTE.woodPale, mixColours(PALETTE.pine, PALETTE.woodWeathered, 0.5)][variant]!;
  for (let slat = 0; slat < 3; slat++) sculptor.box([1.15, 0.035, 0.1], wood, { at: [0, 0.31, -0.08 + slat * 0.12], turn: [0, 0, rng.range(-0.015, 0.015)] });
  for (let slat = 0; slat < 2; slat++) {
    const isBroken = variant === 1 && slat === 1;
    sculptor.box([isBroken ? 0.6 : 1.15, 0.1, 0.03], wood, { at: [isBroken ? -0.27 : 0, 0.42 + slat * 0.15, -0.17 - slat * 0.035], turn: [-0.2, 0, 0] });
  }
  for (const x of [-0.48, 0.48]) {
    sculptor.box([0.05, 0.31, 0.36], PALETTE.metalDark, { at: [x, 0, 0.03], taper: [1, 0.8] });
    sculptor.box([0.05, 0.42, 0.05], PALETTE.metalDark, { at: [x, 0.28, -0.15], turn: [-0.2, 0, 0] });
  }
};

/** A braced lattice radio mast, tall enough to vanish into the fog. */
const antennaMast: PropSculpt = (sculptor, variant) => {
  const height = 7;
  const sections = 7;
  const legs = 3;
  const lean = variant === 3 ? 0.05 : 0.01;
  const legAt = (leg: number, level: number): Vec3 => {
    const radius = 0.34 * (1 - (level / sections) * 0.75);
    const angle = (leg / legs) * TAU;
    return [Math.cos(angle) * radius + lean * level, (level / sections) * height, Math.sin(angle) * radius];
  };
  for (let level = 0; level < sections; level++) {
    const colour = level % 2 === 0 ? mixColours(PALETTE.lighthouseRed, PALETTE.metalRust, 0.4) : mixColours(PALETTE.whitewash, PALETTE.metalRust, 0.2);
    for (let leg = 0; leg < legs; leg++) {
      const next = (leg + 1) % legs;
      sculptor.strut(legAt(leg, level), legAt(leg, level + 1), 0.035, 0.03, colour, { sides: 3 });
      sculptor.strut(legAt(leg, level), legAt(next, level + 1), 0.015, 0.015, colour, { sides: 3 });
      sculptor.strut(legAt(leg, level + 1), legAt(next, level + 1), 0.015, 0.015, colour, { sides: 3 });
    }
    sculptor.box([0.32 * (1 - level / sections), 0.02, 0.02], colour, { at: [lean * level, (level / sections) * height, 0] });
  }
  sculptor.strut([lean * sections, height, 0], [lean * sections, height + 1.1, 0], 0.025, 0.012, PALETTE.metalPale);
  for (const y of [height + 0.35, height + 0.7]) sculptor.strut([-0.35, y, 0], [0.45, y, 0], 0.012, 0.012, PALETTE.metalPale, { sides: 3 });
  for (let guy = 0; guy < 3; guy++) {
    const angle = ((guy + 0.5) / 3) * TAU;
    sculptor.strut([0, height * 0.8, 0], [Math.cos(angle) * 1.9, 0, Math.sin(angle) * 1.9], 0.008, 0.008, PALETTE.metalDark, { sides: 3 });
    sculptor.box([0.2, 0.12, 0.2], PALETTE.concrete, { at: [Math.cos(angle) * 1.9, -0.03, Math.sin(angle) * 1.9] });
  }
  sculptor.box([1.0, 0.12, 1.0], PALETTE.concrete, { wobble: 0.02 });
  return { groundShade: 0.7, groundShadeHeight: 0.6 };
};

/** The ribs and broken strakes of a wooden vessel, about five units long, heeled into the shingle. */
const shipHull: PropSculpt = (sculptor, variant) => {
  const { rng } = sculptor;
  const ribs = 8;
  const planks = 5;
  const heel = [0.32, -0.28, 0.22, -0.36][variant]!;
  const sectionAt = (station: number): { z: number; width: number; height: number } => {
    const along = station / (ribs - 1);
    const fullness = Math.sin(Math.PI * (0.12 + along * 0.82)) ** 0.6;
    return { z: -2.4 + along * 4.8, width: 0.95 * fullness, height: 1.15 + 0.5 * (along - 0.45) ** 2 * 3 };
  };
  const hullPoint = (station: number, side: number, level: number): Vec3 => {
    const section = sectionAt(station);
    return [side * section.width * Math.sin(level * Math.PI * 0.5) ** 0.8, section.height * level ** 1.6, section.z];
  };
  sculptor.within({ at: [0, -0.18, 0], turn: [0.04, 0, heel] }, () => {
    sculptor.limb([[0, -0.05, -2.6], [0, 0, 0], [0, 0.1, 2.4], [0, 1.0, 2.95], [0, 1.75, 3.05]], 0.1, 0.07, PALETTE.woodDark, { sides: 4 });
    sculptor.box([0.12, 1.3, 0.14], PALETTE.woodDark, { at: [0, 0, -2.5], turn: [-0.12, 0, 0] });
    for (let station = 0; station < ribs; station++) {
      for (const side of [-1, 1]) {
        const reach = rng.range(0.75, 1.12);
        const points = [0, 0.35, 0.7, 1].map((level) => hullPoint(station, side, level * reach));
        sculptor.limb(points, 0.06, 0.035, PALETTE.woodWeathered, { sides: 4 });
      }
    }
    for (let station = 0; station + 1 < ribs; station++) {
      for (const side of [-1, 1]) {
        for (let plank = 0; plank < planks; plank++) {
          const isTowardGround = side * heel < 0;
          const lossChance = 0.1 + plank * 0.13 + (isTowardGround ? 0 : 0.14);
          if (rng.chance(lossChance)) continue;
          const low = plank / planks + 0.01;
          const high = (plank + 0.92) / planks;
          const colour = mixColours(PALETTE.woodDark, plank < 2 ? PALETTE.seaweed : PALETTE.shingleGrey, rng.range(0.15, 0.5));
          sculptor.sheet([hullPoint(station, side, low), hullPoint(station + 1, side, low), hullPoint(station + 1, side, high), hullPoint(station, side, high)], colour);
        }
      }
    }
    if (variant % 2 === 0) {
      sculptor.strut([0, 0.1, 0.4], [0.35, 2.3, 0.1], 0.09, 0.07, PALETTE.woodWeathered, { sides: 6 });
      sculptor.sheet([[0.3, 1.9, 0.1], [0.32, 1.2, 0.2], [0.9, 0.9, 0.5]], PALETTE.linen);
    }
    for (let beam = 0; beam < 3; beam++) {
      const station = 1.5 + beam * 1.7;
      const width = sectionAt(station).width * 0.85;
      sculptor.strut([-width, 0.75, sectionAt(station).z], [width, 0.78, sectionAt(station).z], 0.05, 0.05, PALETTE.woodWeathered);
    }
  });
  for (let debris = 0; debris < 6; debris++) {
    sculptor.box([rng.range(0.4, 0.9), 0.05, 0.13], PALETTE.woodWeathered, { at: [rng.range(-1.5, 1.5), 0, rng.range(-2.2, 2.2)], turn: [0, rng.range(0, 3), rng.range(-0.15, 0.15)] });
  }
  return { groundShade: 0.55, groundShadeHeight: 0.8 };
};

export const MANMADE_SCULPTS = {
  fence, lamppost, signpost, scarecrow, cart, rowboat, tent, woodpile, bench,
  hay_bale: hayBale,
  wrecked_car: wreckedCar,
  abandoned_truck: abandonedTruck,
  fishing_nets: fishingNets,
  dock_post: dockPost,
  dead_campfire: deadCampfire,
  antenna_mast: antennaMast,
  ship_hull: shipHull,
} satisfies Record<string, PropSculpt>;

