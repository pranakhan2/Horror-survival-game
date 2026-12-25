/** Inherited things: what stood in the island's better parlours for a hundred years. */
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec2, type Vec3 } from '../geometry';
import { sculptBookRow, sculptLegs } from '../props/furniture';
import type { PropSculpt } from '../props/propSculpt';
import type { CurioRecipe } from './curio';

const TAU = Math.PI * 2;
/** Turns a lathed disc to face the viewer. */
const FACING_FRONT: Vec3 = [Math.PI / 2, 0, 0];

const GLOSS = { surface: 'gloss' } as const;
const mahogany = mixColours(PALETTE.woodDark, PALETTE.roofTile, 0.4);
const gilt = mixColours(PALETTE.brass, PALETTE.innsmouthGold, 0.25);

/** Great-grandfather in oils, on an easel. His collar is high, and his eyes were not flattered. */
const portrait: PropSculpt = (sculptor) => {
  const wood = PALETTE.woodPale;
  for (const side of [-1, 1]) sculptor.strut([side * 0.34, 0, 0.16], [side * 0.05, 1.42, -0.12], 0.024, 0.02, wood);
  sculptor.strut([0, 0, -0.4], [0, 1.36, -0.13], 0.022, 0.02, wood);
  sculptor.box([0.7, 0.04, 0.1], wood, { at: [0, 0.4, 0.13] });
  sculptor.within({ at: [0, 0.44, 0.11], turn: [-0.17, 0, 0] }, () => {
    const [width, height] = [0.68, 0.86];
    sculptor.box([width, height, 0.03], shadeColour(gilt, 0.6), { at: [0, 0, -0.015] });
    for (const side of [-1, 1]) sculptor.box([0.085, height, 0.06], gilt, { at: [side * (width / 2 - 0.04), 0, 0.01], ...GLOSS });
    for (const y of [0, height - 0.085]) sculptor.box([width, 0.085, 0.066], shadeColour(gilt, 1.1), { at: [0, y, 0.01], ...GLOSS });
    for (const x of [-1, 1]) for (const y of [0.04, height - 0.04]) sculptor.lump([0.05, 0.05, 0.03], shadeColour(gilt, 1.2), { at: [x * (width / 2 - 0.035), y, 0.035], ...GLOSS });
    paintSitter(sculptor);
  });
};

/** Flat shapes laid one over another, as a painter would block them in. */
function paintSitter(sculptor: Sculptor): void {
  const paint = (outline: readonly Vec2[], colour: number, layer: number): void =>
    sculptor.facet(outline.map(([x, y]): Vec3 => [x, y, 0.004 + layer * 0.0025]), colour, { mottle: 0.02 });
  const skin = mixColours(PALETTE.changedSkin, PALETTE.skin[4], 0.45);
  paint([[-0.27, 0.07], [0.27, 0.07], [0.27, 0.79], [-0.27, 0.79]], mixColours(PALETTE.oak, PALETTE.soot, 0.5), 0);
  paint([[-0.27, 0.4], [-0.1, 0.42], [-0.1, 0.62], [-0.27, 0.6]], PALETTE.seaShallow, 1); // the sea in a window behind him
  paint([[-0.24, 0.07], [0.24, 0.07], [0.21, 0.32], [0.09, 0.42], [-0.09, 0.42], [-0.21, 0.32]], PALETTE.soot, 2);
  paint([[-0.045, 0.26], [0.045, 0.26], [0.075, 0.44], [-0.075, 0.44]], PALETTE.shirtWhite, 3);
  paint([[-0.018, 0.24], [0.018, 0.24], [0.03, 0.4], [-0.03, 0.4]], PALETTE.crossRed, 4);
  paint([[-0.045, 0.415], [0.045, 0.415], [0.088, 0.5], [0.09, 0.61], [0.05, 0.69], [-0.05, 0.69], [-0.09, 0.61], [-0.088, 0.5]], skin, 5);
  paint([[-0.09, 0.6], [-0.05, 0.655], [0.05, 0.655], [0.09, 0.6], [0.08, 0.7], [0, 0.735], [-0.08, 0.7]], PALETTE.hair[3], 6);
  for (const side of [-1, 1]) {
    const x = side * 0.045;
    paint([[x - 0.027, 0.575], [x, 0.555], [x + 0.027, 0.575], [x, 0.598]], PALETTE.unblinkingEye, 6);
    paint([[x - 0.01, 0.576], [x, 0.565], [x + 0.01, 0.576], [x, 0.588]], PALETTE.monsterDark, 7);
  }
  paint([[-0.055, 0.482], [0, 0.472], [0.055, 0.482], [0, 0.49]], shadeColour(skin, 0.45), 6);
}

