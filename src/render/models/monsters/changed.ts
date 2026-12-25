/**
 * The Changed (`fogwalker`): islanders of the blood, half-turned in days instead of
 * decades. Narrow heads, unblinking eyes, gills that do not work yet, and the
 * Sunday clothes they had on. They shuffle, and they cannot get their breath.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { loft, round, wrap, type Form, type Section } from '../humans/form';
import { poseBipedRun, poseBipedWalk, poseCollapse, poseCrouch } from '../humans';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

interface ChangedLook {
  coat: number;
  shirt: number;
  legs: number;
  isDress: boolean;
  /** Bare scalp in ragged patches, or lank wet hair. */
  hair: number | null;
}

const LOOKS: readonly ChangedLook[] = [
  { coat: PALETTE.sundayDress[3], shirt: PALETTE.shirtWhite, legs: PALETTE.soot, isDress: false, hair: null },
  { coat: PALETTE.sundayDress[1], shirt: PALETTE.linen, legs: PALETTE.sundayDress[1], isDress: true, hair: PALETTE.hair[0] },
  { coat: PALETTE.cloth[2], shirt: PALETTE.cloth[1], legs: PALETTE.denim, isDress: false, hair: PALETTE.hair[3] },
];
export const CHANGED_LOOK_COUNT = LOOKS.length;

const SIDES = [['left', 1], ['right', -1]] as const;
const SKIN = PALETTE.changedSkin;

export function sculptChanged(lookIndex: number): RigTemplate {
  const look = LOOKS[lookIndex % LOOKS.length]!;
  const rig = new RigTemplate(new Rng(4600 + lookIndex));

  rig.joint('hips', BODY_JOINT, [0, 0.55, 0], (sculptor) => {
    loft(sculptor, [
      { y: -0.1, side: 0.08, front: 0.06, back: 0.07, shade: 0.75 }, { y: -0.06, side: 0.132, front: 0.095, back: 0.1, shade: 0.88 },
      { y: 0.02, side: 0.145, front: 0.115, back: 0.11 }, { y: 0.1, side: 0.14, front: 0.11, back: 0.1, shade: 0.85 },
    ], 10, look.legs, { isCapped: true });
  });
  rig.joint('torso', 'hips', [0, 0.06, 0], (sculptor) => sculptTorso(sculptor, look), [0.28, 0, 0]);
  rig.joint('head', 'torso', [0, 0.36, 0.07], (sculptor) => sculptHead(sculptor, look), [-0.12, 0, 0.16]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.18, 0.31, 0.01], (sculptor) => {
      loft(sculptor, [
        round(0.05, 0.02, { shade: 1.2 }), round(0.036, 0.046, { shade: 1.2 }), round(0, 0.058, { shade: 1.1 }), round(-0.1, 0.05),
        round(-0.26, 0.042, { shade: 0.85 }), round(-0.288, 0.026, { shade: 0.8 }),
      ], 8, look.coat, { isCapped: true, wobble: 0.003 });
    }, [-0.25, 0, sign * 0.16]);
    // Arms a hand's breadth too long, wrists outgrowing the sleeves
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.26, 0], (sculptor) => {
      loft(sculptor, [round(0.028, 0.026, { shade: 0.8 }), round(0, 0.043, { shade: 0.86 }), round(-0.06, 0.044), round(-0.115, 0.05, { shade: 0.75 })], 8, look.coat, { isCapped: true, wobble: 0.004 });
      loft(sculptor, [round(-0.09, 0.034), round(-0.18, 0.031), round(-0.245, 0.022, { shade: 0.85 }), round(-0.28, 0.026)], 7, SKIN, { isCapped: true });
      sculptWebbedHand(sculptor, [0, -0.25, 0.005], 0.17, SKIN);
    }, [-0.3, 0, 0]);
    rig.joint(`${side}Thigh`, 'hips', [sign * 0.085, -0.03, 0], (sculptor) => {
      loft(sculptor, [
        round(0.04, 0.05, { shade: 0.8 }), round(0, 0.072, { shade: 0.88 }), round(-0.12, 0.066), round(-0.27, 0.052, { shade: 0.92 }), round(-0.302, 0.03, { shade: 0.85 }),
      ], 8, look.isDress ? shadeColour(SKIN, 0.9) : look.legs, { isCapped: true });
    });
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -0.27, 0], (sculptor) => {
      const isBareShin = look.isDress;
      loft(sculptor, isBareShin
        ? [round(0.03, 0.03), round(0, 0.044), { y: -0.08, side: 0.038, front: 0.032, back: 0.048 }, round(-0.2, 0.025, { shade: 0.88 }), round(-0.24, 0.03)]
        : [round(0.03, 0.034, { shade: 0.9 }), round(0, 0.052, { shade: 0.95 }), round(-0.12, 0.049), round(-0.22, 0.05, { shade: 0.75 }), round(-0.245, 0.053, { shade: 0.6 })],
      8, isBareShin ? SKIN : look.legs, { isCapped: true, wobble: 0.003 });
    });
    rig.joint(`${side}Foot`, `${side}Shin`, [0, -0.24, 0], (sculptor) => {
      if (sign === 1) sculptFlatFoot(sculptor, [0, -0.01, 0]); // one shoe lost to a foot that no longer fits it
      else sculptor.box([0.085, 0.06, 0.18], PALETTE.woodDark, { at: [0, -0.01, 0.035], taper: [0.85, 0.75] });
    });
    if (look.isDress) {
      rig.joint(`${side}Skirt`, 'hips', [0, 0.06, 0], (sculptor) => {
        const steps = 4;
        const pointAt = (step: number, isHem: boolean): Vec3 => {
          const angle = (step / steps) * Math.PI;
          const ragged = isHem ? sculptor.rng.range(-0.05, 0.03) : 0;
          return [sign * Math.sin(angle) * (isHem ? 0.22 : 0.145), isHem ? -0.4 + ragged : 0, Math.cos(angle) * (isHem ? 0.2 : 0.125)];
        };
        const waist = Array.from({ length: steps + 1 }, (_, step) => pointAt(step, false));
        const hem = Array.from({ length: steps + 1 }, (_, step) => pointAt(step, true));
        for (let step = 0; step < steps; step++) sculptor.sheet([waist[step]!, waist[step + 1]!, hem[step + 1]!, hem[step]!], look.legs);
      });
    }
  }
  return rig;
}

