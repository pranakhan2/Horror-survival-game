/**
 * How people move. The walk, the crouch and the fall are shared with the Changed,
 * who were people last month.
 */
import type { AnimationName } from '../../api';
import { BODY_JOINT, easeBetween, pulse, wander, type Rig } from '../rig';
import { HIP_HEIGHT, SHIN_LENGTH, SIDES, THIGH_LENGTH } from './anatomy';
import { DEFAULT_HELD_ITEMS, showHeldItems, type HeldItemFlags } from './heldItems';

const TAU = Math.PI * 2;

export interface GaitStyle {
  /** Two steps. */
  cycleSeconds: number;
  /** How far the thighs swing, in radians either way. */
  legSwing: number;
  armSwing: number;
  /** Roll of the hips and counter-turn of the shoulders; 1 is a brisk, easy walk. */
  sway: number;
}

const HUMAN_GAIT: GaitStyle = { cycleSeconds: 0.56, legSwing: 0.45, armSwing: 0.46, sway: 1 };
const WOMANS_GAIT: GaitStyle = { ...HUMAN_GAIT, armSwing: 0.42, sway: 1.35 };
const ELDERLY_GAIT: GaitStyle = { ...HUMAN_GAIT, legSwing: 0.36, armSwing: 0.28, sway: 0.7 };

/** Height of the hip above the ankle for a bent leg. */
function legReach(thigh: number, shin: number): number {
  return THIGH_LENGTH * Math.cos(thigh) + SHIN_LENGTH * Math.cos(thigh + shin);
}

export function poseBipedWalk(rig: Rig, time: number, gait: GaitStyle): void {
  const phase = (time / gait.cycleSeconds) * TAU;
  let longestReach = 0;
  for (const [side, sign] of SIDES) {
    const swing = Math.sin(phase) * sign; // 1 with this leg furthest forward
    const recovery = Math.max(0, Math.cos(phase) * sign); // the leg travelling forward, off the ground
    const thigh = -swing * gait.legSwing - 0.07 - recovery * 0.16;
    const shin = recovery * gait.legSwing * 1.9 + Math.max(0, -swing) * 0.12 + 0.07;
    rig.turn(`${side}Thigh`, thigh);
    rig.turn(`${side}Shin`, shin);
    // The foot stays level but for the heel striking in front and the toe pushing off behind
    rig.turn(`${side}Foot`, -(thigh + shin) * 0.9 - Math.max(0, swing) * 0.32 + Math.max(0, -swing) * 0.5 + recovery * 0.25);
    longestReach = Math.max(longestReach, legReach(thigh, shin));
    rig.turn(`${side}Skirt`, thigh * 0.62 + Math.sin(phase * 2 - 0.9) * 0.05 + 0.03, 0, sign * 0.03);
    rig.turn(`${side}UpperArm`, swing * gait.armSwing);
    rig.turn(`${side}Forearm`, -0.2 - Math.max(0, -swing) * gait.armSwing * 0.8);
    rig.turn(`${side}Hand`, Math.sin(phase - 0.6) * sign * -0.12);
  }
  // Keep the standing foot on the ground: this is where the bob of a real walk comes from
  rig.move(BODY_JOINT, Math.cos(phase) * 0.008 * gait.sway, (longestReach - THIGH_LENGTH - SHIN_LENGTH) * 0.62, 0);
  rig.turn('hips', 0.02, Math.sin(phase) * -0.13 * gait.sway, Math.cos(phase) * 0.045 * gait.sway);
  rig.turn('torso', 0.06, Math.sin(phase) * 0.27 * gait.sway, Math.cos(phase) * -0.055 * gait.sway);
  rig.turn('head', -0.05, Math.sin(phase) * -0.12 * gait.sway, 0);
}

export interface RunStyle {
  /** Two strides. */
  cycleSeconds: number;
  /** How far the thighs are thrown forward and back, in radians either way. */
  legSwing: number;
  armSwing: number;
  /** Forward lean of the whole body, in radians. */
  lean: number;
  /** Height gained while both feet are off the ground, in tiles. */
  flight: number;
}

