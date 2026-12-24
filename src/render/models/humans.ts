/**
 * The living: the player in his funeral suit, and islanders of every build.
 *
 * People stand about 1.2 units tall. Their joints:
 *   body > hips > torso > head
 *                 torso > leftUpperArm > leftForearm   (and right)
 *          hips > leftThigh > leftShin                 (and right)
 *          hips > leftSkirt, rightSkirt                (coat tails or a skirt, swinging with the legs)
 * Left is +X, because rest pose faces +Z.
 */
import * as THREE from 'three';
import { mixSeeds, Rng } from '../../core/rng';
import type { AnimatedModel, AnimationName } from '../api';
import { PALETTE } from '../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from './geometry';
import { BODY_JOINT, createAnimatedModel, easeBetween, pulse, RigTemplate, wander, type Rig } from './rig';

// ---------------------------------------------------------------------------
// Appearance
// ---------------------------------------------------------------------------

type HairStyle = 'short' | 'balding' | 'long' | 'bun' | 'bob' | 'curly';
type Hat = 'none' | 'flat_cap' | 'watch_cap' | 'souwester' | 'fedora' | 'headscarf';
type Garment = 'jumper' | 'overcoat' | 'oilskin' | 'cardigan' | 'overalls' | 'suit';

export interface HumanLook {
  /** Overall size; 1 is an average adult. */
  stature: number;
  /** Body width; 1 is average. */
  girth: number;
  isElderly: boolean;
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  beard: 'none' | 'stubble' | 'full';
  hat: Hat;
  hatColour: number;
  garment: Garment;
  garmentColour: number;
  /** Shirt, jumper or lining that shows at the chest. */
  innerColour: number;
  legwear: 'trousers' | 'skirt';
  legColour: number;
  shoeColour: number;
  accessory: 'none' | 'scarf' | 'glasses' | 'necktie' | 'shawl';
  accessoryColour: number;
}

export const HIP_HEIGHT = 0.56;
const THIGH_LENGTH = 0.27;
const SHIN_LENGTH = 0.25;
const SHOULDER_HEIGHT = 0.36;
const SHOULDER_REACH = 0.165;
const UPPER_ARM_LENGTH = 0.21;
const FOREARM_LENGTH = 0.2;

const PLAYER_LOOK: HumanLook = {
  stature: 1.03, girth: 1, isElderly: false,
  skin: PALETTE.skin[0], hair: PALETTE.hair[0], hairStyle: 'short', beard: 'stubble', hat: 'none', hatColour: 0,
  garment: 'overcoat', garmentColour: PALETTE.overcoat, innerColour: PALETTE.shirtWhite,
  legwear: 'trousers', legColour: PALETTE.funeralSuit, shoeColour: PALETTE.soot,
  accessory: 'necktie', accessoryColour: PALETTE.monsterDark,
};

/** Invents an islander. Each seed is one person, always the same. */
export function inventSurvivorLook(seed: number): HumanLook {
  const rng = new Rng(mixSeeds(seed, 0x5e1f));
  const isElderly = rng.chance(0.3);
  const wearsSkirt = rng.chance(0.38);
  const isLongHaired = wearsSkirt || rng.chance(0.2);
  const garment = rng.pick<Garment>(wearsSkirt ? ['overcoat', 'cardigan', 'jumper', 'cardigan'] : ['jumper', 'overcoat', 'oilskin', 'overalls', 'cardigan', 'oilskin']);
  const garmentColour = garment === 'oilskin'
    ? rng.pick([PALETTE.oakAutumn, PALETTE.brass, PALETTE.pine])
    : garment === 'overalls' ? PALETTE.denim : shadeColour(rng.pick(PALETTE.cloth), rng.range(0.85, 1.25));
  const hats: readonly Hat[] = wearsSkirt ? ['none', 'none', 'headscarf', 'watch_cap'] : garment === 'oilskin' ? ['souwester', 'watch_cap', 'none'] : ['none', 'none', 'flat_cap', 'watch_cap', 'fedora'];
  return {
    stature: rng.range(0.88, 1.07) * (isElderly ? 0.95 : 1),
    girth: rng.pick([0.85, 0.95, 1.05, 1.18, 1.32]),
    isElderly,
    skin: rng.pick(PALETTE.skin),
    hair: isElderly ? rng.pick([PALETTE.hair[3], PALETTE.salt]) : rng.pick(PALETTE.hair),
    hairStyle: isLongHaired ? rng.pick<HairStyle>(['long', 'bun', 'bob', 'curly']) : rng.pick<HairStyle>(isElderly ? ['balding', 'short', 'balding'] : ['short', 'short', 'curly', 'balding']),
    beard: wearsSkirt ? 'none' : rng.pick(['none', 'none', 'stubble', 'full', 'full']),
    hat: rng.pick(hats),
    hatColour: garment === 'oilskin' ? garmentColour : shadeColour(rng.pick([...PALETTE.cloth, PALETTE.crossRed, PALETTE.hullBlue]), 0.95),
    garment, garmentColour,
    innerColour: rng.pick([PALETTE.shirtWhite, PALETTE.linen, PALETTE.crossRed, PALETTE.hullBlue, PALETTE.oakAutumn]),
    legwear: wearsSkirt ? 'skirt' : 'trousers',
    legColour: shadeColour(rng.pick([...PALETTE.cloth, PALETTE.denim]), 0.82),
    shoeColour: rng.pick([PALETTE.woodDark, PALETTE.soot, PALETTE.tyre]),
    accessory: rng.pick(wearsSkirt ? ['none', 'scarf', 'shawl', 'glasses'] : ['none', 'none', 'scarf', 'glasses']),
    accessoryColour: rng.pick([PALETTE.crossRed, PALETTE.hullBlue, PALETTE.linen, PALETTE.oakAutumn]),
  };
}

