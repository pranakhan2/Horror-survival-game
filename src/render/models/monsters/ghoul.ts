/**
 * Ghouls (`gaunt_hound`): Pickman's models. Rubbery, dog-faced and hunched, they
 * lope on long forelimbs and hooved feet, and stand upright when something interests them.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor } from '../geometry';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

const SIDES = [['left', 1], ['right', -1]] as const;
const HIDE = PALETTE.ghoulHide;
const BELLY = mixColours(PALETTE.ghoulHide, PALETTE.monsterPale, 0.35);
const MOULD = mixColours(PALETTE.ghoulHide, PALETTE.moss, 0.55);

export function sculptGhoul(lookIndex: number): RigTemplate {
  const rig = new RigTemplate(new Rng(1926 + lookIndex));

  rig.joint('hips', BODY_JOINT, [0, 0.52, -0.24], (sculptor) => {
    sculptor.lump([0.14, 0.13, 0.17], HIDE, { detail: 1, wobble: 0.008 });
  });
  // The spine pitches forward: rest pose is a crouched prowl, weight on the knuckles.
  rig.joint('torso', 'hips', [0, 0.04, 0.03], (sculptor) => sculptTorso(sculptor), [0.95, 0, 0]);
  rig.joint('head', 'torso', [0, 0.54, 0.01], (sculptor) => sculptSkull(sculptor), [-0.78, 0, 0]);
  rig.joint('jaw', 'head', [0, 0.06, 0.09], (sculptor) => {
    sculptor.box([0.085, 0.03, 0.19], HIDE, { at: [0, -0.035, 0.08], taper: [0.85, 0.95] });
    for (let tooth = 0; tooth < 4; tooth++) for (const side of [-1, 1]) sculptor.cone(0.009, 0.03, 3, PALETTE.bone, { at: [side * 0.032, -0.008, 0.04 + tooth * 0.04] });
    sculptor.box([0.04, 0.012, 0.13], PALETTE.blood, { at: [0, -0.008, 0.07] });
  }, [0.22, 0, 0]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.17, 0.42, 0.03], (sculptor) => {
      sculptor.lump([0.075, 0.075, 0.08], HIDE);
      sculptor.tube(0.036, 0.052, 0.33, 6, HIDE, { at: [0, -0.33, 0], wobble: 0.004 });
    }, [-1.25, 0, sign * 0.1]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.33, 0], (sculptor) => {
      sculptor.lump([0.042, 0.045, 0.045], HIDE);
      sculptor.tube(0.03, 0.038, 0.33, 6, HIDE, { at: [0, -0.33, 0], wobble: 0.004 });
      sculptor.box([0.075, 0.05, 0.08], shadeColour(HIDE, 0.82), { at: [0, -0.37, 0.015] });
      for (let claw = -1; claw <= 1; claw++) {
        sculptor.limb([[claw * 0.027, -0.345, 0.05], [claw * 0.036, -0.345, 0.105], [claw * 0.04, -0.375, 0.145]], 0.015, 0.004, claw === 0 ? PALETTE.bone : shadeColour(PALETTE.bone, 0.85), { sides: 3 });
      }
    }, [0.12, 0, 0]);
    rig.joint(`${side}Thigh`, 'hips', [sign * 0.1, -0.02, 0.0], (sculptor) => {
      sculptor.lump([0.062, 0.11, 0.1], HIDE, { at: [0, -0.08, 0.01] });
      sculptor.tube(0.04, 0.062, 0.24, 6, HIDE, { at: [0, -0.24, 0] });
    }, [-0.72, 0, sign * 0.1]);
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -0.24, 0], (sculptor) => {
      sculptor.tube(0.026, 0.042, 0.23, 5, HIDE, { at: [0, -0.23, 0] });
    }, [1.45, 0, 0]);
    // The hock and cloven hoof
    rig.joint(`${side}Hoof`, `${side}Shin`, [0, -0.23, 0], (sculptor) => {
      sculptor.lump([0.032, 0.032, 0.035], HIDE);
      sculptor.tube(0.024, 0.026, 0.13, 5, shadeColour(HIDE, 0.88), { at: [0, -0.13, 0] });
      for (const toe of [-1, 1]) sculptor.box([0.032, 0.05, 0.085], PALETTE.soot, { at: [toe * 0.019, -0.175, 0.02], taper: [0.8, 0.6] });
    }, [-0.78, 0, 0]);
  }
  return rig;
}

function sculptTorso(sculptor: Sculptor): void {
  // Starved waist, deep barrel of ribs, a knobbed spine down the back (local -Z is the back)
  sculptor.lathe([[0.1, -0.02], [0.085, 0.1], [0.135, 0.27], [0.155, 0.4], [0.08, 0.52]], 8, HIDE, { stretch: [1.05, 1], wobble: 0.008, mottle: 0.1 });
  sculptor.lathe([[0.07, 0.02], [0.07, 0.1], [0.115, 0.27], [0.125, 0.38], [0.05, 0.48]], 7, BELLY, { at: [0, 0, 0.038] });
  for (let rib = 0; rib < 4; rib++) {
    const height = 0.2 + rib * 0.055;
    const reach = 0.125 + rib * 0.009;
    for (const side of [-1, 1]) sculptor.limb([[side * 0.03, height + 0.05, -reach], [side * (reach + 0.018), height + 0.015, 0], [side * 0.075, height - 0.02, reach + 0.02]], 0.013, 0.007, shadeColour(BELLY, 1.05), { sides: 3 });
  }
  for (let knob = 0; knob < 8; knob++) {
    const height = 0.02 + knob * 0.065;
    const back = height < 0.15 ? 0.09 : 0.1 + Math.min(1, (height - 0.15) / 0.2) * 0.055;
    sculptor.lump([0.024, 0.028, 0.026], MOULD, { at: [0, height, -back] });
  }
  // Mats of grave-mould and coarse hair on the shoulders
  for (let tuft = 0; tuft < 9; tuft++) {
    const x = sculptor.rng.range(-0.12, 0.12);
    const height = sculptor.rng.range(0.34, 0.5);
    sculptor.sheet([[x - 0.025, height, -0.12], [x + 0.025, height, -0.12], [x * 1.3, height - 0.08, -0.215]], MOULD);
  }
}

function sculptSkull(sculptor: Sculptor): void {
  sculptor.lump([0.09, 0.095, 0.115], HIDE, { at: [0, 0.075, 0.02], detail: 1, wobble: 0.005 });
  sculptor.tube(0.075, 0.06, 0.14, 6, HIDE, { at: [0, -0.06, -0.02], turn: [0.25, 0, 0] });
  // Long muzzle, wrinkled, with a flat wet nose
  sculptor.box([0.105, 0.075, 0.2], HIDE, { at: [0, 0.048, 0.155], taper: [0.7, 0.92], wobble: 0.004 });
  sculptor.box([0.06, 0.035, 0.03], PALETTE.soot, { at: [0, 0.085, 0.25], surface: 'gloss' });
  for (let tooth = 0; tooth < 4; tooth++) for (const side of [-1, 1]) sculptor.cone(0.01, tooth === 3 ? 0.05 : 0.032, 3, PALETTE.bone, { at: [side * 0.042, 0.05, 0.115 + tooth * 0.038], turn: [Math.PI, 0, 0] });
  for (const side of [-1, 1]) {
    // Ragged pointed ears and small, clever, forward-facing eyes
    sculptor.sheet([[side * 0.05, 0.14, 0.0], [side * 0.09, 0.105, -0.045], [side * 0.15, 0.23, -0.075]], shadeColour(HIDE, 0.85));
    sculptor.sheet([[side * 0.05, 0.14, 0.0], [side * 0.075, 0.15, -0.05], [side * 0.15, 0.23, -0.075]], HIDE);
    sculptor.lump([0.03, 0.02, 0.025], PALETTE.monsterDark, { at: [side * 0.048, 0.105, 0.11] });
    sculptor.lump([0.013, 0.012, 0.012], PALETTE.crossRed, { at: [side * 0.05, 0.106, 0.133], surface: 'gloss', wobble: 0 });
  }
}

const LOPE_SECONDS = 0.5;
const GALLOP_SECONDS = 0.38;

/** Flat out, belly low: gathered into a knot, then stretched to its whole length with nothing touching the ground. */
function poseGallop(rig: Rig, time: number): void {
  const phase = (time / GALLOP_SECONDS) * Math.PI * 2;
  const gather = Math.sin(phase);
  rig.move(BODY_JOINT, 0, 0.05 + Math.sin(phase + 0.9) * 0.085, gather * 0.08);
  rig.turn(BODY_JOINT, Math.cos(phase) * 0.22);
  rig.turn('torso', 0.2 - gather * 0.26, 0, Math.sin(phase * 0.5) * 0.05);
  rig.turn('head', -0.08 - Math.cos(phase) * 0.24 + gather * 0.14);
  rig.turn('jaw', 0.4 + gather * 0.16);
  SIDES.forEach(([side], index) => {
    const lag = index * 0.4;
    const reach = Math.sin(phase - lag);
    rig.turn(`${side}UpperArm`, -reach * 1.0 - 0.08);
    rig.turn(`${side}Forearm`, -Math.max(0, Math.cos(phase - lag)) * 1.0);
    rig.turn(`${side}Thigh`, reach * 1.0 + 0.08);
    rig.turn(`${side}Shin`, Math.max(0, -Math.cos(phase - lag)) * 0.75 - reach * 0.5);
    rig.turn(`${side}Hoof`, reach * 0.45);
  });
}

