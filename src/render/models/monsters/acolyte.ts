/**
 * Acolytes of the Third Oath (`thrall`): sea-green robes, faces lost in the hood,
 * a boat hook in the hand. Some wear the Order's whitish gold. They move in the
 * broken rhythm of a hymn they are still trying to finish.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { sculptInnsmouthTiara } from '../containers';
import { shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

export const ACOLYTE_LOOK_COUNT = 3;
const SIDES = [['left', 1], ['right', -1]] as const;

export function sculptAcolyte(lookIndex: number): RigTemplate {
  const isAdorned = lookIndex % ACOLYTE_LOOK_COUNT === 1; // tiara and pectoral
  const robe = shadeColour(PALETTE.cultRobe, [1, 0.88, 1.1][lookIndex % ACOLYTE_LOOK_COUNT]!);
  const rig = new RigTemplate(new Rng(1846 + lookIndex));

  rig.joint('hips', BODY_JOINT, [0, 0.5, 0]);
  rig.joint('robe', 'hips', [0, 0.08, 0], (sculptor) => sculptRobeSkirt(sculptor, robe));
  rig.joint('torso', 'hips', [0, 0.06, 0], (sculptor) => {
    sculptor.lathe([[0.15, -0.02], [0.155, 0.14], [0.17, 0.27], [0.12, 0.37]], 12, robe, { stretch: [1.05, 0.8], wobble: 0.004, isSmooth: true });
    sculptor.lump([0.14, 0.1, 0.1], robe, { at: [0, 0.3, -0.06] }); // the hunch
    // Mantle over the shoulders and a rope girdle
    sculptor.lathe([[0.235, 0], [0.19, 0.1], [0.08, 0.16]], 12, PALETTE.cultRobeDark, { at: [0, 0.23, 0], stretch: [1.02, 0.85], wobble: 0.008, isSmooth: true });
    sculptor.lathe([[0.165, 0], [0.165, 0.03]], 8, PALETTE.rope, { at: [0, 0.0, 0], stretch: [1.05, 0.82] });
    sculptor.strut([0.05, 0.01, 0.135], [0.07, -0.26, 0.17], 0.012, 0.01, PALETTE.rope, { sides: 3 });
    if (isAdorned) {
      sculptor.lathe([[0.13, 0], [0.115, 0.02]], 9, PALETTE.innsmouthGold, { at: [0, 0.335, 0.02], turn: [0.35, 0, 0], surface: 'gloss' });
      sculptor.sheet([[-0.09, 0.3, 0.165], [0.09, 0.3, 0.165], [0.05, 0.2, 0.19], [0, 0.16, 0.185], [-0.05, 0.2, 0.19]], PALETTE.innsmouthGold, { surface: 'gloss' });
    }
  }, [0.26, 0, 0]);
  rig.joint('head', 'torso', [0, 0.36, 0.045], (sculptor) => sculptHoodedHead(sculptor, isAdorned), [-0.3, 0, 0]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.18, 0.29, 0], (sculptor) => {
      sculptor.lathe([[0.03, -0.235], [0.056, -0.2], [0.06, -0.08], [0.064, 0], [0.05, 0.04], [0.02, 0.056]], 8, robe, { isSmooth: true, wobble: 0.003 });
    }, [-0.35, 0, sign * 0.2]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.2, 0], (sculptor) => {
      sculptor.lathe([[0.094, -0.19], [0.068, -0.11], [0.056, 0], [0.034, 0.034]], 9, robe, { isSmooth: true, wobble: 0.005 }); // bell sleeve
      sculptor.lathe([[0.022, -0.245], [0.028, -0.12]], 7, PALETTE.skin[4], { isSmooth: true });
      sculptGraspingHand(sculptor, sign);
    }, [-0.55, 0, 0]);
  }
  rig.joint('hook', 'rightForearm', [0, -0.27, 0], sculptBoatHook, [1.15, 0, 0]);
  return rig;
}

/** Long-fingered and closed: round the haft on the right, upon nothing on the left. */
function sculptGraspingHand(sculptor: Sculptor, sign: number): void {
  const skin = PALETTE.skin[4];
  sculptor.lathe([[0.02, -0.3], [0.034, -0.275], [0.03, -0.25], [0.02, -0.235]], 7, skin, { stretch: [0.62, 1], isSmooth: true });
  for (let finger = 0; finger < 4; finger++) {
    const z = (finger - 1.5) * 0.015;
    sculptor.limb([[0, -0.29, z], [-sign * 0.022, -0.305, z], [-sign * 0.036, -0.278, z]], 0.008, 0.005, skin, { sides: 3 });
  }
  sculptor.limb([[0, -0.255, 0.026], [-sign * 0.022, -0.27, 0.036]], 0.009, 0.005, skin, { sides: 3 });
}