const TORSO: Form = [
  { y: -0.02, side: 0.148, front: 0.128, back: 0.112, shade: 0.8 },
  { y: 0.06, side: 0.172, front: 0.162, back: 0.125, shade: 0.95 },
  { y: 0.13, side: 0.17, front: 0.158, back: 0.13 },
  { y: 0.21, side: 0.164, front: 0.136, back: 0.142, shade: 1.02 },
  { y: 0.28, side: 0.152, front: 0.108, back: 0.142, shade: 1.1 },
  { y: 0.33, side: 0.116, front: 0.085, back: 0.112, shade: 1.15 },
  { y: 0.36, side: 0.08, front: 0.072, back: 0.075, shade: 1.1 },
];

/** The Innsmouth look: a narrow skull, brow and chin both receding from a wide, lipless mouth. */
const SKULL: readonly Section[] = [
  { y: -0.02, side: 0.036, front: 0.055, back: 0.05, z: 0.012, shade: 0.7 },
  { y: 0, side: 0.054, front: 0.092, back: 0.06, shade: 0.86 },
  { y: 0.026, side: 0.063, front: 0.116, back: 0.076, shade: 0.94 },
  { y: 0.046, side: 0.066, front: 0.121, back: 0.086, shade: 0.72 },
  { y: 0.06, side: 0.066, front: 0.115, back: 0.094 },
  { y: 0.095, side: 0.066, front: 0.098, back: 0.108, shade: 0.94 },
  { y: 0.13, side: 0.067, front: 0.088, back: 0.112, shade: 1.05 },
  { y: 0.17, side: 0.055, front: 0.062, back: 0.1, shade: 1.08 },
  { y: 0.2, side: 0.034, front: 0.03, back: 0.066, shade: 1.08 },
  { y: 0.212, side: 0.006, front: 0.006, back: 0.02, shade: 1.08 },
];