/** Long, hurried strides that throw him about: a man in his good shoes, not an athlete. */
const HUMAN_RUN: RunStyle = { cycleSeconds: 0.62, legSwing: 0.82, armSwing: 0.8, lean: 0.24, flight: 0.075 };
const WOMANS_RUN: RunStyle = { ...HUMAN_RUN, cycleSeconds: 0.58, legSwing: 0.74, armSwing: 0.66 };
const ELDERLY_RUN: RunStyle = { cycleSeconds: 0.54, legSwing: 0.52, armSwing: 0.42, lean: 0.16, flight: 0.03 };
/** The forearms are carried folded up, not hanging as they do in a walk. */
const RUNNING_ELBOW = -1.25;

/** Both feet leave the ground between one step and the next; time 0 is the same moment of the stride as in the walk. */
export function poseBipedRun(rig: Rig, time: number, run: RunStyle): void {
  const phase = (time / run.cycleSeconds) * TAU;
  let longestReach = 0;
  for (const [side, sign] of SIDES) {
    const swing = Math.sin(phase) * sign; // 1 with this knee furthest forward
    const recovery = Math.max(0, Math.cos(phase) * sign); // coming through beneath him, folded up
    const push = Math.max(0, -swing);
    const thigh = -swing * run.legSwing - 0.2 - recovery * 0.35;
    const shin = 0.2 + recovery * (0.75 + run.legSwing) + push * 0.42 + Math.max(0, swing) * 0.3;
    rig.turn(`${side}Thigh`, thigh);
    rig.turn(`${side}Shin`, shin);
    rig.turn(`${side}Foot`, -(thigh + shin) * 0.75 + push * 0.75 + recovery * 0.35 - Math.max(0, swing) * 0.12);
    longestReach = Math.max(longestReach, legReach(thigh, shin));
    // Coat tails stream out behind, and flap at every footfall
    rig.turn(`${side}Skirt`, 0.42 + thigh * 0.4 + Math.sin(phase * 2 - 1.2 + sign * 0.5) * 0.16, 0, sign * (0.06 + Math.sin(phase * 2 + sign) * 0.03));
    rig.turn(`${side}UpperArm`, swing * run.armSwing + 0.12, 0, sign * 0.12);
    rig.turn(`${side}Forearm`, RUNNING_ELBOW * (0.45 + run.armSwing * 0.55) - Math.max(0, -swing) * 0.4, 0, sign * -0.18);
  }
  // Lowest as the weight comes down on a leg, highest with the legs at full stretch
  const height = Math.sin(phase) ** 2 * run.flight - (1 - Math.sin(phase) ** 2) * 0.012;
  rig.move(BODY_JOINT, Math.cos(phase) * 0.014, (longestReach - THIGH_LENGTH - SHIN_LENGTH) * 0.85 + height, 0);
  rig.turn('hips', run.lean * 0.35, Math.sin(phase) * -0.2, Math.cos(phase) * 0.06);
  rig.turn('torso', run.lean + Math.sin(phase * 2 + 0.6) * 0.05, Math.sin(phase) * 0.42, Math.cos(phase) * -0.08);
  // Head up, eyes ahead, whatever the shoulders are doing
  rig.turn('head', -run.lean * 1.35, Math.sin(phase) * -0.2, 0);
}

/** Seconds between one look back and the next while running. */
const LOOK_BACK_SECONDS = 3.4;

/** Now and then the fugitive has to know how close it is. The first look comes soon. */
function lookBack(rig: Rig, time: number): void {
  const moment = time % LOOK_BACK_SECONDS;
  const side = Math.floor(time / LOOK_BACK_SECONDS) % 2 === 0 ? 1 : -1;
  const look = pulse(moment, 1.1, 1.4, 2.05) * side;
  rig.turn('torso', 0, look * 0.4, 0);
  rig.turn('head', Math.abs(look) * 0.1, look * 1.25, look * -0.1);
}