function sculptRobeSkirt(sculptor: Sculptor, robe: number): void {
  const { rng } = sculptor;
  const folds = 12;
  const rim = (radius: number, y: number, ragged: number): Vec3[] =>
    Array.from({ length: folds }, (_, index): Vec3 => {
      const angle = (index / folds) * Math.PI * 2;
      const fold = index % 2 === 0 ? 1.08 : 0.92;
      return [Math.sin(angle) * radius * fold, y + rng.range(-ragged, ragged), Math.cos(angle) * radius * fold * 0.92];
    });
  const [waist, knee, hem] = [rim(0.15, 0, 0), rim(0.205, -0.28, 0), rim(0.27, -0.55, 0.025)];
  // A lining at the waist, so that a robe fallen flat does not show the ground through it
  sculptor.lathe([[0.145, -0.03], [0, -0.01]], 8, shadeColour(PALETTE.cultRobeDark, 0.7), { stretch: [1, 0.92] });
  for (let index = 0; index < folds; index++) {
    const next = (index + 1) % folds;
    const tone = shadeColour(robe, index % 2 === 0 ? 0.92 : 1.04);
    sculptor.sheet([waist[index]!, waist[next]!, knee[next]!, knee[index]!], tone);
    sculptor.sheet([knee[index]!, knee[next]!, hem[next]!, hem[index]!], shadeColour(tone, 0.82));
  }
}

function sculptHoodedHead(sculptor: Sculptor, isAdorned: boolean): void {
  const hood = PALETTE.cultRobeDark;
  // A cowl drawn forward to a point, with nothing visible but a chin
  sculptor.lathe([[0.1, -0.03], [0.118, 0.06], [0.112, 0.14], [0.06, 0.22], [0, 0.26]], 12, hood, { stretch: [0.95, 1.1], at: [0, 0, -0.02], wobble: 0.003, isSmooth: true });
  sculptor.lump([0.07, 0.085, 0.05], PALETTE.monsterDark, { at: [0, 0.075, 0.075], wobble: 0.003 });
  // A pale band along the edge of the cowl frames the darkness where a face should be
  for (const side of [-1, 1]) {
    sculptor.limb([[0, 0.205, 0.135], [side * 0.075, 0.14, 0.12], [side * 0.08, 0.04, 0.105]], 0.014, 0.012, PALETTE.linen, { sides: 3 });
    sculptor.lump([0.013, 0.013, 0.008], PALETTE.unblinkingEye, { at: [side * 0.03, 0.1, 0.123], wobble: 0 });
  }
  const brow: Vec3 = [0, 0.2, 0.135];
  for (const side of [-1, 1]) {
    sculptor.sheet([brow, [side * 0.095, 0.13, 0.06], [side * 0.1, 0.03, 0.05], [side * 0.052, 0.02, 0.115]], shadeColour(hood, 1.2));
    sculptor.sheet([brow, [side * 0.095, 0.13, 0.06], [side * 0.05, 0.22, 0.02]], shadeColour(hood, 1.3));
  }
  sculptor.box([0.055, 0.045, 0.045], PALETTE.skin[4], { at: [0, 0.002, 0.092], taper: [1.15, 1] });
  if (isAdorned) sculptInnsmouthTiara(sculptor, [0, 0.15, 0.0], 0.108, [-0.08, 0, 0]);
}

/** Held in the right fist, hook uppermost. */
function sculptBoatHook(sculptor: Sculptor): void {
  sculptor.strut([0, -0.32, 0], [0, 0.62, 0], 0.015, 0.014, PALETTE.woodPale);
  const steel = { surface: 'gloss' } as const;
  sculptor.tube(0.02, 0.02, 0.08, 5, PALETTE.metalDark, { at: [0, 0.57, 0], ...steel });
  sculptor.strut([0, 0.63, 0], [0, 0.75, 0], 0.014, 0.003, PALETTE.metalPale, steel);
  sculptor.limb([[0, 0.62, 0], [0, 0.69, 0.055], [0, 0.65, 0.115], [0, 0.57, 0.1]], 0.014, 0.004, PALETTE.metalPale, steel);
}

/** Motion happens in held beats with quick jerks between, like a film missing frames. */
function brokenRhythm(time: number, beatSeconds: number): number {
  const beat = Math.floor(time / beatSeconds);
  const within = time / beatSeconds - beat;
  return (beat + easeBetween(within, 0, 0.45)) * beatSeconds;
}

/** The same broken stride with more frames missing. */
const RUN_PACE = 1.6;