// ---------------------------------------------------------------------------
// Sculpting
// ---------------------------------------------------------------------------

const SIDE_NAMES = [['left', 1], ['right', -1]] as const;

/** Builds the jointed template for one person. */
export function sculptHuman(look: HumanLook, seed: number): RigTemplate {
  const rig = new RigTemplate(new Rng(seed));
  const { girth } = look;
  const isLongCoat = look.garment === 'overcoat' || look.garment === 'oilskin';
  const hipWidth = 0.088 * Math.sqrt(girth);

  rig.joint('hips', BODY_JOINT, [0, HIP_HEIGHT, 0], (sculptor) => {
    const colour = isLongCoat ? look.garmentColour : look.legColour;
    sculptor.lathe([[0.125, -0.07], [0.135, 0.02], [0.125, 0.09]], 8, colour, { stretch: [girth, 0.78 * girth] });
  });

  rig.joint('torso', 'hips', [0, 0.06, 0], (sculptor) => sculptTorso(sculptor, look));
  rig.joint('head', 'torso', [0, SHOULDER_HEIGHT + 0.045, look.isElderly ? 0.035 : 0.01], (sculptor) => sculptHead(sculptor, look));

  for (const [side, sign] of SIDE_NAMES) {
    const sleeve = look.garment === 'overalls' ? look.innerColour : look.garmentColour;
    rig.joint(`${side}UpperArm`, 'torso', [sign * SHOULDER_REACH * (0.65 + girth * 0.35), SHOULDER_HEIGHT - 0.045, 0], (sculptor) => {
      sculptor.lathe([[0.056, -0.03], [0.062, 0], [0.045, 0.035], [0, 0.05]], 6, sleeve);
      sculptor.tube(0.045, 0.056, UPPER_ARM_LENGTH, 6, sleeve, { at: [0, -UPPER_ARM_LENGTH, 0] });
    }, [0, 0, sign * 0.13]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -UPPER_ARM_LENGTH, 0], (sculptor) => {
      sculptor.tube(0.041, 0.047, FOREARM_LENGTH * 0.85, 6, sleeve, { at: [0, -FOREARM_LENGTH * 0.85, 0] });
      sculptor.box([0.055, 0.085, 0.065], look.skin, { at: [0, -FOREARM_LENGTH - 0.055, 0.005], taper: [1, 0.85] });
      sculptor.box([0.022, 0.05, 0.025], look.skin, { at: [-sign * 0.028, -FOREARM_LENGTH - 0.03, 0.03] });
    }, [-0.16, 0, 0]);
    rig.joint(`${side}Thigh`, 'hips', [sign * hipWidth, -0.03, 0], (sculptor) => {
      sculptor.tube(0.058, 0.076 * Math.sqrt(girth), THIGH_LENGTH, 6, look.legColour, { at: [0, -THIGH_LENGTH, 0] });
    });
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -THIGH_LENGTH, 0], (sculptor) => {
      const isBareLegged = look.legwear === 'skirt';
      const stocking = shadeColour(look.legColour, 0.7);
      const hasBoots = look.garment === 'oilskin' || look.garment === 'overalls';
      sculptor.tube(isBareLegged ? 0.036 : 0.05, isBareLegged ? 0.046 : 0.056, SHIN_LENGTH, 6, isBareLegged ? stocking : look.legColour, { at: [0, -SHIN_LENGTH, 0] });
      if (hasBoots) sculptor.tube(0.056, 0.064, SHIN_LENGTH * 0.62, 6, look.shoeColour, { at: [0, -SHIN_LENGTH, 0] });
      sculptor.box([0.08, 0.055, 0.17], look.shoeColour, { at: [0, -SHIN_LENGTH - 0.015, 0.032], taper: [0.85, 0.75] });
    });
    if (look.legwear === 'skirt' || isLongCoat) {
      rig.joint(`${side}Skirt`, 'hips', [0, 0.05, 0], (sculptor) => sculptSkirtHalf(sculptor, look, sign, isLongCoat));
    }
  }
  return rig;
}