function sculptTorso(sculptor: Sculptor, look: ChangedLook): void {
  // Bloated below, narrow above: shoulders sliding down into a thickening neck
  loft(sculptor, TORSO, 12, look.coat, { wobble: 0.004 });
  // Shirt dragged open, lapels pulled wide of it
  const shirtRows = TORSO.filter(({ y }) => y >= 0.06);
  wrap(sculptor, shirtRows.map((section, row) => ({ section, from: -0.1 - row * 0.09, to: 0.16 + row * 0.07, lift: 0.006 })), 3, look.shirt);
  for (const side of [-1, 1]) {
    wrap(sculptor, shirtRows.map((section, row) => ({ section, from: side * (0.12 + row * 0.08), to: side * (0.16 + row * 0.08 + Math.min(row, 3) * 0.13), lift: 0.011 })), 2,
      shadeColour(look.coat, 1.25), { isDoubleSided: true, isFaceted: true });
  }
  // Neck, with the slits working open
  loft(sculptor, [round(-0.03, 0.088, { shade: 0.85 }), round(0.03, 0.077), round(0.09, 0.066, { shade: 0.85 })], 10, SKIN, { at: [0, 0.32, 0.03], turn: [0.3, 0, 0] });
  for (const side of [-1, 1]) {
    for (let slit = 0; slit < 3; slit++) sculptor.box([0.014, 0.045, 0.011], PALETTE.blood, { at: [side * 0.078, 0.335 + slit * 0.008, 0.075 - slit * 0.026], turn: [0.35, 0, side * 0.25] });
  }
  // Trailing weed over one shoulder and wet stains at the hem
  for (let strand = 0; strand < 4; strand++) {
    const x = 0.06 + strand * 0.035;
    sculptor.sheet([[x, 0.36 - strand * 0.02, 0.09], [x + 0.03, 0.35 - strand * 0.02, 0.085], [x + 0.035, 0.12 - strand * 0.02, 0.165], [x + 0.01, 0.06, 0.18]], PALETTE.seaweed);
  }
  wrap(sculptor, [TORSO[0]!, TORSO[1]!].map((section) => ({ section, from: 0, to: Math.PI * 2, lift: 0.004 })), 12, shadeColour(look.coat, 0.7));
}

function sculptHead(sculptor: Sculptor, look: ChangedLook): void {
  const { rng } = sculptor;
  loft(sculptor, SKULL, 12, SKIN, { wobble: 0.0025, paint: (row) => shadeColour(SKIN, (SKULL[row]!.shade ?? 1) * rng.range(0.9, 1.06)) });
  wrap(sculptor, [SKULL[2]!, SKULL[3]!, SKULL[4]!].map((section, row) => ({ section: { ...section, y: 0.038 + row * 0.006 }, from: -1.15, to: 1.15, lift: row === 1 ? 0.003 : 0 })), 6, PALETTE.monsterDark);
  for (const side of [-1, 1]) sculptor.box([0.006, 0.004, 0.003], PALETTE.monsterDark, { at: [side * 0.011, 0.068, 0.108] }); // all that is left of the nose
  for (const side of [-1, 1]) {
    sculptor.lump([0.034, 0.035, 0.034], PALETTE.unblinkingEye, { at: [side * 0.062, 0.108, 0.068], surface: 'gloss', wobble: 0.001, mottle: 0.02 });
    sculptor.lump([0.015, 0.018, 0.012], PALETTE.monsterDark, { at: [side * 0.076, 0.11, 0.094], wobble: 0 });
  }
  if (look.hair === null) return;
  loft(sculptor, SKULL.slice(6).map((section) => ({ ...section, y: section.y + 0.012, side: section.side + 0.008, front: section.front - 0.012, back: section.back + 0.01 })), 10, look.hair, { wobble: 0.004 });
  for (let lock = 0; lock < 6; lock++) {
    const angle = Math.PI * (0.55 + (lock / 5) * 0.9);
    const x = Math.sin(angle * 1 - Math.PI) * 0.075;
    const z = Math.cos(angle) * 0.1 - 0.01;
    sculptor.sheet([[x - 0.022, 0.16, z], [x + 0.022, 0.16, z], [x * 1.3, -0.03 - (lock % 2) * 0.05, z * 1.1]], look.hair);
  }
}