/** A cheval glass, tarnished from the edges in. */
const mirror: PropSculpt = (sculptor) => {
  for (const side of [-1, 1]) {
    const x = side * 0.36;
    sculptor.lathe([[0.03, 0.06], [0.022, 0.2], [0.036, 0.32], [0.022, 0.44], [0.026, 0.8], [0.036, 0.88], [0.012, 0.98]], 6, mahogany, { at: [x, 0, 0], ...GLOSS });
    sculptor.limb([[x, 0.1, 0], [x, 0.09, 0.15], [x, 0.015, 0.24]], 0.03, 0.024, mahogany);
    sculptor.limb([[x, 0.1, 0], [x, 0.09, -0.15], [x, 0.015, -0.24]], 0.03, 0.024, mahogany);
    sculptor.lump([0.03, 0.03, 0.03], PALETTE.brass, { at: [side * 0.325, 0.82, 0], ...GLOSS });
  }
  sculptor.strut([-0.36, 0.16, 0], [0.36, 0.16, 0], 0.022, 0.022, mahogany);
  sculptor.within({ at: [0, 0.82, 0], turn: [-0.2, 0, 0] }, () => {
    const sides = 18;
    const rimAt = (index: number, scale: number, z = 0): Vec3 => {
      const angle = (index / sides) * TAU;
      return [Math.sin(angle) * 0.29 * scale, Math.cos(angle) * 0.6 * scale, z];
    };
    const oval = (scale: number, colour: number, z: number): void =>
      sculptor.facet(Array.from({ length: sides }, (_, index) => rimAt(sides - index, scale, z)), colour, { ...GLOSS, mottle: 0 });
    const silver = mixColours(PALETTE.foam, PALETTE.seaShallow, 0.35);
    oval(1, shadeColour(silver, 0.42), 0.012);
    oval(0.86, shadeColour(silver, 0.75), 0.015);
    oval(0.7, silver, 0.018);
    sculptor.facet([[-0.12, -0.2, 0.021], [-0.05, -0.24, 0.021], [0.12, 0.28, 0.021], [0.05, 0.32, 0.021]], shadeColour(silver, 1.3), { ...GLOSS, mottle: 0 });
    sculptor.facet(Array.from({ length: sides }, (_, index) => rimAt(index, 1, -0.012)), PALETTE.woodDark);
    for (let index = 0; index < sides; index++) sculptor.strut(rimAt(index, 1.02), rimAt(index + 1, 1.02), 0.034, 0.034, mahogany, { sides: 5, isOpenEnded: true, ...GLOSS });
    for (let spot = 0; spot < 9; spot++) {
      const angle = sculptor.rng.range(0, TAU);
      const reach = sculptor.rng.range(0.66, 0.9);
      const size = sculptor.rng.range(0.012, 0.035);
      const [x, y] = [Math.sin(angle) * 0.29 * reach, Math.cos(angle) * 0.6 * reach];
      sculptor.facet([[x, y - size, 0.022], [x + size, y, 0.022], [x, y + size * 1.4, 0.022], [x - size, y, 0.022]], PALETTE.soot);
    }
    sculptor.lump([0.07, 0.05, 0.025], gilt, { at: [0, 0.65, 0], ...GLOSS });
  });
};