/** Half of a coat's tails or a skirt, split front and back so it can swing with its leg. */
function sculptSkirtHalf(sculptor: Sculptor, look: HumanLook, sign: number, isCoat: boolean): void {
  const colour = isCoat ? look.garmentColour : look.legColour;
  const length = isCoat ? 0.36 : 0.4;
  const [waist, hem] = [0.128 * look.girth, (isCoat ? 0.185 : 0.2) * (0.6 + look.girth * 0.4)];
  const steps = 5;
  const pointAt = (step: number, isHem: boolean): Vec3 => {
    // From just off the front centre line, round the side, to the back centre line.
    const angle = (isCoat ? 0.16 : 0) + (step / steps) * (Math.PI - (isCoat ? 0.16 : 0));
    const radius = isHem ? hem : waist;
    return [sign * Math.sin(angle) * radius, isHem ? -length : 0, Math.cos(angle) * radius * 0.82];
  };
  for (let step = 0; step < steps; step++) {
    sculptor.sheet([pointAt(step, false), pointAt(step + 1, false), pointAt(step + 1, true), pointAt(step, true)], colour);
  }
}

function sculptTorso(sculptor: Sculptor, look: HumanLook): void {
  const { girth, garment, garmentColour } = look;
  const depth = 0.7 * (0.55 + girth * 0.45);
  const belly = 0.128 * girth;
  const isStoutBellied = girth > 1.15;
  const main = garment === 'overalls' ? look.innerColour : garmentColour;
  sculptor.lathe([[belly * 0.98, 0], [belly * (isStoutBellied ? 1.12 : 1), 0.1], [0.14 * (0.6 + girth * 0.4), 0.24], [0.148 * (0.6 + girth * 0.4), SHOULDER_HEIGHT - 0.07], [0.06, SHOULDER_HEIGHT + 0.015]], 8, main, { stretch: [1.05, depth], wobble: 0.003 });
  sculptor.tube(0.045, 0.042, 0.08, 6, look.skin, { at: [0, SHOULDER_HEIGHT - 0.015, 0.008] });
  const chest = 0.148 * depth * (0.6 + girth * 0.4);
  const frontAt = (height: number): number => (height < 0.16 ? belly * (isStoutBellied ? 1.12 : 1) * depth : chest) * 0.98;

  if (garment === 'overcoat' || garment === 'suit' || garment === 'cardigan') {
    // Open neck with shirt, lapels either side
    sculptor.facet([[-0.045, SHOULDER_HEIGHT - 0.005, chest * 0.62], [0, 0.12, frontAt(0.12) + 0.012], [0.045, SHOULDER_HEIGHT - 0.005, chest * 0.62]], look.innerColour);
    for (const side of [-1, 1]) {
      const lapel: Vec3[] = [[side * 0.045, SHOULDER_HEIGHT + 0.005, chest * 0.66], [side * 0.004, 0.11, frontAt(0.11) + 0.016], [side * 0.082, 0.24, chest + 0.008]];
      sculptor.sheet(lapel, shadeColour(garmentColour, 1.28));
    }
  }
  if (garment === 'overcoat' || garment === 'oilskin') {
    sculptor.lathe([[0.078, 0], [0.09, 0.045]], 7, shadeColour(garmentColour, 1.15), { at: [0, SHOULDER_HEIGHT - 0.03, -0.008], stretch: [1.05, 0.95] }); // turned-up collar
    for (const height of [0.03, 0.1]) sculptor.lump([0.012, 0.012, 0.008], PALETTE.brass, { at: [0.03, height, frontAt(height) + 0.012] });
  }
  if (garment === 'jumper' || garment === 'oilskin') sculptor.tube(0.066, 0.056, 0.045, 7, garment === 'jumper' ? shadeColour(garmentColour, 0.82) : look.innerColour, { at: [0, SHOULDER_HEIGHT - 0.015, 0.004] });
  if (garment === 'jumper') sculptor.lathe([[0.15 * girth, 0], [0.142 * girth, 0.05]], 8, shadeColour(garmentColour, 0.82), { at: [0, -0.03, 0], stretch: [1, depth] });
  if (garment === 'overalls') {
    sculptor.box([0.17, 0.21, 0.02], garmentColour, { at: [0, 0.04, frontAt(0.1) + 0.004] });
    sculptor.lathe([[belly * 1.1, 0], [belly * 1.08, 0.075]], 8, garmentColour, { at: [0, -0.02, 0], stretch: [1.02, depth * 1.02] });
    for (const side of [-1, 1]) sculptor.strut([side * 0.07, 0.24, chest + 0.012], [side * 0.075, SHOULDER_HEIGHT - 0.005, 0.02], 0.014, 0.014, garmentColour);
  }

  switch (look.accessory) {
    case 'necktie':
      sculptor.box([0.032, 0.19, 0.014], look.accessoryColour, { at: [0, 0.13, chest * 0.86], turn: [-0.13, 0, 0], taper: [0.55, 1] });
      break;
    case 'scarf':
      sculptor.lathe([[0.075, 0], [0.09, 0.03], [0.07, 0.065]], 7, look.accessoryColour, { at: [0, SHOULDER_HEIGHT - 0.03, 0] });
      sculptor.box([0.05, 0.2, 0.022], look.accessoryColour, { at: [0.05, 0.14, chest + 0.01] });
      break;
    case 'shawl':
      sculptor.lathe([[0.2, 0], [0.17, 0.09], [0.07, 0.16]], 8, look.accessoryColour, { at: [0, SHOULDER_HEIGHT - 0.14, 0], stretch: [1.02, 0.8], wobble: 0.008 });
      break;
    default:
      break;
  }
}