/** Long fingers joined by skin. Hangs down from `at`. */
export function sculptWebbedHand(sculptor: Sculptor, at: Vec3, length: number, colour: number): void {
  const fingers = 4;
  const tipAt = (finger: number): Vec3 => {
    const spread = (finger / (fingers - 1) - 0.5) * 1.1;
    return [at[0] + 0.012, at[1] - length * (0.98 - Math.abs(spread) * 0.22), at[2] + Math.sin(spread) * length * 0.72];
  };
  sculptor.box([0.034, length * 0.4, 0.062], colour, { at: [at[0], at[1] - length * 0.38, at[2]], taper: [0.9, 0.7] });
  for (let finger = 0; finger < fingers; finger++) {
    const knuckle: Vec3 = [at[0], at[1] - length * 0.32, at[2] + (finger - 1.5) * 0.017];
    sculptor.strut(knuckle, tipAt(finger), 0.013, 0.004, colour, { sides: 3 });
    if (finger > 0) {
      const [here, before] = [tipAt(finger), tipAt(finger - 1)];
      const web = (tip: Vec3): Vec3 => [tip[0], knuckle[1] + (tip[1] - knuckle[1]) * 0.7, knuckle[2] + (tip[2] - knuckle[2]) * 0.7];
      sculptor.sheet([knuckle, web(before), web(here)], shadeColour(colour, 0.78));
    }
  }
}

function sculptFlatFoot(sculptor: Sculptor, at: Vec3): void {
  const toe = (x: number, z: number): Vec3 => [at[0] + x, at[1] + 0.012, at[2] + z];
  sculptor.box([0.06, 0.045, 0.1], SKIN, { at });
  sculptor.sheet([toe(-0.03, 0.02), toe(0.03, 0.02), toe(0.085, 0.19), toe(0.03, 0.17), toe(0, 0.215), toe(-0.03, 0.17), toe(-0.08, 0.18)], mixColours(SKIN, PALETTE.monsterDark, 0.15));
}

/** Slow, uneven: the left leg steps and the right is dragged after it. */
const SHUFFLE_SECONDS = 1.25;
const STAGGER_SECONDS = 0.74;