/** Taller than the common sort, with a cornice, a globe, and one book that does not sit with the others. */
const bookshelf: PropSculpt = (sculptor) => {
  const [height, half] = [1.5, 0.46];
  sculptor.box([1.0, 0.1, 0.4], shadeColour(mahogany, 0.75));
  sculptor.box([0.92, height, 0.03], shadeColour(mahogany, 0.55), { at: [0, 0.05, -0.15] });
  for (const x of [-half, half]) sculptor.box([0.06, height - 0.05, 0.33], mahogany, { at: [x, 0.08, 0] });
  sculptor.box([1.0, 0.06, 0.4], shadeColour(mahogany, 1.15), { at: [0, height, 0] });
  sculptor.box([0.92, 0.05, 0.36], mahogany, { at: [0, height - 0.05, 0] });
  const shelfHeights = [0.1, 0.44, 0.78, 1.12];
  shelfHeights.forEach((y, shelf) => {
    sculptor.box([0.88, 0.03, 0.3], mahogany, { at: [0, y - 0.015, 0] });
    if (shelf === 2) {
      sculptBookRow(sculptor, [-0.42, y + 0.015, 0.03], 0.3, 0.25);
      sculptBookRow(sculptor, [0.16, y + 0.015, 0.03], 0.27, 0.25);
    } else sculptBookRow(sculptor, [-0.42, y + 0.015, 0.03], 0.84, 0.26);
  });
  // The book left half out: pale, thick, clasped in brass
  const y = shelfHeights[2]! + 0.015;
  sculptor.within({ at: [0.02, y, 0.12], turn: [0, 0, -0.1] }, () => {
    sculptor.box([0.085, 0.25, 0.2], mixColours(PALETTE.skin[4], PALETTE.paper, 0.5));
    for (const band of [0.05, 0.18]) sculptor.box([0.092, 0.022, 0.206], PALETTE.brass, { at: [0, band, 0], ...GLOSS });
  });
  // On top: a globe on its stand and rolled charts
  sculptor.lathe([[0.07, 0], [0.02, 0.03], [0.02, 0.07]], 7, PALETTE.brass, { at: [-0.27, height + 0.06, 0], ...GLOSS });
  sculptor.lump([0.105, 0.105, 0.105], PALETTE.seaShallow, { at: [-0.27, height + 0.22, 0], detail: 1, wobble: 0, mottle: 0.28 });
  for (let roll = 0; roll < 3; roll++) {
    sculptor.strut([0.06, height + 0.1 + (roll === 2 ? 0.055 : 0), -0.07 + (roll % 2) * 0.08], [0.42, height + 0.1 + (roll === 2 ? 0.055 : 0), -0.02 + (roll % 2) * 0.06], 0.034, 0.034, shadeColour(PALETTE.paper, 1 - roll * 0.08), { sides: 6, isOpenEnded: false });
  }
};