function sculptHead(sculptor: Sculptor, look: HumanLook): void {
  const { skin, hair } = look;
  // Skull and jaw; origin is the top of the neck.
  sculptor.lathe([[0.045, 0], [0.074, 0.035], [0.086, 0.1], [0.082, 0.155], [0.045, 0.2]], 8, skin, { stretch: [0.92, 1.05], mottle: 0.04 });
  sculptor.box([0.024, 0.04, 0.034], shadeColour(skin, 0.94), { at: [0, 0.075, 0.09], taper: [0.6, 0.4] });
  for (const side of [-1, 1]) {
    sculptor.box([0.02, 0.018, 0.012], PALETTE.monsterDark, { at: [side * 0.034, 0.107, 0.08] });
    sculptor.box([0.03, 0.009, 0.014], shadeColour(hair, 0.85), { at: [side * 0.034, 0.133, 0.081] });
    sculptor.box([0.014, 0.035, 0.025], skin, { at: [side * 0.08, 0.085, 0] });
  }
  if (look.accessory === 'glasses') {
    for (const side of [-1, 1]) sculptor.box([0.045, 0.036, 0.008], PALETTE.glassDark, { at: [side * 0.034, 0.097, 0.092], surface: 'gloss' });
    sculptor.box([0.13, 0.008, 0.01], PALETTE.metalDark, { at: [0, 0.122, 0.089] });
  }
  sculptBeard(sculptor, look);
  sculptHair(sculptor, look);
  sculptHat(sculptor, look);
}

function sculptBeard(sculptor: Sculptor, look: HumanLook): void {
  if (look.beard === 'none') return;
  const isFull = look.beard === 'full';
  const colour = isFull ? look.hair : mixColours(look.skin, look.hair, 0.45);
  sculptor.lathe([[isFull ? 0.03 : 0.045, isFull ? -0.045 : -0.002], [0.076, 0.03], [0.083, 0.068]], 8, colour, { at: [0, 0, 0.007], stretch: [0.95, 1.06] });
}

