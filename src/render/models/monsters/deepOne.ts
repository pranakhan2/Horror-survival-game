/**
 * Deep Ones (`tide_horror`): full-grown dwellers of Y'ha-nthlei. Grey-green and
 * scaled, white of belly, with the prodigious bulging eyes of fish that never
 * close. They hop, sometimes on two legs and sometimes on four, and they are in no hurry.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';
import { sculptWebbedHand } from './changed';

const SIDES = [['left', 1], ['right', -1]] as const;
const SCALE = PALETTE.deepOneScale;
const DARK = PALETTE.deepOneScaleDark;
const BELLY = PALETTE.deepOneBelly;
const FIN = mixColours(PALETTE.deepOneScale, PALETTE.crossRed, 0.35);

export function sculptDeepOne(): RigTemplate {
  const rig = new RigTemplate(new Rng(1840));
  rig.joint('hips', BODY_JOINT, [0, 0.74, -0.08], (sculptor) => {
    sculptor.lump([0.27, 0.22, 0.25], SCALE, { detail: 1, wobble: 0.014, topColour: DARK });
    sculptor.lump([0.2, 0.17, 0.17], BELLY, { at: [0, -0.01, 0.1], wobble: 0.012 });
  });
  rig.joint('torso', 'hips', [0, 0.1, 0], (sculptor) => sculptTrunk(sculptor), [0.42, 0, 0]);
  rig.joint('head', 'torso', [0, 0.64, 0.1], (sculptor) => sculptFishHead(sculptor), [-0.32, 0, 0]);
  rig.joint('jaw', 'head', [0, 0.0, 0.06], (sculptor) => {
    sculptor.box([0.36, 0.075, 0.28], BELLY, { at: [0, -0.075, 0.12], taper: [1.04, 1], wobble: 0.008 });
    sculptor.box([0.29, 0.012, 0.22], PALETTE.blood, { at: [0, 0.002, 0.12] });
    for (let tooth = 0; tooth < 7; tooth++) sculptor.cone(0.014, 0.045, 3, PALETTE.bone, { at: [-0.135 + tooth * 0.045, -0.003, 0.245 - Math.abs(tooth - 3) * 0.012] });
  }, [0.08, 0, 0]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.33, 0.46, 0.04], (sculptor) => {
      sculptor.lump([0.14, 0.14, 0.14], SCALE, { topColour: DARK });
      sculptor.tube(0.075, 0.108, 0.4, 7, SCALE, { at: [0, -0.4, 0], wobble: 0.008 });
      sculptFin(sculptor, [[0, -0.06, -0.09], [0, -0.38, -0.07], [sign * 0.05, -0.27, -0.25]]);
    }, [-0.5, 0, sign * 0.3]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.4, 0], (sculptor) => {
      sculptor.lump([0.082, 0.082, 0.085], SCALE);
      sculptor.tube(0.056, 0.09, 0.36, 7, SCALE, { at: [0, -0.36, 0], wobble: 0.008 });
      sculptFin(sculptor, [[0, -0.02, -0.07], [0, -0.34, -0.05], [sign * 0.03, -0.12, -0.24]]);
      sculptor.within({ at: [0, -0.33, 0] }, () => sculptWebbedHand(sculptor, [0, 0, 0.01], 0.31, SCALE));
      for (let claw = 0; claw < 4; claw++) {
        const spread = (claw / 3 - 0.5) * 1.1;
        const tip: Vec3 = [0.012, -0.33 - 0.31 * (0.98 - Math.abs(spread) * 0.22), 0.01 + Math.sin(spread) * 0.31 * 0.72];
        sculptor.strut(tip, [tip[0], tip[1] - 0.05, tip[2] + spread * 0.05], 0.012, 0.002, PALETTE.monsterDark, { sides: 3 });
      }
    }, [-0.55, 0, 0]);
    // Great folded frog legs
    rig.joint(`${side}Thigh`, 'hips', [sign * 0.2, -0.04, 0.02], (sculptor) => {
      sculptor.lump([0.125, 0.2, 0.15], SCALE, { at: [0, -0.14, 0], topColour: DARK, wobble: 0.012 });
      sculptor.tube(0.078, 0.12, 0.4, 7, SCALE, { at: [0, -0.4, 0] });
    }, [-1.0, sign * 0.34, 0]);
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -0.4, 0], (sculptor) => {
      sculptor.lump([0.08, 0.08, 0.085], SCALE);
      sculptor.tube(0.05, 0.085, 0.38, 6, shadeColour(SCALE, 0.92), { at: [0, -0.38, 0] });
      sculptFin(sculptor, [[0, -0.05, -0.07], [0, -0.34, -0.045], [0, -0.2, -0.2]]);
    }, [1.75, 0, 0]);
    rig.joint(`${side}Foot`, `${side}Shin`, [0, -0.38, 0], (sculptor) => sculptWebbedFoot(sculptor), [-0.75, 0, 0]);
  }
  return rig;
}

function sculptFin(sculptor: Sculptor, corners: readonly Vec3[]): void {
  sculptor.sheet(corners, FIN, { mottle: 0.12 });
}

function sculptTrunk(sculptor: Sculptor): void {
  const { rng } = sculptor;
  sculptor.lathe([[0.22, -0.06], [0.27, 0.12], [0.34, 0.34], [0.33, 0.48], [0.2, 0.64], [0.12, 0.7]], 9, SCALE, { stretch: [1.06, 0.82], wobble: 0.014, mottle: 0.12 });
  sculptor.lathe([[0.17, -0.05], [0.21, 0.12], [0.26, 0.33], [0.24, 0.47], [0.13, 0.6]], 8, BELLY, { at: [0, 0, 0.085], stretch: [1, 0.86], wobble: 0.01, mottle: 0.06 });
  // Belly creases
  for (let crease = 0; crease < 4; crease++) sculptor.box([0.24 + crease * 0.035, 0.012, 0.02], shadeColour(BELLY, 0.7), { at: [0, 0.03 + crease * 0.1, 0.262 + crease * 0.017] });
  // Plates of darker scale down the back and shoulders
  for (let scale = 0; scale < 22; scale++) {
    const height = rng.range(0.05, 0.6);
    const angle = Math.PI + rng.range(-1.35, 1.35);
    const radius = 0.24 + Math.sin(Math.min(1, height / 0.45) * 1.5) * 0.1 - Math.max(0, height - 0.48) * 0.9;
    const at: Vec3 = [Math.sin(angle) * radius * 1.06, height, Math.cos(angle) * radius * 0.82];
    sculptor.lump([0.055, 0.045, 0.028], DARK, { at, turn: [0, angle, 0], surface: 'gloss' });
  }
  // The ridged back: a spined sail from neck to tail
  const spines = 7;
  const spineAt = (index: number, isTip: boolean): Vec3 => {
    const progress = index / (spines - 1);
    const height = 0.68 - progress * 0.72;
    const back = 0.12 + Math.sin(Math.min(1, progress * 1.25) * Math.PI * 0.62) * 0.18;
    const reach = isTip ? 0.1 + Math.sin(progress * Math.PI) * 0.13 : 0;
    return [0, height - (isTip ? 0.05 : 0), -back - reach];
  };
  for (let spine = 0; spine < spines; spine++) {
    sculptor.strut(spineAt(spine, false), spineAt(spine, true), 0.02, 0.005, PALETTE.bone, { sides: 3 });
    if (spine > 0) {
      const [here, before] = [spineAt(spine, true), spineAt(spine - 1, true)];
      sculptor.sheet([spineAt(spine - 1, false), before, [0, (here[1] + before[1]) / 2, (here[2] + before[2]) / 2 + 0.05], here, spineAt(spine, false)], FIN, { mottle: 0.12 });
    }
  }
  // Gills either side of where a neck would be
  for (const side of [-1, 1]) {
    for (let gill = 0; gill < 3; gill++) sculptor.box([0.02, 0.13, 0.022], PALETTE.blood, { at: [side * (0.205 + gill * 0.022), 0.48 - gill * 0.012, 0.15 - gill * 0.05], turn: [0.2, 0, side * 0.42] });
  }
}

function sculptFishHead(sculptor: Sculptor): void {
  // Broad and flat like a frog's, snout pushed forward, eyes bulging from the corners
  sculptor.lump([0.22, 0.16, 0.24], SCALE, { at: [0, 0.075, 0.03], detail: 1, wobble: 0.01, topColour: DARK });
  sculptor.box([0.38, 0.11, 0.27], SCALE, { at: [0, 0.0, 0.18], taper: [0.76, 0.8], wobble: 0.008, topColour: DARK });
  sculptor.box([0.4, 0.028, 0.29], shadeColour(BELLY, 0.92), { at: [0, -0.012, 0.185] }); // lipless upper edge
  for (const side of [-1, 1]) {
    sculptor.lump([0.082, 0.086, 0.082], PALETTE.unblinkingEye, { at: [side * 0.185, 0.15, 0.115], detail: 1, surface: 'gloss', wobble: 0.001, mottle: 0.03 });
    sculptor.lump([0.03, 0.05, 0.036], PALETTE.monsterDark, { at: [side * 0.238, 0.16, 0.162], surface: 'gloss', wobble: 0 });
    sculptor.lump([0.085, 0.034, 0.08], DARK, { at: [side * 0.17, 0.215, 0.09] });
    sculptor.box([0.014, 0.012, 0.03], PALETTE.monsterDark, { at: [side * 0.05, 0.1, 0.285] });
    // Ear-fins
    sculptFin(sculptor, [[side * 0.2, 0.1, -0.03], [side * 0.18, -0.03, -0.06], [side * 0.36, 0.02, -0.17], [side * 0.35, 0.16, -0.16]]);
  }
}

function sculptWebbedFoot(sculptor: Sculptor): void {
  sculptor.box([0.11, 0.06, 0.17], SCALE, { at: [0, -0.06, 0.03], taper: [0.8, 0.8] });
  const toes = 4;
  const tipAt = (toe: number): Vec3 => {
    const spread = (toe / (toes - 1) - 0.5) * 1.25;
    return [Math.sin(spread) * 0.36, -0.052, 0.05 + Math.cos(spread) * 0.34];
  };
  for (let toe = 0; toe < toes; toe++) {
    const tip = tipAt(toe);
    sculptor.strut([tip[0] * 0.15, -0.03, 0.06], tip, 0.03, 0.012, SCALE, { sides: 4 });
    sculptor.strut(tip, [tip[0] * 1.12, -0.062, tip[2] + 0.045], 0.012, 0.002, PALETTE.monsterDark, { sides: 3 });
    if (toe > 0) {
      const before = tipAt(toe - 1);
      sculptor.sheet([[0, -0.045, 0.05], [before[0] * 0.85, -0.052, before[2] * 0.87], [tip[0] * 0.85, -0.052, tip[2] * 0.87]], FIN);
    }
  }
}

const HOP_SECONDS = 0.8;

/** Straightens the folded legs: 0 is the resting squat, 1 is full extension. */
function extendLegs(rig: Rig, amount: number): void {
  for (const [side] of SIDES) {
    rig.turn(`${side}Thigh`, amount * 0.85);
    rig.turn(`${side}Shin`, -amount * 1.3);
    rig.turn(`${side}Foot`, amount * 0.9);
  }
}