export function poseChanged(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'idle': {
      // Gasping: a sharp breath in, a long failure to use it
      const cycle = (time * 0.62) % 1;
      const gasp = pulse(cycle, 0, 0.16, 0.9);
      rig.scale('torso', 1 + gasp * 0.05, 1 + gasp * 0.03, 1 + gasp * 0.09);
      rig.turn('torso', -gasp * 0.12 + 0.05, 0, wander(time * 0.6, 1) * 0.07);
      rig.turn('head', -gasp * 0.4 + 0.1, wander(time * 0.4, 3) * 0.2, wander(time * 0.5, 5) * 0.12 + 0.12);
      // Now and then a hand goes to the throat
      const clutch = Math.max(0, wander(time * 0.35, 8)) ** 0.7;
      rig.turn('rightUpperArm', -clutch * 0.95, 0, clutch * 0.3);
      rig.turn('rightForearm', -clutch * 1.75, clutch * 0.5, 0);
      rig.turn('leftUpperArm', gasp * -0.12);
      break;
    }
    case 'walk': {
      const phase = (time / SHUFFLE_SECONDS) * Math.PI * 2;
      poseBipedWalk(rig, time, { cycleSeconds: SHUFFLE_SECONDS, legSwing: 0.4, armSwing: 0.16, sway: 0.6 });
      rig.turn('rightShin', -0.1);
      rig.turn('torso', 0.12 + Math.sin(phase * 2) * 0.05, 0, Math.sin(phase) * 0.2);
      rig.turn('hips', 0, 0, Math.sin(phase) * -0.09);
      rig.turn('head', 0.05, 0, Math.sin(phase - 0.8) * -0.34);
      rig.turn('leftUpperArm', -0.55);
      rig.turn('rightUpperArm', -0.2);
      break;
    }
    case 'run': {
      // Something of how it used to run comes back to it, all down one side
      const phase = (time / STAGGER_SECONDS) * Math.PI * 2;
      poseBipedRun(rig, time, { cycleSeconds: STAGGER_SECONDS, legSwing: 0.6, armSwing: 0.25, lean: 0.16, flight: 0.03 });
      rig.turn('torso', Math.sin(phase * 2) * 0.05, 0, Math.sin(phase) * 0.22);
      rig.turn('head', 0.05, 0, Math.sin(phase - 0.8) * -0.36);
      for (const [side] of SIDES) {
        rig.turn(`${side}UpperArm`, -0.75);
        rig.turn(`${side}Forearm`, 0.45);
      }
      break;
    }
    case 'attack': {
      const rear = pulse(time, 0, 0.2, 0.34);
      const grab = pulse(time, 0.2, 0.36, 0.6);
      rig.turn('torso', -rear * 0.4 + grab * 0.5);
      rig.turn('head', -rear * 0.4 - grab * 0.35);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -rear * 2.2 - grab * 1.35, 0, sign * (rear * 0.45 - grab * 0.2));
        rig.turn(`${side}Forearm`, -rear * 0.5 + grab * 0.25);
      }
      rig.turn('leftThigh', -grab * 0.5);
      rig.turn('rightThigh', grab * 0.35);
      rig.move(BODY_JOINT, 0, 0, grab * 0.24 - rear * 0.05);
      break;
    }
    case 'hurt': {
      const flinch = pulse(time, 0, 0.1, 0.38);
      rig.turn('torso', -flinch * 0.5, flinch * -0.5, 0);
      rig.turn('head', flinch * 0.3, 0, flinch * 0.6);
      rig.turn('leftUpperArm', flinch * 0.6, 0, flinch * 0.6);
      rig.turn('rightUpperArm', -flinch * 0.8, 0, -flinch * 0.6);
      rig.move(BODY_JOINT, 0, 0, -flinch * 0.14);
      break;
    }
    case 'die':
      poseCollapse(rig, time / 1.2);
      // These arms are longer than a man's; keep them on top of the ground
      rig.turn('leftUpperArm', 0, 0, easeBetween(time, 0.4, 1) * 0.7);
      for (const [side] of SIDES) rig.turn(`${side}Forearm`, -pulse(time, 0.1, 0.55, 1) * 0.9);
      // and the bloated belly and long skull hold the body higher
      rig.move(BODY_JOINT, 0, easeBetween(time, 0.4, 0.9) * 0.075, 0);
      break;
    case 'dormant': {
      // Kneeling, face to the ground, rocking as if at prayer
      const rock = Math.sin(time * 0.9) * 0.08;
      const settle = easeBetween(time, 0, 0.01);
      poseCrouch(rig, 0);
      rig.move('hips', 0, -0.215 * settle, -0.05);
      for (const [side] of SIDES) {
        rig.turn(`${side}Thigh`, 0.05);
        rig.turn(`${side}Shin`, 1.5);
        rig.turn(`${side}Foot`, 1.35);
        rig.turn(`${side}UpperArm`, -0.65 - rock);
        rig.turn(`${side}Forearm`, -0.2);
      }
      rig.turn('torso', 0.55 + rock);
      rig.turn('head', 0.4);
      break;
    }
  }
}