function sculptHair(sculptor: Sculptor, look: HumanLook): void {
  const colour = look.hair;
  const cap = (base: number, set: number): void =>
    sculptor.lathe([[0.09, base], [0.097, 0.15], [0.07, 0.205], [0, 0.222]], 8, colour, { at: [0, 0, set], stretch: [0.95, 1.02], wobble: 0.004 });
  switch (look.hairStyle) {
    case 'balding':
      sculptor.lathe([[0.087, 0.075], [0.091, 0.14]], 8, colour, { at: [0, 0, -0.02], stretch: [0.98, 0.95] });
      break;
    case 'short':
      cap(0.13, -0.014);
      sculptor.box([0.14, 0.09, 0.03], colour, { at: [0, 0.06, -0.078], taper: [1.05, 1] });
      break;
    case 'long':
      cap(0.12, -0.014);
      sculptor.box([0.17, 0.2, 0.06], colour, { at: [0, -0.06, -0.065], taper: [0.95, 1.1], wobble: 0.006 });
      for (const side of [-1, 1]) sculptor.box([0.028, 0.17, 0.075], colour, { at: [side * 0.083, -0.03, -0.025] });
      break;
    case 'bob':
      cap(0.12, -0.012);
      sculptor.lathe([[0.1, 0.02], [0.102, 0.13]], 8, colour, { at: [0, 0, -0.035], stretch: [0.98, 0.8] });
      break;
    case 'bun':
      cap(0.12, -0.014);
      sculptor.lump([0.045, 0.045, 0.045], colour, { at: [0, 0.17, -0.1] });
      break;
    case 'curly':
      for (let curl = 0; curl < 8; curl++) {
        const angle = Math.PI * (0.42 + (curl / 7) * 1.16); // ear to ear, round the back
        sculptor.lump([0.045, 0.045, 0.045], colour, { at: [Math.sin(angle) * 0.078, 0.09 + (curl % 2) * 0.05, Math.cos(angle) * 0.078] });
      }
      cap(0.15, -0.01);
      break;
  }
}

function sculptHat(sculptor: Sculptor, look: HumanLook): void {
  const colour = look.hatColour;
  const crown = 0.145;
  switch (look.hat) {
    case 'none':
      break;
    case 'flat_cap':
      sculptor.lathe([[0.1, 0], [0.108, 0.035], [0.06, 0.075]], 8, colour, { at: [0, crown, 0], turn: [0.1, 0, 0], stretch: [0.95, 1.12] });
      sculptor.box([0.14, 0.014, 0.075], shadeColour(colour, 0.8), { at: [0, crown + 0.002, 0.115], turn: [0.18, 0, 0], taper: [0.8, 0.8] });
      break;
    case 'watch_cap':
      sculptor.lathe([[0.098, 0], [0.102, 0.045], [0.1, 0.05], [0.075, 0.1], [0.02, 0.12]], 8, colour, { at: [0, crown - 0.022, -0.004] });
      sculptor.lathe([[0.104, 0], [0.105, 0.04]], 8, shadeColour(colour, 0.8), { at: [0, crown - 0.026, -0.004] });
      break;
    case 'souwester':
      sculptor.lathe([[0.16, -0.02], [0.105, 0.012], [0.09, 0.07], [0.03, 0.105]], 8, colour, { at: [0, crown, -0.025], turn: [-0.14, 0, 0], stretch: [0.95, 1.15] });
      break;
    case 'fedora':
      sculptor.lathe([[0.155, 0], [0.15, 0.014], [0.098, 0.018], [0.088, 0.09], [0.05, 0.1]], 9, colour, { at: [0, crown, 0], stretch: [0.95, 1.08], turn: [0.07, 0, 0] });
      sculptor.lathe([[0.1, 0], [0.098, 0.022]], 9, shadeColour(colour, 0.55), { at: [0, crown + 0.018, 0.001], stretch: [0.96, 1.09], turn: [0.07, 0, 0] });
      break;
    case 'headscarf':
      sculptor.lathe([[0.096, 0], [0.103, 0.05], [0.085, 0.1], [0.03, 0.125]], 8, colour, { at: [0, 0.112, -0.012] });
      sculptor.sheet([[-0.085, 0.13, -0.05], [0.085, 0.13, -0.05], [0.02, -0.03, -0.115], [-0.02, -0.03, -0.115]], colour);
      sculptor.lump([0.022, 0.018, 0.02], colour, { at: [0, -0.002, 0.07] });
      break;
  }
}

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

