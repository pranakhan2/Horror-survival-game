/**
 * The Unravelled (`unraveled`): the Hierophant, caught in the half-open gate and
 * still in it. Below, a tall priest in robe and tiara; from the breastbone up he
 * opens outward into a congeries of iridescent globes, turning about nothing,
 * which is as near as the island comes to seeing Yog-Sothoth.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { sculptInnsmouthTiara } from '../containers';
import { mixColours, shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

const SIDES = [['left', 1], ['right', -1]] as const;
const ROBE = PALETTE.hierophantRobe;
const GLOBES = 30;
const RIBBONS = 6;
const RIBBON_SEGMENTS = 5;
const RIBBON_SEGMENT_LENGTH = 0.24;

export function sculptHierophant(): RigTemplate {
  const rig = new RigTemplate(new Rng(1928));
  rig.joint('robe', BODY_JOINT, [0, 0, 0], (sculptor) => sculptRobe(sculptor));
  rig.joint('torso', BODY_JOINT, [0, 1.02, 0], (sculptor) => sculptOpenedTorso(sculptor));
  // The head, still thrown back in the act of invocation
  rig.joint('head', 'torso', [0, 0.66, -0.13], (sculptor) => sculptPriestHead(sculptor), [-0.5, 0, 0.1]);

  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * 0.3, 0.5, -0.06], (sculptor) => {
      sculptor.lump([0.105, 0.095, 0.1], ROBE);
      sculptor.tube(0.085, 0.09, 0.36, 7, ROBE, { at: [0, -0.36, 0] });
    }, [-0.5, 0, sign * 1.55]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -0.36, 0], (sculptor) => {
      sculptor.tube(0.1, 0.082, 0.16, 7, ROBE, { at: [0, -0.16, 0] });
      // The sleeve has long since rotted to streamers
      for (let strip = 0; strip < 6; strip++) {
        const angle = (strip / 6) * Math.PI * 2;
        const [x, z] = [Math.cos(angle) * 0.1, Math.sin(angle) * 0.1];
        sculptor.sheet([[x * 1.05, -0.14, z * 1.05], [x * 0.6 + z * 0.35, -0.14, z * 0.6 - x * 0.35], [x * 1.5, -0.42 - (strip % 3) * 0.07, z * 1.5]], shadeColour(ROBE, 0.8 + (strip % 2) * 0.25));
      }
      sculptor.tube(0.026, 0.038, 0.32, 6, PALETTE.changedSkin, { at: [0, -0.36, 0] });
      sculptor.lathe([[0.042, 0], [0.042, 0.05]], 8, PALETTE.innsmouthGold, { at: [0, -0.31, 0], surface: 'gloss' });
      for (let finger = 0; finger < 5; finger++) {
        const spread = (finger - 2) * 0.28;
        sculptor.limb([[0, -0.36, 0], [Math.sin(spread) * 0.05, -0.43, Math.cos(spread) * 0.02], [Math.sin(spread) * 0.11, -0.52, 0.035]], 0.014, 0.004, PALETTE.changedSkin, { sides: 3 });
      }
    }, [-0.35, 0, sign * 0.55]);
  }

  // The rift: a core of light where the heart should be, and everything it lets through
  rig.joint('rift', 'torso', [0, 0.5, 0.1], (sculptor) => {
    sculptor.lump([0.12, 0.2, 0.1], PALETTE.eldritch, { surface: 'eldritch', detail: 1, wobble: 0.012 });
  });
  for (let globe = 0; globe < GLOBES; globe++) {
    rig.joint(`globe${globe}`, 'rift', [0, 0, 0], (sculptor) => {
      const size = globeSize(globe);
      const hue = PALETTE.yogSothothGlobes[globe % PALETTE.yogSothothGlobes.length]!;
      const isSmall = size < 0.1;
      sculptor.lump([size, size, size], hue, { surface: 'globes', detail: isSmall ? 0 : 1, wobble: 0, mottle: 0.28 });
      if (!isSmall) sculptor.lump([size * 0.45, size * 0.45, size * 0.45], shadeColour(hue, 1.5), { at: [size * 0.18, size * 0.22, size * 0.2], surface: 'globes', wobble: 0 });
    });
  }
  // Ribbons of robe and self, wound upwards
  for (let ribbon = 0; ribbon < RIBBONS; ribbon++) {
    let parent = 'torso';
    const angle = (ribbon / RIBBONS) * Math.PI * 2;
    for (let segment = 0; segment < RIBBON_SEGMENTS; segment++) {
      const name = ribbonJoint(ribbon, segment);
      const isGlowing = ribbon % 3 === 0;
      const width = 0.075 * (1 - segment / (RIBBON_SEGMENTS + 0.5));
      const nextWidth = 0.075 * (1 - (segment + 1) / (RIBBON_SEGMENTS + 0.5));
      rig.joint(name, parent, segment === 0 ? [Math.sin(angle) * 0.2, 0.46, Math.cos(angle) * 0.16] : [0, RIBBON_SEGMENT_LENGTH, 0], (sculptor) => {
        const colour = isGlowing ? PALETTE.eldritch : mixColours(ROBE, PALETTE.changedSkin, segment / RIBBON_SEGMENTS);
        sculptor.sheet([[-width, 0, 0], [width, 0, 0], [nextWidth, RIBBON_SEGMENT_LENGTH, 0], [-nextWidth, RIBBON_SEGMENT_LENGTH, 0]], colour, { surface: isGlowing ? 'eldritch' : 'matte' });
      }, segment === 0 ? [0.5, angle, 0] : [-0.16, 0.5, 0]);
      parent = name;
    }
  }
  return rig;
}

function ribbonJoint(ribbon: number, segment: number): string {
  return `ribbon${ribbon}_${segment}`;
}

/** Many small, a few great. */
function globeSize(globe: number): number {
  return 0.045 + ((globe * 0.381966) % 1) ** 2.4 * 0.13;
}

