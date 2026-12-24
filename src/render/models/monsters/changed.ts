/**
 * The Changed (`fogwalker`): islanders of the blood, half-turned in days instead of
 * decades. Narrow heads, unblinking eyes, gills that do not work yet, and the
 * Sunday clothes they had on. They shuffle, and they cannot get their breath.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { poseBipedWalk, poseCollapse, poseCrouch } from '../humans';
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
    sculptor.lathe([[0.13, -0.08], [0.15, 0.02], [0.14, 0.1]], 8, look.legs, { stretch: [1.05, 0.85] });
  });
  rig.joint('torso', 'hips', [0, 0.06, 0], (sculptor) => sculptTorso(sculptor, look), [0.28, 0, 0]);
  rig.joint('head', 'torso', [0, 0.36, 0.07], (sculptor) => sculptHead(sculptor, look), [-0.12, 0, 0.16]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.18, 0.31, 0.01], (sculptor) => {
      sculptor.lump([0.07, 0.062, 0.068], look.coat, { wobble: 0.006 });
      sculptor.tube(0.045, 0.06, 0.26, 6, look.coat, { at: [0, -0.26, 0] });
    }, [-0.25, 0, sign * 0.16]);
    // Arms a hand's breadth too long, wrists outgrowing the sleeves
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.26, 0], (sculptor) => {
      sculptor.tube(0.05, 0.046, 0.11, 6, look.coat, { at: [0, -0.11, 0], wobble: 0.007 });
      sculptor.tube(0.03, 0.036, 0.16, 6, SKIN, { at: [0, -0.26, 0] });
      sculptWebbedHand(sculptor, [0, -0.25, 0.005], 0.17, SKIN);
    }, [-0.3, 0, 0]);
    rig.joint(`${side}Thigh`, 'hips', [sign * 0.085, -0.03, 0], (sculptor) => sculptor.tube(0.06, 0.08, 0.27, 6, look.legs, { at: [0, -0.27, 0] }));
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -0.27, 0], (sculptor) => {
      const isBareShin = look.isDress;
      sculptor.tube(isBareShin ? 0.036 : 0.052, 0.054, 0.24, 6, isBareShin ? SKIN : look.legs, { at: [0, -0.24, 0], wobble: 0.004 });
      if (sign === 1) sculptFlatFoot(sculptor, [0, -0.25, 0]); // one shoe lost to a foot that no longer fits it
      else sculptor.box([0.085, 0.06, 0.18], PALETTE.woodDark, { at: [0, -0.255, 0.035], taper: [0.85, 0.75] });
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

function sculptTorso(sculptor: Sculptor, look: ChangedLook): void {
  // Bloated below, narrow above: shoulders sliding down into a thickening neck
  sculptor.lathe([[0.15, 0], [0.18, 0.09], [0.165, 0.2], [0.16, 0.28], [0.085, 0.36]], 8, look.coat, { stretch: [1.02, 0.88], wobble: 0.007 });
  sculptor.facet([[-0.06, 0.345, 0.075], [-0.02, 0.05, 0.165], [0.05, 0.05, 0.162], [0.055, 0.345, 0.075]], look.shirt);
  for (const side of [-1, 1]) sculptor.sheet([[side * 0.05, 0.36, 0.078], [side * 0.03, 0.1, 0.17], [side * 0.1, 0.24, 0.142]], shadeColour(look.coat, 1.25));
  // Neck, with the slits working open
  sculptor.lathe([[0.085, 0], [0.07, 0.09]], 7, SKIN, { at: [0, 0.32, 0.03], turn: [0.3, 0, 0] });
  for (const side of [-1, 1]) {
    for (let slit = 0; slit < 3; slit++) sculptor.box([0.014, 0.045, 0.011], PALETTE.blood, { at: [side * 0.078, 0.335 + slit * 0.008, 0.075 - slit * 0.026], turn: [0.35, 0, side * 0.25] });
  }
  // Trailing weed over one shoulder and wet stains at the hem
  for (let strand = 0; strand < 4; strand++) {
    const x = 0.06 + strand * 0.035;
    sculptor.sheet([[x, 0.36 - strand * 0.02, 0.09], [x + 0.03, 0.35 - strand * 0.02, 0.085], [x + 0.035, 0.12 - strand * 0.02, 0.165], [x + 0.01, 0.06, 0.18]], PALETTE.seaweed);
  }
  sculptor.lathe([[0.158, 0], [0.183, 0.06]], 8, shadeColour(look.coat, 0.7), { at: [0, -0.005, 0], stretch: [1.03, 0.89] });
}

function sculptHead(sculptor: Sculptor, look: ChangedLook): void {
  // The Innsmouth look: narrow skull, receding brow and chin, wide lipless mouth
  sculptor.lathe([[0.06, -0.01], [0.083, 0.045], [0.088, 0.1], [0.072, 0.17], [0.032, 0.215]], 8, SKIN, { stretch: [0.82, 1.25], wobble: 0.004, mottle: 0.1 });
  sculptor.box([0.12, 0.05, 0.075], shadeColour(SKIN, 0.9), { at: [0, 0.01, 0.078], taper: [0.85, 0.8] });
  sculptor.box([0.118, 0.012, 0.02], PALETTE.monsterDark, { at: [0, 0.047, 0.113] });
  for (const side of [-1, 1]) {
    sculptor.lump([0.034, 0.035, 0.034], PALETTE.unblinkingEye, { at: [side * 0.062, 0.108, 0.068], surface: 'gloss', wobble: 0.001, mottle: 0.02 });
    sculptor.lump([0.015, 0.018, 0.012], PALETTE.monsterDark, { at: [side * 0.076, 0.11, 0.094], wobble: 0 });
  }
  if (look.hair === null) return;
  sculptor.lathe([[0.08, 0.14], [0.06, 0.2], [0, 0.228]], 7, look.hair, { stretch: [0.85, 1.15], at: [0, 0, -0.02] });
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
      poseBipedWalk(rig, time, { cycleSeconds: SHUFFLE_SECONDS, legSwing: 0.4, armSwing: 0.16, bob: 0.03 });
      rig.turn('rightShin', -0.1);
      rig.turn('torso', 0.12 + Math.sin(phase * 2) * 0.05, 0, Math.sin(phase) * 0.2);
      rig.turn('hips', 0, 0, Math.sin(phase) * -0.09);
      rig.turn('head', 0.05, 0, Math.sin(phase - 0.8) * -0.34);
      rig.turn('leftUpperArm', -0.55);
      rig.turn('rightUpperArm', -0.2);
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
      break;
    case 'dormant': {
      // Kneeling, face to the ground, rocking as if at prayer
      const rock = Math.sin(time * 0.9) * 0.08;
      const settle = easeBetween(time, 0, 0.01);
      poseCrouch(rig, 0);
      rig.move('hips', 0, -0.27 * settle, -0.05);
      for (const [side] of SIDES) {
        rig.turn(`${side}Thigh`, 0.05);
        rig.turn(`${side}Shin`, 1.5);
        rig.turn(`${side}UpperArm`, -0.65 - rock);
        rig.turn(`${side}Forearm`, -0.2);
      }
      rig.turn('torso', 0.55 + rock);
      rig.turn('head', 0.4);
      break;
    }
  }
}