/** Seconds for a left and a right step. People cover about a tile every third of a second, so this is brisk. */
const WALK_CYCLE_SECONDS = 0.56;

export interface GaitStyle {
  cycleSeconds: number;
  legSwing: number;
  armSwing: number;
  /** Vertical bob in units. */
  bob: number;
}

const HUMAN_GAIT: GaitStyle = { cycleSeconds: WALK_CYCLE_SECONDS, legSwing: 0.62, armSwing: 0.55, bob: 0.028 };

/** The two-legged walk shared by everything that still remembers being human. */
export function poseBipedWalk(rig: Rig, time: number, gait: GaitStyle): void {
  const phase = (time / gait.cycleSeconds) * Math.PI * 2;
  for (const [side, sign] of SIDE_NAMES) {
    const swing = Math.sin(phase) * sign;
    // The knee folds as the leg comes forward, and straightens to land.
    const recovery = Math.max(0, Math.cos(phase) * sign);
    rig.turn(`${side}Thigh`, -swing * gait.legSwing - 0.06);
    rig.turn(`${side}Shin`, recovery * gait.legSwing * 1.7 + 0.12);
    rig.turn(`${side}Skirt`, -swing * gait.legSwing * 0.45);
    rig.turn(`${side}UpperArm`, swing * gait.armSwing);
    rig.turn(`${side}Forearm`, -0.25 - Math.max(0, -swing) * gait.armSwing * 0.7);
  }
  rig.move(BODY_JOINT, 0, Math.abs(Math.cos(phase)) * gait.bob - gait.bob * 0.7, 0);
  rig.turn('hips', 0, Math.sin(phase) * 0.12, Math.cos(phase) * 0.03);
  rig.turn('torso', 0.09, -Math.sin(phase) * 0.2, 0);
  rig.turn('head', -0.06, Math.sin(phase) * 0.08, 0);
}

/** Folds the legs so the hips sink by a natural amount; 0 stands, 1 is a deep crouch. */
export function poseCrouch(rig: Rig, depth: number): void {
  const bend = depth * 1.25;
  const drop = (THIGH_LENGTH + SHIN_LENGTH) * (1 - Math.cos(bend));
  rig.move('hips', 0, -drop, -Math.sin(bend) * 0.03);
  for (const [side] of SIDE_NAMES) {
    rig.turn(`${side}Thigh`, -bend);
    rig.turn(`${side}Shin`, bend * 2);
    rig.turn(`${side}Skirt`, -bend * 0.35);
  }
}

/** Knees go, then the whole body tips forward and lies still. Ends centred on its tile. */
export function poseCollapse(rig: Rig, time: number, direction: 1 | -1 = 1): void {
  const buckle = easeBetween(time, 0, 0.42) * (1 - easeBetween(time, 0.42, 0.85) * 0.75);
  const topple = easeBetween(time, 0.3, 0.88) ** 1.5;
  poseCrouch(rig, buckle * 0.85);
  rig.turn(BODY_JOINT, topple * 1.48 * direction, 0, topple * 0.12);
  rig.move(BODY_JOINT, 0, topple * 0.115, -topple * 0.55 * direction);
  const settle = pulse(time, 0.86, 0.91, 1);
  rig.move(BODY_JOINT, 0, settle * 0.03, 0);
  rig.turn('torso', buckle * 0.5, topple * 0.18, 0);
  rig.turn('head', topple * -0.25 + buckle * 0.4, topple * 0.7, 0);
  rig.turn('leftUpperArm', -topple * 2.3, 0, topple * 0.35);
  rig.turn('leftForearm', -topple * 0.5);
  rig.turn('rightUpperArm', topple * 0.15, 0, -topple * 0.45);
  rig.turn('rightThigh', -topple * 0.35);
  rig.turn('rightShin', topple * 0.75);
}