export function poseAcolyte(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'run':
      poseAcolyte(rig, 'walk', time * RUN_PACE);
      break;
    case 'idle': {
      const held = brokenRhythm(time, 0.7);
      const chant = Math.sin(time * 2.4);
      rig.turn('torso', wander(held, 2) * 0.09, wander(held * 1.3, 7) * 0.22, wander(held, 4) * 0.08);
      rig.turn('head', wander(held * 1.7, 11) * 0.22, wander(held * 1.4, 5) * 0.55, wander(held * 1.2, 1) * 0.3);
      rig.turn('leftUpperArm', -0.45 + chant * 0.05, 0, 0.1);
      rig.turn('leftForearm', -0.85 + wander(held * 2, 3) * 0.3);
      rig.turn('rightUpperArm', wander(held, 8) * 0.12);
      rig.turn('robe', 0, 0, chant * 0.02);
      break;
    }
    case 'walk': {
      const cycle = 0.78;
      const phase = (brokenRhythm(time, cycle / 4) / cycle) * Math.PI * 2;
      const lurch = Math.sin(phase);
      rig.move(BODY_JOINT, Math.sin(phase) * 0.03, Math.abs(Math.cos(phase)) * 0.05 - 0.02, 0);
      rig.turn('robe', -0.1 + Math.sin(phase * 2) * 0.1, lurch * 0.32, lurch * 0.1);
      rig.turn('torso', 0.18, -lurch * 0.3, -lurch * 0.12);
      rig.turn('head', -0.1 + Math.cos(phase * 2) * 0.14, lurch * 0.3, Math.cos(phase) * 0.28);
      rig.turn('leftUpperArm', lurch * 0.55 - 0.1);
      rig.turn('leftForearm', -0.35);
      rig.turn('rightUpperArm', -lurch * 0.35 - 0.2);
      break;
    }
    case 'attack': {
      const raise = pulse(time, 0, 0.2, 0.27);
      const chop = pulse(time, 0.19, 0.28, 0.5);
      rig.turn('torso', -raise * 0.5 + chop * 0.5, -raise * 0.5 + chop * 0.35, 0);
      rig.turn('head', -raise * 0.5 + chop * 0.2, 0, raise * 0.35);
      rig.turn('rightUpperArm', -raise * 2.5 - chop * 0.95);
      rig.turn('rightForearm', raise * -0.25 + chop * 0.3);
      rig.turn('leftUpperArm', -raise * 1.0 + chop * 0.4, 0, raise * 0.5);
      rig.turn('robe', chop * 0.22 - raise * 0.1);
      rig.move(BODY_JOINT, 0, 0, chop * 0.2 - raise * 0.06);
      break;
    }
    case 'hurt': {
      const flinch = pulse(time, 0, 0.07, 0.35);
      rig.turn('torso', -flinch * 0.7, flinch * 0.6, 0);
      rig.turn('head', flinch * 0.7, -flinch * 0.6, flinch * 0.6);
      rig.turn('leftUpperArm', -flinch * 0.5, 0, flinch * 1.0);
      rig.turn('robe', flinch * 0.2);
      rig.move(BODY_JOINT, 0, 0, -flinch * 0.14);
      break;
    }
    case 'die': {
      // The robe folds straight down, as though what held it up had simply left; then it lies over.
      const sink = easeBetween(time, 0.05, 0.6);
      const over = easeBetween(time, 0.4, 0.95);
      rig.move('hips', 0, -sink * 0.36, 0);
      rig.scale('robe', 1 + sink * 0.55, 1 - sink * 0.74, 1 + sink * 0.55);
      rig.turn('torso', over * 1.15, over * 0.4, over * 0.25);
      rig.turn('head', over * 0.55 - sink * 0.3, 0, over * 0.5);
      rig.turn('leftUpperArm', -over * 1.4, 0, over * 0.6);
      rig.turn('rightUpperArm', -over * 2.35 - 0.1, 0, -over * 0.2);
      rig.turn('hook', -over * 1.4, 0, -over * 0.3); // slips flat on the ground beside the hand
      rig.turn('rightForearm', over * 0.3);
      rig.move(BODY_JOINT, 0, 0, -over * 0.12);
      break;
    }
    case 'dormant': {
      const sway = Math.sin(time * 1.1);
      rig.move('hips', 0, -0.23, 0);
      rig.scale('robe', 1.18, 0.58, 1.25);
      rig.turn('torso', 0.32 + sway * 0.07);
      rig.turn('head', 0.4 + sway * 0.05);
      for (const [side, sign] of SIDES) {
        rig.turn(`${side}UpperArm`, -0.75, 0, sign * -0.25);
        rig.turn(`${side}Forearm`, side === 'right' ? -0.1 : -0.75);
      }
      break;
    }
  }
}