/** A lady's secretary, its writing flap down and a letter begun. */
const writingDesk: PropSculpt = (sculptor) => {
  const wood = mixColours(PALETTE.woodPale, PALETTE.roofTile, 0.45);
  const [width, back] = [0.84, -0.14];
  for (const side of [-1, 1]) {
    for (const z of [-0.27, 0.0]) sculptor.strut([side * 0.38, 0.4, z], [side * 0.4, 0, z + (z < 0 ? -0.02 : 0.02)], 0.034, 0.018, wood);
    sculptor.strut([side * 0.36, 0.4, 0.02], [side * 0.36, 0.475, 0.24], 0.013, 0.013, PALETTE.brass, GLOSS);
  }
  sculptor.box([width, 0.13, 0.34], wood, { at: [0, 0.36, back] });
  sculptor.box([0.66, 0.085, 0.015], shadeColour(wood, 1.2), { at: [0, 0.38, back + 0.172] });
  for (const x of [-0.16, 0.16]) sculptor.lump([0.017, 0.017, 0.017], PALETTE.brass, { at: [x, 0.422, back + 0.19], ...GLOSS });
  sculptor.box([width - 0.06, 0.025, 0.32], shadeColour(wood, 1.15), { at: [0, 0.485, 0.16] }); // the flap
  sculptor.box([width - 0.2, 0.004, 0.24], PALETTE.pine, { at: [0, 0.51, 0.16] });
  // Pigeonholes
  sculptor.box([width, 0.36, 0.02], shadeColour(wood, 0.6), { at: [0, 0.49, back - 0.15] });
  for (let post = 0; post < 5; post++) sculptor.box([0.022, 0.36, 0.24], wood, { at: [-0.41 + post * 0.205, 0.49, back - 0.03] });
  for (const y of [0.49, 0.665, 0.84]) sculptor.box([width, 0.022, 0.25], wood, { at: [0, y, back - 0.03] });
  sculptor.box([width + 0.06, 0.03, 0.3], shadeColour(wood, 1.15), { at: [0, 0.86, back - 0.03] });
  for (let slot = 0; slot < 8; slot++) {
    if (slot === 2 || slot === 5) continue;
    const at: Vec3 = [-0.307 + (slot % 4) * 0.205, slot < 4 ? 0.512 : 0.687, back - 0.02];
    for (let letter = 0; letter < 3; letter++) {
      sculptor.box([0.025, 0.11, 0.16], letter === 1 && slot % 3 === 0 ? PALETTE.crossRed : shadeColour(PALETTE.paper, 0.85 + letter * 0.12), { at: [at[0] - 0.04 + letter * 0.038, at[1], at[2]], turn: [0, 0, (letter - 1) * 0.12] });
    }
  }
  // The letter, the pen, the ink; a candle gone cold; wax and a seal
  sculptor.box([0.2, 0.005, 0.24], PALETTE.salt, { at: [-0.03, 0.515, 0.16], turn: [0, 0.12, 0] });
  for (let line = 0; line < 4; line++) sculptor.box([0.13 - (line === 3 ? 0.07 : 0), 0.002, 0.008], PALETTE.hullBlue, { at: [-0.045 - (line === 3 ? 0.03 : 0), 0.521, 0.09 + line * 0.035], turn: [0, 0.12, 0] });
  sculptor.strut([0.09, 0.525, 0.22], [0.2, 0.6, 0.12], 0.006, 0.014, PALETTE.foam, { sides: 3 });
  sculptor.tube(0.034, 0.028, 0.05, 6, PALETTE.hullBlue, { at: [0.25, 0.512, 0.07], ...GLOSS });
  sculptor.tube(0.026, 0.026, 0.012, 7, PALETTE.crossRed, { at: [-0.24, 0.512, 0.2], ...GLOSS });
  sculptor.lathe([[0.055, 0], [0.018, 0.03], [0.02, 0.09], [0.034, 0.1]], 7, PALETTE.brass, { at: [0.3, 0.89, back], ...GLOSS });
  sculptor.tube(0.017, 0.015, 0.1, 5, PALETTE.salt, { at: [0.3, 0.985, back] });
};