function poseHuman(rig: Rig, animation: AnimationName, time: number, isElderly: boolean): void {
  if (isElderly && animation !== 'die') {
    rig.turn('torso', 0.17);
    rig.turn('head', -0.12);
  }
  switch (animation) {
    case 'idle': {
      const breath = Math.sin(time * 1.9);
      rig.scale('torso', 1 + breath * 0.008, 1 + breath * 0.012, 1 + breath * 0.02);
      rig.turn('torso', breath * 0.012, wander(time * 0.6, 1) * 0.05, wander(time * 0.5, 4) * 0.02);
      rig.turn('head', wander(time * 0.45, 9) * 0.08, wander(time * 0.55, 2) * 0.32, 0);
      rig.turn('hips', 0, 0, wander(time * 0.5, 4) * -0.012);
      rig.turn('leftUpperArm', breath * 0.025 + 0.03);
      rig.turn('rightUpperArm', -breath * 0.02 + 0.02);
      break;
    }
    case 'walk':
      poseBipedWalk(rig, time, HUMAN_GAIT);
      break;
    case 'attack': {
      const windUp = pulse(time, 0, 0.16, 0.26);
      const strike = pulse(time, 0.15, 0.28, 0.5);
      rig.turn('torso', strike * 0.32 - windUp * 0.12, windUp * -0.55 + strike * 0.6, 0);
      rig.turn('rightUpperArm', windUp * -2.7 + strike * -1.25, 0, windUp * -0.25);
      rig.turn('rightForearm', windUp * -1.1 - strike * 0.1);
      rig.turn('leftUpperArm', -windUp * 0.9 + strike * 0.5);
      rig.turn('leftForearm', -0.7 * (windUp + strike));
      rig.turn('leftThigh', -strike * 0.5);
      rig.turn('leftShin', strike * 0.35);
      rig.turn('rightThigh', strike * 0.38);
      rig.move(BODY_JOINT, 0, -strike * 0.03, strike * 0.14 - windUp * 0.05);
      break;
    }
    case 'hurt': {
      const flinch = pulse(time, 0, 0.09, 0.35);
      poseCrouch(rig, flinch * 0.25);
      rig.turn('torso', -flinch * 0.35, flinch * 0.4, 0);
      rig.turn('head', flinch * 0.45, -flinch * 0.3, 0);
      rig.turn('leftUpperArm', -flinch * 1.2, 0, flinch * 0.3);
      rig.turn('leftForearm', -flinch * 1.5);
      rig.turn('rightUpperArm', -flinch * 0.7, 0, -flinch * 0.4);
      rig.move(BODY_JOINT, 0, 0, -flinch * 0.12);
      break;
    }
    case 'die':
      poseCollapse(rig, time);
      break;
    case 'dormant': {
      // Sitting on the ground, arms round the knees
      const breath = Math.sin(time * 1.5);
      rig.move('hips', 0, -HIP_HEIGHT + 0.09, -0.12);
      for (const [side, sign] of SIDE_NAMES) {
        rig.turn(`${side}Thigh`, -2.25, 0, sign * -0.04);
        rig.turn(`${side}Shin`, 2.1);
        rig.turn(`${side}Skirt`, -0.95, 0, sign * 0.06);
        rig.turn(`${side}UpperArm`, -1.0, 0, sign * 0.05);
        rig.turn(`${side}Forearm`, -0.62, sign * -0.5, 0);
      }
      rig.turn('torso', 0.36 + breath * 0.02);
      rig.turn('head', 0.42 + breath * 0.02, wander(time * 0.3, 3) * 0.12, 0);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Entry points
// ---------------------------------------------------------------------------

const templateCache = new Map<string, RigTemplate>();

function createHuman(cacheKey: string, look: HumanLook, seed: number): AnimatedModel {
  let template = templateCache.get(cacheKey);
  if (!template) {
    template = sculptHuman(look, seed);
    templateCache.set(cacheKey, template);
  }
  const model = createAnimatedModel(template, (rig, animation, time) => poseHuman(rig, animation, time, look.isElderly));
  return wrapWithStature(model, look.stature);
}

/** Sizes a person inside a clean root, so the view may scale or turn the root freely. */
export function wrapWithStature(model: AnimatedModel, stature: number): AnimatedModel {
  const root = new THREE.Group();
  model.root.scale.setScalar(stature);
  root.add(model.root);
  return { ...model, root };
}

export function createPlayerModel(): AnimatedModel {
  return createHuman('player', PLAYER_LOOK, 1978);
}

export function createSurvivorModel(appearanceSeed: number): AnimatedModel {
  return createHuman(`survivor:${appearanceSeed}`, inventSurvivorLook(appearanceSeed), mixSeeds(appearanceSeed, 7));
}