/** Folds the legs so the hips sink by a natural amount; 0 stands, 1 is a deep crouch. */
export function poseCrouch(rig: Rig, depth: number): void {
  const bend = depth * 1.25;
  rig.move('hips', 0, legReach(-bend, bend * 2) - THIGH_LENGTH - SHIN_LENGTH, -Math.sin(bend) * 0.03);
  for (const [side] of SIDES) {
    rig.turn(`${side}Thigh`, -bend);
    rig.turn(`${side}Shin`, bend * 2);
    rig.turn(`${side}Foot`, -bend);
    rig.turn(`${side}Skirt`, -bend * 0.35);
  }
}

/** Knees go, then the whole body tips forward and lies still. Ends centred on its tile. */
export function poseCollapse(rig: Rig, time: number, direction: 1 | -1 = 1): void {
  const buckle = easeBetween(time, 0, 0.42) * (1 - easeBetween(time, 0.42, 0.85));
  const topple = easeBetween(time, 0.3, 0.88) ** 1.5;
  const settle = pulse(time, 0.86, 0.91, 1);
  poseCrouch(rig, buckle * 0.85);
  rig.turn(BODY_JOINT, topple * 1.5 * direction, 0, topple * 0.1);
  rig.move(BODY_JOINT, 0, topple * 0.112 + settle * 0.018, -topple * 0.6 * direction);
  rig.turn('torso', buckle * 0.5 - topple * 0.05, topple * 0.12, 0);
  rig.turn('head', topple * -0.2 + buckle * 0.4, topple * 0.8, 0);
  // One arm flung out ahead, the other beside him
  rig.turn('leftUpperArm', -topple * 2.35 - buckle * 0.5, 0, topple * 0.4);
  rig.turn('leftForearm', -topple * 0.45 - buckle * 0.4);
  rig.turn('rightUpperArm', topple * 0.12 - buckle * 0.5, 0, -topple * 0.4);
  rig.turn('rightForearm', topple * 0.1);
  rig.turn('rightThigh', -topple * 0.12, 0, -topple * 0.28);
  rig.turn('rightShin', topple * 0.35);
  for (const [side] of SIDES) {
    rig.turn(`${side}Foot`, topple * 1.1);
    rig.turn(`${side}Skirt`, topple * 0.06);
  }
}

export interface Bearing {
  isElderly: boolean;
  isWoman: boolean;
}

export function poseHuman(rig: Rig, animation: AnimationName, time: number, bearing: Bearing, held: HeldItemFlags): void {
  // Nobody huddles in the dark with a lit lantern in his lap
  showHeldItems(rig, animation === 'dormant' ? DEFAULT_HELD_ITEMS : held, animation === 'attack');
  if (bearing.isElderly && animation !== 'die' && animation !== 'dormant') {
    rig.turn('torso', 0.2);
    rig.turn('head', -0.14);
    for (const [side] of SIDES) rig.turn(`${side}UpperArm`, -0.14);
  }
  switch (animation) {
    case 'idle':
      poseIdle(rig, time);
      break;
    case 'walk':
      poseBipedWalk(rig, time, bearing.isElderly ? ELDERLY_GAIT : bearing.isWoman ? WOMANS_GAIT : HUMAN_GAIT);
      break;
    case 'run':
      poseBipedRun(rig, time, bearing.isElderly ? ELDERLY_RUN : bearing.isWoman ? WOMANS_RUN : HUMAN_RUN);
      lookBack(rig, time);
      if (held.carriesLight) swingLight(rig, time, held.lightKind === 'lantern');
      return;
    case 'attack':
      if (held.attackStyle === 'firearm') poseShot(rig, time);
      else poseSwing(rig, time);
      return;
    case 'hurt':
      poseFlinch(rig, time);
      break;
    case 'die':
      poseCollapse(rig, time);
      return;
    case 'dormant':
      poseHuddle(rig, time);
      return;
  }
  if (held.carriesLight) raiseLight(rig, time, held.lightKind === 'lantern');
}

/** Seconds between one glance over the shoulder and the next. */
const GLANCE_SECONDS = 9;