function sculptRobe(sculptor: Sculptor): void {
  const { rng } = sculptor;
  const folds = 16;
  const rings: readonly (readonly [height: number, radius: number])[] = [[1.06, 0.2], [0.75, 0.25], [0.4, 0.33], [0.0, 0.47]];
  const points = rings.map(([height, radius], level) =>
    Array.from({ length: folds }, (_, index): Vec3 => {
      const angle = (index / folds) * Math.PI * 2;
      const fold = 1 + (index % 2 === 0 ? 1 : -1) * 0.035 * (level + 0.6);
      const ragged = level === rings.length - 1 ? rng.range(0, 0.06) : 0;
      return [Math.sin(angle) * radius * fold, height + ragged, Math.cos(angle) * radius * fold * 0.9];
    }),
  );
  for (let level = 0; level + 1 < rings.length; level++) {
    for (let index = 0; index < folds; index++) {
      const next = (index + 1) % folds;
      const tone = shadeColour(ROBE, (index % 2 === 0 ? 0.86 : 1.06) * (1 - level * 0.12));
      sculptor.sheet([points[level]![index]!, points[level]![next]!, points[level + 1]![next]!, points[level + 1]![index]!], tone);
    }
  }
  sculptor.lathe([[0.2, 0], [0, 0.03]], 10, PALETTE.monsterDark, { at: [0, 0.985, 0], stretch: [1, 0.92] }); // nothing inside
  // Stole and girdle in the Order's gold
  sculptor.lathe([[0.215, 0], [0.22, 0.06]], 10, PALETTE.innsmouthGold, { at: [0, 0.94, 0], stretch: [1, 0.92], surface: 'gloss', isOpenEnded: true });
  for (const side of [-1, 1]) {
    sculptor.sheet([[side * 0.05, 1.0, 0.205], [side * 0.14, 1.0, 0.185], [side * 0.19, 0.2, 0.375], [side * 0.08, 0.17, 0.405]], PALETTE.cultRobe);
    sculptor.sheet([[side * 0.08, 0.27, 0.405], [side * 0.19, 0.3, 0.372], [side * 0.19, 0.2, 0.385], [side * 0.08, 0.17, 0.412]], PALETTE.innsmouthGold, { surface: 'gloss' });
  }
}

