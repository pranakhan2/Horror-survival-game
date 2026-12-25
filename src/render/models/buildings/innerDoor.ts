/**
 * Doors between rooms: a frame the size of one tile, filled in above the lintel to the
 * height of the walls, with a leaf hung in it. Seen the same from either side.
 */
import type * as THREE from 'three';
import { Rng } from '../../../core/rng';
import { PALETTE } from '../../palette';
import { mixColours, Sculptor, shadeColour } from '../geometry';
import { DOOR_HEIGHT, DOOR_WIDTH, WALL_THICKNESS } from './walls';

/** Between the lowest and tallest house walls. */
export const INNER_WALL_HEIGHT = 1.7;
const TILE = 1;
/** Opens towards +Z, stopping short of the jamb. */
const OPEN_ANGLE = -1.45;
/** From the latch edge to the knob: far enough in to clear the reveal when seen at a slant. */
const KNOB_INSET = 0.13;
const GLOSS = { surface: 'gloss' } as const;

/** `isSturdy` gives the iron-bound door of a room somebody meant to keep shut. */
export function buildInnerDoor(isSturdy: boolean): THREE.Group {
  const sculptor = new Sculptor(new Rng(isSturdy ? 1692 : 1846));
  sculptFrame(sculptor, isSturdy);
  const door = sculptor.build({ groundShade: 0.75 });
  door.name = isSturdy ? 'inner_door_sturdy' : 'inner_door';

  const width = DOOR_WIDTH - 0.03;
  if (isSturdy) sculptBoundLeaf(sculptor, width);
  else sculptPanelledLeaf(sculptor, width);
  const leaf = sculptor.build({ groundShade: 0.75 });
  leaf.name = 'leaf';
  leaf.position.x = -width / 2;
  leaf.userData['closedAngle'] = 0;
  leaf.userData['openAngle'] = OPEN_ANGLE;
  door.add(leaf);
  return door;
}

function sculptFrame(sculptor: Sculptor, isSturdy: boolean): void {
  const wall = isSturdy ? PALETTE.stoneDark : mixColours(PALETTE.plaster, PALETTE.oak, 0.12);
  const trim = isSturdy ? shadeColour(PALETTE.woodDark, 1.1) : mixColours(PALETTE.woodDark, PALETTE.roofTile, 0.25);
  const pier = (TILE - DOOR_WIDTH) / 2;
  for (const side of [-1, 1]) {
    sculptor.box([pier, INNER_WALL_HEIGHT, WALL_THICKNESS], wall, { at: [side * (TILE - pier) / 2, 0, 0], mottle: 0.03 });
    // Architrave on both faces, and the reveal between
    sculptor.box([0.075, DOOR_HEIGHT + 0.02, WALL_THICKNESS + 0.05], trim, { at: [side * (DOOR_WIDTH / 2 + 0.03), 0, 0] });
  }
  sculptor.box([DOOR_WIDTH, INNER_WALL_HEIGHT - DOOR_HEIGHT, WALL_THICKNESS], wall, { at: [0, DOOR_HEIGHT, 0], mottle: 0.03 });
  sculptor.box([DOOR_WIDTH + 0.17, 0.09, WALL_THICKNESS + 0.07], shadeColour(trim, 1.15), { at: [0, DOOR_HEIGHT, 0] });
  sculptor.box([DOOR_WIDTH, 0.015, WALL_THICKNESS + 0.03], shadeColour(trim, 0.8));
}

/** Leaves are sculpted from the hinge outwards along +X. */
function sculptPanelledLeaf(sculptor: Sculptor, width: number): void {
  const wood = mixColours(PALETTE.woodWeathered, PALETTE.roofTile, 0.3);
  const height = DOOR_HEIGHT - 0.03;
  const stile = 0.115;
  sculptor.box([width, height, 0.03], shadeColour(wood, 0.72), { at: [width / 2, 0.018, 0] });
  sculptor.box([KNOB_INSET + 0.03, height, 0.054], wood, { at: [width - (KNOB_INSET + 0.03) / 2, 0.018, 0], mottle: 0.04 });
  for (const x of [stile / 2, width / 2]) sculptor.box([x === width / 2 ? 0.085 : stile, height, 0.055], wood, { at: [x, 0.018, 0], mottle: 0.04 });
  for (const [y, rail] of [[0.018, 0.17], [0.58, 0.14], [height - 0.1, 0.118]] as const) sculptor.box([width - 0.004, rail, 0.056], shadeColour(wood, 1.06), { at: [width / 2, y, 0], mottle: 0.04 });
  for (const side of [-1, 1]) for (const [y, panel] of [[0.23, 0.3], [0.77, 0.48]] as const) {
    sculptor.box([width * 0.24, panel, 0.044], shadeColour(wood, 0.9), { at: [width / 2 + side * width * 0.215, y, 0], mottle: 0.04 });
  }
  for (const face of [-1, 1]) {
    sculptor.box([0.045, 0.15, 0.008], PALETTE.brass, { at: [width - KNOB_INSET, 0.58, face * 0.03], ...GLOSS });
    sculptor.lump([0.03, 0.03, 0.026], PALETTE.brass, { at: [width - KNOB_INSET, 0.675, face * 0.056], ...GLOSS });
    sculptor.box([0.01, 0.026, 0.004], PALETTE.soot, { at: [width - KNOB_INSET, 0.6, face * 0.035] });
  }
}

function sculptBoundLeaf(sculptor: Sculptor, width: number): void {
  const planks = 5;
  const height = DOOR_HEIGHT - 0.03;
  for (let plank = 0; plank < planks; plank++) {
    sculptor.box([width / planks - 0.008, height, 0.075], shadeColour(PALETTE.woodDark, sculptor.rng.range(0.95, 1.3)), { at: [(width * (plank + 0.5)) / planks, 0.018, 0] });
  }
  const iron = mixColours(PALETTE.metalDark, PALETTE.metalRust, 0.2);
  for (const face of [-1, 1]) {
    for (const y of [0.16, 0.66, 1.16]) {
      sculptor.box([width - 0.02, 0.085, 0.014], iron, { at: [width / 2, y, face * 0.042], ...GLOSS });
      for (let stud = 0; stud < 5; stud++) sculptor.lump([0.017, 0.017, 0.012], PALETTE.metalPale, { at: [(width * (stud + 0.5)) / 5, y + 0.042, face * 0.052], ...GLOSS });
    }
    sculptor.box([0.15, 0.2, 0.016], iron, { at: [width - KNOB_INSET - 0.03, 0.8, face * 0.044], ...GLOSS });
    sculptor.box([0.022, 0.055, 0.006], PALETTE.monsterDark, { at: [width - KNOB_INSET - 0.03, 0.83, face * 0.054] });
    // A ring to pull it by, if it should ever let you
    const ring = Array.from({ length: 9 }, (_, index) => {
      const angle = (index / 8) * Math.PI * 2;
      return [width - KNOB_INSET - 0.03 + Math.sin(angle) * 0.05, 0.93 - 0.05 + Math.cos(angle) * 0.05, face * 0.066] as const;
    });
    sculptor.limb(ring, 0.01, 0.01, PALETTE.metalPale, GLOSS);
  }
}