/** Upright, out of tune with the salt; one key stays down. */
const piano: PropSculpt = (sculptor) => {
  const black = mixColours(PALETTE.woodDark, PALETTE.soot, 0.6);
  const [width, shelf] = [0.98, 0.46];
  sculptor.box([width, 0.9, 0.28], black, { at: [0, 0, -0.32], ...GLOSS });
  sculptor.box([width + 0.05, 0.04, 0.34], shadeColour(black, 1.35), { at: [0, 0.9, -0.31], ...GLOSS });
  sculptor.box([width, 0.09, 0.24], black, { at: [0, shelf - 0.09, -0.08], ...GLOSS });
  for (const side of [-1, 1]) {
    sculptor.lathe([[0.03, 0], [0.024, 0.06], [0.042, 0.2], [0.028, 0.37]], 6, black, { at: [side * 0.44, 0, 0], ...GLOSS });
    sculptor.box([0.06, 0.1, 0.24], black, { at: [side * 0.46, shelf, -0.08], ...GLOSS });
    // Candle brackets
    sculptor.limb([[side * 0.36, 0.7, -0.18], [side * 0.36, 0.67, -0.09], [side * 0.36, 0.71, -0.08]], 0.01, 0.01, PALETTE.brass, GLOSS);
    sculptor.tube(0.03, 0.036, 0.012, 7, PALETTE.brass, { at: [side * 0.36, 0.71, -0.08], ...GLOSS });
    sculptor.tube(0.015, 0.012, 0.09, 5, PALETTE.salt, { at: [side * 0.36, 0.72, -0.08] });
  }
  const whites = 18;
  const pitch = 0.84 / whites;
  for (let key = 0; key < whites; key++) {
    const x = -0.42 + (key + 0.5) * pitch;
    const isHeldDown = key === 11;
    sculptor.box([pitch * 0.88, 0.022, 0.15], shadeColour(PALETTE.bone, 1.08), { at: [x, shelf + (isHeldDown ? -0.014 : 0), -0.04], turn: isHeldDown ? [0.06, 0, 0] : [0, 0, 0] });
    if (![2, 6].includes(key % 7) && key < whites - 1) sculptor.box([pitch * 0.5, 0.024, 0.09], PALETTE.soot, { at: [x + pitch / 2, shelf + 0.018, -0.075], ...GLOSS });
  }
  // Fretwork panel and music desk
  sculptor.box([0.66, 0.26, 0.015], PALETTE.crossRed, { at: [0, 0.59, -0.178], mottle: 0.02 });
  for (let bar = 0; bar < 7; bar++) sculptor.box([0.018, 0.26, 0.02], black, { at: [-0.3 + bar * 0.1, 0.59, -0.17] });
  sculptor.box([0.46, 0.02, 0.05], black, { at: [0, 0.6, -0.14], ...GLOSS });
  for (const side of [-1, 1]) sculptor.box([0.15, 0.2, 0.008], shadeColour(PALETTE.paper, 1.08), { at: [side * 0.078, 0.62, -0.125], turn: [-0.18, side * 0.12, 0] });
  for (const side of [-1, 1]) for (let stave = 0; stave < 4; stave++) sculptor.box([0.11, 0.008, 0.004], PALETTE.soot, { at: [side * 0.078, 0.655 + stave * 0.04, -0.119 - stave * 0.007], turn: [-0.18, side * 0.12, 0] });
  sculptor.box([0.6, 0.22, 0.012], shadeColour(black, 1.5), { at: [0, 0.1, -0.176] });
  for (const x of [-0.05, 0.05]) sculptor.box([0.035, 0.016, 0.09], PALETTE.brass, { at: [x, 0.035, -0.14], ...GLOSS });
  // Stool
  sculptor.lathe([[0.05, 0.12], [0.03, 0.18], [0.03, 0.26], [0.14, 0.28], [0.145, 0.31]], 9, black, { at: [0, 0, 0.32] });
  sculptor.lathe([[0.14, 0], [0.13, 0.035], [0.05, 0.045]], 9, PALETTE.crossRed, { at: [0, 0.31, 0.32] });
  for (let leg = 0; leg < 3; leg++) {
    const angle = (leg / 3) * TAU;
    sculptor.strut([0, 0.16, 0.32], [Math.sin(angle) * 0.13, 0, 0.32 + Math.cos(angle) * 0.13], 0.024, 0.018, black);
  }
};