/** The chest has opened like a door: two leaves of robe folded back, ribs of light between. */
function sculptOpenedTorso(sculptor: Sculptor): void {
  sculptor.lathe([[0.2, 0], [0.19, 0.12], [0.16, 0.22]], 9, ROBE, { stretch: [1, 0.85] });
  // The back still stands
  const backArc = 6;
  const pointAt = (step: number, height: number, radius: number): Vec3 => {
    const angle = Math.PI * 0.5 + (step / backArc) * Math.PI;
    return [Math.sin(angle) * radius, height, Math.cos(angle) * radius * 0.7 - 0.02];
  };
  const levels: readonly Vec3[] = [[0.15, 0.19, 0], [0.38, 0.27, 0], [0.6, 0.2, 0]];
  for (let level = 0; level + 1 < levels.length; level++) {
    const [low, lowRadius] = levels[level]!;
    const [high, highRadius] = levels[level + 1]!;
    for (let step = 0; step < backArc; step++) {
      sculptor.sheet([pointAt(step, low, lowRadius), pointAt(step + 1, low, lowRadius), pointAt(step + 1, high, highRadius), pointAt(step, high, highRadius)], shadeColour(ROBE, step % 2 === 0 ? 0.9 : 1.05));
    }
  }
  for (const side of [-1, 1]) {
    // Peeled-back leaves
    sculptor.sheet([[side * 0.13, 0.16, 0.12], [side * 0.27, 0.4, 0.0], [side * 0.46, 0.48, 0.2], [side * 0.34, 0.2, 0.26]], ROBE);
    sculptor.sheet([[side * 0.27, 0.4, 0.0], [side * 0.24, 0.6, -0.04], [side * 0.42, 0.7, 0.14], [side * 0.46, 0.48, 0.2]], shadeColour(ROBE, 1.2));
    for (let rib = 0; rib < 4; rib++) {
      const height = 0.24 + rib * 0.085;
      sculptor.limb([[side * 0.05, height, -0.12], [side * 0.2, height + 0.03, -0.02], [side * 0.27, height + 0.06, 0.13], [side * 0.22, height + 0.08, 0.24]], 0.018, 0.006, PALETTE.bone, { sides: 3 });
    }
  }
}

function sculptPriestHead(sculptor: Sculptor): void {
  const skin = PALETTE.changedSkin;
  sculptor.tube(0.05, 0.055, 0.12, 6, skin, { at: [0, -0.08, 0] });
  sculptor.lathe([[0.05, 0], [0.085, 0.05], [0.095, 0.12], [0.08, 0.19], [0.03, 0.24]], 8, skin, { stretch: [0.85, 1.15] });
  sculptor.lump([0.04, 0.055, 0.03], PALETTE.monsterDark, { at: [0, 0.055, 0.092] }); // the mouth, open
  for (const side of [-1, 1]) sculptor.lump([0.026, 0.026, 0.02], PALETTE.eldritch, { at: [side * 0.045, 0.135, 0.09], surface: 'eldritch' });
  sculptInnsmouthTiara(sculptor, [0, 0.165, 0], 0.115, [-0.05, 0, 0]);
}

interface Unfolding {
  /** 0 shut, 1 as wide as the gate allows. */
  openness: number;
  /** Multiplies the speed of everything that turns. */
  frenzy: number;
  /** Pushes the globes forward, at the player. */
  reach: number;
}

function poseCongeries(rig: Rig, time: number, state: Unfolding): void {
  const flow = time * state.frenzy;
  for (let globe = 0; globe < GLOBES; globe++) {
    // A spiral that widens as it climbs; each globe wanders on its own small orbit.
    const climb = globe / (GLOBES - 1);
    const angle = globe * 2.39996 + flow * (0.55 - climb * 0.25);
    const radius = (0.14 + Math.sin(climb * Math.PI * 0.85) * 0.66) * state.openness;
    const height = (climb * 1.5 - 0.12) * state.openness;
    rig.move(
      `globe${globe}`,
      Math.cos(angle) * radius + wander(flow, globe) * 0.05,
      height + wander(flow, globe * 3) * 0.06,
      Math.sin(angle) * radius * 0.6 - 0.26 * state.openness + state.reach * (1 - climb * 0.5) * 1.0,
    );
    const throb = 1 + Math.sin(flow * 1.7 + globe * 1.3) * 0.14;
    rig.scale(`globe${globe}`, throb * (0.35 + state.openness * 0.65));
  }
  rig.scale('rift', 1);
  for (let ribbon = 0; ribbon < RIBBONS; ribbon++) {
    for (let segment = 0; segment < RIBBON_SEGMENTS; segment++) {
      const ripple = Math.sin(flow * 1.6 - segment * 0.8 + ribbon * 1.05);
      rig.turn(ribbonJoint(ribbon, segment), ripple * 0.2 + (segment === 0 ? (1 - state.openness) * -0.45 : 0), Math.cos(flow * 1.1 - segment + ribbon) * 0.16, ripple * 0.1);
    }
  }
}

function poseInvocation(rig: Rig, time: number, lift: number): void {
  for (const [side, sign] of SIDES) {
    rig.turn(`${side}UpperArm`, wander(time * 0.5, sign * 2) * 0.1, 0, sign * (lift * 0.35 + Math.sin(time * 0.9) * 0.05));
    rig.turn(`${side}Forearm`, wander(time * 0.7, sign * 5) * 0.15, 0, sign * lift * 0.2);
  }
}