/** Bounds as it does when walking, only faster. */
const RUN_PACE = 1.35;

export function poseDeepOne(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'run':
      poseDeepOne(rig, 'walk', time * RUN_PACE);
      break;
    case 'idle': {
      const breath = Math.sin(time * 1.3);
      rig.scale('torso', 1 + breath * 0.02, 1 + breath * 0.01, 1 + breath * 0.035);
      rig.turn('torso', breath * 0.02, wander(time * 0.35, 1) * 0.1, 0);
      // The head turns in one slow piece, like something on a stalk
      rig.turn('head', wander(time * 0.3, 5) * 0.08, wander(time * 0.4, 2) * 0.5, 0);
      rig.turn('jaw', 0.06 + Math.max(0, breath) * 0.14);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, breath * 0.05 + sign * 0.06, 0, breath * sign * 0.03);
        rig.turn(`${side}Forearm`, wander(time * 0.6, sign * 3) * 0.12);
      }
      break;
    }
    case 'walk': {
      // A heavy hop: gather, spring, hang, land
      const cycle = (time / HOP_SECONDS) % 1;
      const gather = pulse(cycle, 0, 0.14, 0.26) + pulse(cycle, 0.74, 0.88, 1);
      const airborne = pulse(cycle, 0.18, 0.48, 0.8);
      const spring = pulse(cycle, 0.16, 0.34, 0.62);
      rig.move(BODY_JOINT, 0, airborne * 0.42 - gather * 0.13, 0);
      rig.turn(BODY_JOINT, spring * 0.2 - pulse(cycle, 0.5, 0.75, 1) * 0.12);
      extendLegs(rig, spring * 0.95 - gather * 0.22);
      rig.turn('torso', gather * 0.3 - airborne * 0.12);
      rig.turn('head', -gather * 0.25 - airborne * 0.1);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -airborne * 0.75 + gather * 0.35, 0, sign * airborne * 0.45);
        rig.turn(`${side}Forearm`, airborne * 0.25 - gather * 0.3);
      }
      break;
    }
    case 'attack': {
      const rise = pulse(time, 0, 0.26, 0.4);
      const rake = pulse(time, 0.26, 0.42, 0.7);
      extendLegs(rig, rise * 0.8 + rake * 0.25);
      rig.move(BODY_JOINT, 0, rise * 0.3, rake * 0.3 - rise * 0.05);
      rig.turn('torso', -rise * 0.5 + rake * 0.5);
      rig.turn('head', rise * 0.15 - rake * 0.35);
      rig.turn('jaw', rise * 0.35 + rake * 0.55);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -rise * 2.1 - rake * 0.85, 0, sign * (rise * 0.6 - rake * 0.25));
        rig.turn(`${side}Forearm`, -rise * 0.3 + rake * 0.35);
      }
      break;
    }
    case 'hurt': {
      const flinch = pulse(time, 0, 0.1, 0.4);
      rig.turn('torso', -flinch * 0.28, flinch * 0.35, 0);
      rig.turn('head', -flinch * 0.2, flinch * 0.45, 0);
      rig.turn('jaw', flinch * 0.6);
      rig.turn('leftUpperArm', -flinch * 0.6, 0, flinch * 0.5);
      rig.move(BODY_JOINT, 0, -flinch * 0.05, -flinch * 0.1);
      break;
    }
    case 'die': {
      const stagger = pulse(time, 0, 0.3, 0.8);
      const fall = easeBetween(time, 0.45, 1.25) ** 1.6;
      extendLegs(rig, stagger * 0.4 + fall * 0.55);
      rig.turn(BODY_JOINT, fall * 1.12, 0, fall * 0.16);
      rig.move(BODY_JOINT, 0, fall * 0.2, -fall * 0.8);
      rig.turn('torso', -stagger * 0.4 + fall * 0.05);
      rig.turn('head', stagger * 0.3 - fall * 0.35, fall * 0.4, 0);
      rig.turn('jaw', stagger * 0.6 + fall * 0.25);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, stagger * 0.4 - fall * 1.5, 0, sign * (stagger * 0.3 + fall * 0.5));
        rig.turn(`${side}Forearm`, fall * 0.35);
      }
      break;
    }
    case 'dormant': {
      // Crouched as if at the tide-line, hands on the ground, watching
      const breath = Math.sin(time * 0.8);
      rig.move(BODY_JOINT, 0, -0.2, 0);
      extendLegs(rig, -0.32);
      rig.turn('torso', 0.32 + breath * 0.02);
      rig.turn('head', -0.35);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -0.15, 0, sign * 0.1);
        rig.turn(`${side}Forearm`, 0.1);
      }
      break;
    }
  }
}