function poseIdle(rig: Rig, time: number): void {
  const breath = Math.sin(time * 1.9);
  // Weight goes slowly from one hip to the other, and the unloaded knee softens
  const lean = Math.sin(time * 0.42) + Math.sin(time * 0.17) * 0.4;
  const shift = Math.sign(lean) * Math.min(1, Math.abs(lean) * 1.6);
  rig.move('hips', shift * 0.014, -Math.abs(shift) * 0.003, 0);
  rig.turn('hips', 0, shift * 0.04, shift * 0.03);
  for (const [side, sign] of SIDES) {
    const slack = Math.max(0, -shift * sign);
    rig.turn(`${side}Thigh`, -slack * 0.2, 0, -shift * 0.05);
    rig.turn(`${side}Shin`, slack * 0.32);
    rig.turn(`${side}Foot`, -slack * 0.12, slack * sign * 0.15, 0);
    rig.turn(`${side}UpperArm`, breath * 0.02 - 0.03, 0, sign * (breath * 0.012 + 0.02));
    rig.turn(`${side}Forearm`, -0.12 + wander(time * 0.4, sign) * 0.04);
    rig.turn(`${side}Skirt`, -slack * 0.06 + Math.sin(time * 0.9 + sign) * 0.015);
  }
  rig.scale('torso', 1 + breath * 0.006, 1 + breath * 0.008, 1 + breath * 0.016);
  const moment = time % GLANCE_SECONDS;
  const glance = pulse(moment, 3.2, 3.9, 5.4) - pulse(moment, 5.0, 5.8, 7.4);
  rig.turn('torso', breath * 0.01, glance * 0.2, shift * -0.05);
  rig.turn('head', wander(time * 0.45, 9) * 0.05, glance * 0.75 + wander(time * 0.5, 2) * 0.1, shift * 0.02);
}

/** The bearer of a light keeps it up and steady, whatever the rest of him is doing. */
function raiseLight(rig: Rig, time: number, isLantern: boolean): void {
  rig.steady('rightUpperArm', isLantern ? -0.75 : -0.28, 0, -0.16, 0.85);
  rig.steady('rightForearm', isLantern ? -0.75 : -0.98, 0, 0, 0.85);
  // A lantern hangs plumb from the fist; a flashlight is pointed at the ground ahead
  rig.turn('rightHand', isLantern ? 0.1 : 0.05, 0, 0);
  if (isLantern) rig.turn('held_light', 1.4 + Math.sin(time * 5) * 0.07, 0, Math.sin(time * 3.7) * 0.05);
  else rig.turn('held_light', wander(time * 1.3, 3) * 0.05, wander(time, 6) * 0.05, 0);
}

/** No time to hold it steady now: it is thrust out ahead and goes where the arm goes. */
function swingLight(rig: Rig, time: number, isLantern: boolean): void {
  const phase = (time / HUMAN_RUN.cycleSeconds) * TAU;
  const jolt = Math.sin(phase * 2 + 0.6);
  rig.steady('rightUpperArm', (isLantern ? -0.8 : -0.5) + Math.sin(phase) * 0.22, 0, -0.24, 0.8);
  rig.steady('rightForearm', (isLantern ? -0.7 : -0.95) + jolt * 0.16, 0, 0, 0.8);
  rig.turn('rightHand', 0.1, 0, 0);
  if (isLantern) rig.turn('held_light', 1.4 + jolt * 0.38, 0, Math.sin(phase + 0.8) * 0.32);
  else rig.turn('held_light', jolt * 0.2, Math.sin(phase) * 0.26, 0);
}