export function poseHierophant(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'idle':
      rig.move(BODY_JOINT, 0, 0.06 + Math.sin(time * 0.8) * 0.045, 0);
      rig.turn('torso', Math.sin(time * 0.6) * 0.03, wander(time * 0.3, 2) * 0.08, 0);
      rig.turn('head', wander(time * 0.6, 4) * 0.1, wander(time * 0.5, 7) * 0.25, 0);
      poseInvocation(rig, time, 0);
      poseCongeries(rig, time, { openness: 1 + Math.sin(time * 0.7) * 0.05, frenzy: 1, reach: 0 });
      break;
    case 'walk':
      // It does not walk. The distance is reconsidered.
      rig.move(BODY_JOINT, Math.sin(time * 2.1) * 0.04, 0.13 + Math.sin(time * 1.6) * 0.05, 0);
      rig.turn('robe', 0.12 + Math.sin(time * 2.4) * 0.03, 0, Math.sin(time * 1.9) * 0.04);
      rig.turn('torso', 0.12);
      poseInvocation(rig, time, -0.35);
      poseCongeries(rig, time, { openness: 0.95, frenzy: 1.6, reach: -0.1 });
      break;
    case 'run':
      // Nor does it hurry. The distance is simply reconsidered with more force.
      rig.move(BODY_JOINT, Math.sin(time * 3.4) * 0.05, 0.2 + Math.sin(time * 2.6) * 0.06, 0);
      rig.turn('robe', 0.3 + Math.sin(time * 5) * 0.05, 0, Math.sin(time * 3.1) * 0.06);
      rig.turn('torso', 0.26);
      rig.turn('head', -0.18);
      poseInvocation(rig, time * 1.6, -0.6);
      poseCongeries(rig, time, { openness: 1.05, frenzy: 2.4, reach: 0.15 });
      break;
    case 'attack': {
      const draw = pulse(time, 0, 0.32, 0.5);
      const release = pulse(time, 0.32, 0.55, 0.95);
      rig.move(BODY_JOINT, 0, 0.06 + draw * 0.16, release * 0.12);
      rig.turn('torso', -draw * 0.28 + release * 0.32);
      rig.turn('head', -draw * 0.2 + release * 0.5);
      poseInvocation(rig, time, draw * 1.3 - release * 1.1);
      poseCongeries(rig, time, { openness: 1 - draw * 0.45 + release * 0.35, frenzy: 2, reach: release * 0.85 });
      rig.scale('rift', 1 + draw * 0.9 + release * 0.3);
      break;
    }
    case 'hurt': {
      const recoil = pulse(time, 0, 0.1, 0.4);
      rig.move(BODY_JOINT, 0, 0.06, -recoil * 0.15);
      rig.turn('torso', -recoil * 0.25, recoil * 0.3, 0);
      rig.turn('head', recoil * 0.6, 0, recoil * 0.4);
      poseInvocation(rig, time, -recoil * 0.7);
      poseCongeries(rig, time, { openness: 1 - recoil * 0.4, frenzy: 1 + recoil, reach: 0 });
      break;
    }
    case 'die': {
      // The gate closes on him. One by one the globes go out, and the robe falls empty.
      const shut = easeBetween(time, 0.2, 1.7);
      const fall = easeBetween(time, 1.2, 2.2);
      poseInvocation(rig, time, 0.5 - fall * 2.6);
      poseCongeries(rig, time, { openness: 1.15 - shut * 1.0, frenzy: 1 + shut * 1.5, reach: 0 });
      for (let globe = 0; globe < GLOBES; globe++) {
        const start = 0.35 + ((globe * 7) % GLOBES) * 0.04;
        rig.scale(`globe${globe}`, 1 - easeBetween(time, start, start + 0.25));
      }
      rig.scale('rift', 1 + pulse(time, 1.0, 1.5, 1.8) * 1.4 - easeBetween(time, 1.6, 1.9));
      rig.scale('robe', 1 + fall * 0.35, 1 - fall * 0.86, 1 + fall * 0.35);
      rig.move('torso', 0, -fall * 0.86, fall * 0.1);
      rig.turn('torso', fall * 1.25, 0, fall * 0.2);
      rig.turn('head', fall * 0.8);
      for (let ribbon = 0; ribbon < RIBBONS; ribbon++) {
        rig.scale(ribbonJoint(ribbon, 0), 1, 1 - shut * 0.75, 1);
      }
      break;
    }
    case 'dormant':
      // Kneeling in the ring, nearly a man again, the light only just showing
      rig.scale('robe', 1.12, 0.66, 1.15);
      rig.move('torso', 0, -0.35, 0);
      rig.turn('torso', 0.22 + Math.sin(time * 0.7) * 0.03);
      rig.turn('head', 0.85);
      poseInvocation(rig, time, -2.3);
      poseCongeries(rig, time, { openness: 0.3, frenzy: 0.4, reach: 0 });
      break;
  }
}