export function poseGhoul(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'idle': {
      const breath = Math.sin(time * 3.1);
      rig.scale('torso', 1 + breath * 0.02, 1, 1 + breath * 0.03);
      // Scenting the air, then listening
      const sniff = Math.max(0, wander(time * 0.7, 3));
      rig.turn('torso', -sniff * 0.3, wander(time * 0.5, 2) * 0.12, 0);
      rig.turn('head', -sniff * 0.35 + Math.sin(time * 9) * 0.03 * sniff, wander(time * 0.8, 6) * 0.5, wander(time * 0.6, 1) * 0.25);
      rig.turn('jaw', Math.max(0, breath) * 0.08);
      for (const [side] of SIDES) rig.turn(`${side}UpperArm`, sniff * 0.28);
      break;
    }
    case 'walk': {
      const phase = (time / LOPE_SECONDS) * Math.PI * 2;
      const gather = Math.sin(phase); // +1 stretched out, -1 gathered beneath
      rig.move(BODY_JOINT, 0, 0.055 + Math.sin(phase + 0.9) * 0.075, gather * 0.05);
      rig.turn(BODY_JOINT, Math.cos(phase) * 0.17);
      rig.turn('torso', 0.12 - gather * 0.16);
      rig.turn('head', 0.05 - Math.cos(phase) * 0.22);
      rig.turn('jaw', 0.18 + gather * 0.1);
      SIDES.forEach(([side], index) => {
        const lag = index * 0.45; // one of each pair lands just after the other
        const reach = Math.sin(phase - lag);
        rig.turn(`${side}UpperArm`, -reach * 0.72 - 0.05);
        rig.turn(`${side}Forearm`, -Math.max(0, Math.cos(phase - lag)) * 0.75);
        rig.turn(`${side}Thigh`, reach * 0.75 + 0.05);
        rig.turn(`${side}Shin`, Math.max(0, -Math.cos(phase - lag)) * 0.55 - reach * 0.4);
        rig.turn(`${side}Hoof`, reach * 0.35);
      });
      break;
    }
    case 'run':
      poseGallop(rig, time);
      break;
    case 'attack': {
      const rear = pulse(time, 0, 0.17, 0.28);
      const lunge = pulse(time, 0.17, 0.3, 0.5);
      rig.turn('torso', -rear * 0.85 + lunge * 0.05);
      rig.turn('head', rear * 0.35 - lunge * 0.1);
      rig.turn('jaw', rear * 0.7 + pulse(time, 0.17, 0.24, 0.31) * 0.6);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, rear * -1.0 - lunge * 0.75, 0, sign * rear * 0.45);
        rig.turn(`${side}Forearm`, -rear * 0.8 + lunge * 0.1);
        rig.turn(`${side}Thigh`, lunge * 0.5);
        rig.turn(`${side}Shin`, -lunge * 0.4);
      }
      rig.move(BODY_JOINT, 0, rear * 0.05 + lunge * 0.08, lunge * 0.34 - rear * 0.08);
      break;
    }
    case 'hurt': {
      const flinch = pulse(time, 0, 0.08, 0.35);
      rig.turn('torso', flinch * 0.25, flinch * 0.45, 0);
      rig.turn('head', -flinch * 0.5, flinch * 0.7, flinch * 0.4);
      rig.turn('jaw', flinch * 0.6);
      rig.move(BODY_JOINT, 0, -flinch * 0.05, -flinch * 0.18);
      break;
    }
    case 'die': {
      const crumple = easeBetween(time, 0, 0.5);
      const roll = easeBetween(time, 0.25, 0.85);
      rig.move(BODY_JOINT, roll * 0.3, -crumple * 0.12 + roll * 0.17, 0);
      rig.turn(BODY_JOINT, 0, 0, -roll * 1.42);
      rig.turn('torso', crumple * 0.35);
      rig.turn('head', roll * 0.5, 0, roll * 0.2);
      rig.turn('jaw', roll * 0.35);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -crumple * 0.25 + roll * 0.3 * sign);
        rig.turn(`${side}Forearm`, -roll * 0.75);
        rig.turn(`${side}Thigh`, roll * (0.45 + sign * 0.3));
        rig.turn(`${side}Shin`, roll * 0.3);
      }
      break;
    }
    case 'dormant': {
      // Squatting over something, gnawing
      const gnaw = Math.sin(time * 6) * Math.max(0, Math.sin(time * 0.9));
      rig.move(BODY_JOINT, 0, -0.2, 0.02);
      rig.turn('torso', 0.2 + gnaw * 0.03);
      rig.turn('head', 0.75 + gnaw * 0.1);
      rig.turn('jaw', gnaw * 0.18);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}Thigh`, -0.62, 0, sign * 0.28);
        rig.turn(`${side}Shin`, 0.95);
        rig.turn(`${side}Hoof`, -0.33);
        rig.turn(`${side}UpperArm`, 0.35, 0, sign * -0.15);
        rig.turn(`${side}Forearm`, -1.5);
      }
      break;
    }
  }
}