/** Right arm back over the shoulder, a step in, and the whole body behind the blow. */
function poseSwing(rig: Rig, time: number): void {
  const windUp = pulse(time, 0, 0.16, 0.25);
  const strike = pulse(time, 0.15, 0.27, 0.5);
  rig.turn('hips', 0, windUp * -0.3 + strike * 0.3, 0);
  rig.turn('torso', strike * 0.3 - windUp * 0.14, windUp * -0.5 + strike * 0.5, windUp * -0.08);
  rig.turn('head', strike * -0.12, windUp * 0.65 - strike * 0.6, 0);
  rig.turn('rightUpperArm', windUp * -2.55 + strike * -1.15, 0, windUp * -0.35 + strike * 0.25);
  rig.turn('rightForearm', windUp * -1.35 - strike * 0.12);
  rig.turn('rightHand', windUp * -0.3 + strike * 0.55);
  rig.turn('leftUpperArm', -windUp * 0.95 + strike * 0.45, 0, (windUp + strike) * 0.2);
  rig.turn('leftForearm', -0.8 * (windUp + strike));
  const stance = Math.max(windUp * 0.5, strike);
  rig.turn('leftThigh', -stance * 0.62);
  rig.turn('leftShin', stance * 0.6);
  rig.turn('leftFoot', stance * 0.02);
  rig.turn('rightThigh', stance * 0.34);
  rig.turn('rightShin', stance * 0.12);
  rig.turn('rightFoot', stance * -0.1);
  rig.turn('leftSkirt', -stance * 0.35);
  rig.turn('rightSkirt', stance * 0.22);
  rig.move(BODY_JOINT, 0, -stance * 0.035, strike * 0.14 - windUp * 0.04);
}

/** Both hands up, a held breath, and the kick of it. */
function poseShot(rig: Rig, time: number): void {
  const aim = easeBetween(time, 0, 0.14) * (1 - easeBetween(time, 0.4, 0.5));
  const kick = pulse(time, 0.2, 0.23, 0.38);
  rig.turn('hips', 0, aim * -0.25, 0);
  rig.turn('torso', aim * 0.05 - kick * 0.12, aim * 0.1, 0);
  rig.turn('head', aim * 0.06, aim * 0.15, aim * -0.08);
  rig.turn('rightUpperArm', aim * -1.42 - kick * 0.22, aim * 0, aim * 0.2);
  rig.turn('rightForearm', aim * -0.14 - kick * 0.3);
  rig.turn('leftUpperArm', aim * -1.3 - kick * 0.2, 0, aim * -0.5);
  rig.turn('leftForearm', aim * -0.4 - kick * 0.2, aim * -0.3, 0);
  rig.turn('leftThigh', -aim * 0.28);
  rig.turn('leftShin', aim * 0.3);
  rig.turn('rightThigh', aim * 0.18);
  rig.turn('rightFoot', aim * -0.14);
  rig.move(BODY_JOINT, 0, -aim * 0.012, -kick * 0.03);
}

function poseFlinch(rig: Rig, time: number): void {
  const flinch = pulse(time, 0, 0.09, 0.35);
  poseCrouch(rig, flinch * 0.28);
  rig.turn('torso', flinch * 0.12, flinch * 0.5, flinch * 0.15);
  rig.turn('head', flinch * 0.35, -flinch * 0.35, flinch * 0.15);
  rig.turn('leftUpperArm', -flinch * 1.5, 0, flinch * 0.1);
  rig.turn('leftForearm', -flinch * 1.7);
  rig.turn('rightUpperArm', -flinch * 0.6, 0, -flinch * 0.45);
  rig.turn('rightForearm', -flinch * 0.7);
  rig.move(BODY_JOINT, 0, 0, -flinch * 0.12);
}

/** Sitting on the ground, arms round the knees, face hidden. */
function poseHuddle(rig: Rig, time: number): void {
  const breath = Math.sin(time * 1.5);
  rig.move('hips', 0, -HIP_HEIGHT + 0.115, -0.12);
  for (const [side, sign] of SIDES) {
    rig.turn(`${side}Thigh`, -2.3, 0, sign * -0.04);
    rig.turn(`${side}Shin`, 2.05);
    rig.turn(`${side}Foot`, 0.12);
    // Coat tails and skirts spread flat on the ground
    rig.turn(`${side}Skirt`, -1.62, 0, sign * 0.06);
    rig.scale(`${side}Skirt`, 1, 1, 0.4);
    rig.turn(`${side}UpperArm`, -1.05, 0, sign * 0.03);
    rig.turn(`${side}Forearm`, -0.35, 0, sign * -1.0);
  }
  rig.turn('torso', 0.4 + breath * 0.02);
  rig.turn('head', 0.45 + breath * 0.02, wander(time * 0.3, 3) * 0.12, 0);
}