/** A longcase clock. The painted moon is the only part anyone has kept in repair. */
const grandfatherClock: PropSculpt = (sculptor) => {
  sculptor.box([0.5, 0.08, 0.34], shadeColour(mahogany, 0.75));
  sculptor.box([0.46, 0.3, 0.3], mahogany, { at: [0, 0.08, 0] });
  sculptor.box([0.32, 0.18, 0.012], shadeColour(mahogany, 1.3), { at: [0, 0.14, 0.152] });
  sculptor.box([0.48, 0.035, 0.32], shadeColour(mahogany, 1.2), { at: [0, 0.38, 0] });
  sculptor.box([0.36, 0.72, 0.24], mahogany, { at: [0, 0.41, 0] });
  // Long glazed door, with weights and pendulum behind it
  sculptor.box([0.24, 0.6, 0.01], PALETTE.monsterDark, { at: [0, 0.47, 0.12] });
  for (const side of [-1, 1]) sculptor.box([0.03, 0.62, 0.025], shadeColour(mahogany, 1.25), { at: [side * 0.125, 0.46, 0.125] });
  for (const y of [0.46, 1.055]) sculptor.box([0.28, 0.03, 0.025], shadeColour(mahogany, 1.25), { at: [0, y, 0.125] });
  sculptor.strut([0, 1.05, 0.13], [0.035, 0.64, 0.13], 0.008, 0.008, PALETTE.brass, GLOSS);
  sculptor.tube(0.055, 0.055, 0.016, 10, PALETTE.brass, { at: [0.038, 0.61, 0.126], turn: FACING_FRONT, ...GLOSS });
  for (const [x, y] of [[-0.07, 0.8], [0.085, 0.86]] as const) sculptor.tube(0.02, 0.02, 0.12, 6, PALETTE.brass, { at: [x, y, 0.13], ...GLOSS });
  // Hood
  sculptor.box([0.5, 0.04, 0.34], shadeColour(mahogany, 1.2), { at: [0, 1.13, 0] });
  sculptor.box([0.44, 0.4, 0.28], mahogany, { at: [0, 1.17, 0] });
  for (const side of [-1, 1]) sculptor.lathe([[0.026, 0], [0.018, 0.03], [0.018, 0.34], [0.026, 0.38]], 6, PALETTE.brass, { at: [side * 0.2, 1.17, 0.15], ...GLOSS });
  sculptor.tube(0.165, 0.165, 0.016, 14, PALETTE.brass, { at: [0, 1.36, 0.138], turn: FACING_FRONT, ...GLOSS });
  sculptor.tube(0.145, 0.145, 0.02, 14, shadeColour(PALETTE.paper, 1.12), { at: [0, 1.36, 0.138], turn: FACING_FRONT, mottle: 0.02 });
  const hours = 13; // count them
  for (let hour = 0; hour < hours; hour++) {
    const angle = (hour / hours) * TAU;
    sculptor.box([0.01, 0.026, 0.004], PALETTE.soot, { at: [Math.sin(angle) * 0.112, 1.36 + Math.cos(angle) * 0.112, 0.159], turn: [0, 0, -angle] });
  }
  sculptor.strut([0, 1.36, 0.164], [-0.055, 1.425, 0.164], 0.009, 0.004, PALETTE.soot, { sides: 3 });
  sculptor.strut([0, 1.36, 0.167], [0.03, 1.47, 0.167], 0.007, 0.003, PALETTE.soot, { sides: 3 });
  // Swan-neck pediment and finials
  sculptor.box([0.52, 0.035, 0.34], shadeColour(mahogany, 1.2), { at: [0, 1.57, 0] });
  for (const side of [-1, 1]) {
    sculptor.extrude([[side * 0.25, 0], [side * 0.03, 0], [side * 0.03, 0.05], [side * 0.075, 0.13], [side * 0.14, 0.07], [side * 0.25, 0.03]], 0.06, mahogany, { at: [0, 1.605, 0.13] });
    sculptor.lathe([[0.024, 0], [0.032, 0.035], [0, 0.09]], 6, PALETTE.brass, { at: [side * 0.225, 1.605, 0.13], ...GLOSS });
  }
  sculptor.lathe([[0.022, 0], [0.036, 0.05], [0, 0.13]], 6, PALETTE.brass, { at: [0, 1.605, 0.13], ...GLOSS });
};

/** Charts of an island whose shape has been corrected more than once. */
const mapTable: PropSculpt = (sculptor) => {
  const { rng } = sculptor;
  const wood = PALETTE.woodWeathered;
  const top = 0.5;
  sculptLegs(sculptor, 0.42, 0.27, top - 0.05, 0.07, shadeColour(wood, 0.8));
  sculptor.box([0.9, 0.035, 0.6], shadeColour(wood, 0.7), { at: [0, 0.12, 0] });
  sculptor.box([0.98, 0.05, 0.7], wood, { at: [0, top - 0.05, 0] });
  for (const z of [-0.35, 0.35]) sculptor.box([1.0, 0.025, 0.025], PALETTE.brass, { at: [0, top - 0.03, z], ...GLOSS });
  // The great chart, one corner drooping over the edge
  sculptor.box([0.8, 0.006, 0.54], shadeColour(PALETTE.paper, 1.05), { at: [-0.03, top, 0], turn: [0, 0.05, 0], mottle: 0.02 });
  const lap = top + 0.004;
  sculptor.facet([[-0.36, lap, 0.26], [-0.3, lap, 0.372], [0.1, lap, 0.372], [0.2, lap, 0.26]], shadeColour(PALETTE.paper, 1.02), { mottle: 0.02 });
  sculptor.sheet([[-0.3, lap, 0.372], [-0.27, top - 0.15, 0.385], [-0.06, top - 0.17, 0.388], [0.1, lap, 0.372]], shadeColour(PALETTE.paper, 0.92));
  const sheet = top + 0.0085;
  const coast = Array.from({ length: 11 }, (_, index): Vec3 => {
    const angle = (index / 11) * TAU;
    const reach = rng.range(0.75, 1.15);
    return [-0.05 + Math.sin(angle) * 0.19 * reach, sheet, 0.01 + Math.cos(angle) * 0.135 * reach];
  });
  const land = mixColours(PALETTE.oak, PALETTE.paper, 0.35);
  coast.forEach((point, index) => {
    const next = coast[(index + 1) % coast.length]!;
    sculptor.facet([[-0.05, sheet, 0.01], point, next], land, { mottle: 0 });
    sculptor.strut(point, next, 0.005, 0.005, PALETTE.seaDeep, { sides: 3 });
  });
  // A course in red to a place with no name, off the reef
  const course: Vec3[] = [[-0.02, sheet + 0.003, 0.03], [0.11, sheet + 0.003, 0.1], [0.19, sheet + 0.003, 0.02], [0.27, sheet + 0.003, -0.14]];
  sculptor.limb(course, 0.006, 0.006, PALETTE.crossRed, { sides: 3 });
  for (const turn of [0.8, -0.8]) sculptor.box([0.09, 0.008, 0.016], PALETTE.crossRed, { at: [0.28, sheet, -0.15], turn: [0, turn, 0] });
  // Dividers walking across it; a parallel rule; a compass; weights
  for (const foot of [[0.13, 0.12], [0.24, 0.06]] as const) sculptor.strut([foot[0], sheet, foot[1]], [0.2, top + 0.16, 0.12], 0.004, 0.012, PALETTE.brass, GLOSS);
  sculptor.lump([0.02, 0.022, 0.02], PALETTE.brass, { at: [0.2, top + 0.17, 0.12], ...GLOSS });
  sculptor.box([0.3, 0.012, 0.035], PALETTE.woodDark, { at: [-0.2, sheet, 0.2], turn: [0, 0.35, 0] });
  sculptor.tube(0.065, 0.06, 0.035, 10, PALETTE.brass, { at: [-0.33, sheet, -0.17], ...GLOSS });
  sculptor.tube(0.05, 0.05, 0.038, 10, PALETTE.salt, { at: [-0.33, sheet, -0.17] });
  sculptor.box([0.07, 0.005, 0.012], PALETTE.crossRed, { at: [-0.33, sheet + 0.039, -0.17], turn: [0, 0.7, 0] });
  sculptor.lathe([[0.045, 0], [0.05, 0.02], [0.02, 0.04], [0.026, 0.06]], 7, PALETTE.metalDark, { at: [0.36, top, 0.22], ...GLOSS });
  // More charts rolled on the shelf
  for (let roll = 0; roll < 5; roll++) sculptor.strut([-0.36, 0.19 + (roll > 2 ? 0.07 : 0), -0.14 + (roll % 3) * 0.12], [0.34, 0.19 + (roll > 2 ? 0.07 : 0), -0.12 + (roll % 3) * 0.12], 0.04, 0.04, shadeColour(PALETTE.paper, rng.range(0.8, 1.05)), { sides: 6, isOpenEnded: false });
};

export const HOUSEHOLD_CURIOS = {
  portrait: { sculpt: portrait },
  mirror: { sculpt: mirror },
  bookshelf: { sculpt: bookshelf },
  writing_desk: { sculpt: writingDesk },
  map_table: { sculpt: mapTable },
  piano: { sculpt: piano },
  grandfather_clock: { sculpt: grandfatherClock },
} satisfies Record<string, CurioRecipe>;
