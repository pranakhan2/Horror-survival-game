/**
 * Shoggoth-spawn (`mire_lurker`): a bud of living protoplasm, dark and iridescent
 * as an oil slick, that makes eyes and limbs when it wants them and lets them go again.
 * Dormant, it is only a glossy hump in the marsh, with one or two eyes still open.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { mixColours, type Vec3 } from '../geometry';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

interface BlobPlan {
  at: Vec3;
  radii: Vec3;
}

const BLOBS: readonly BlobPlan[] = [
  { at: [0, 0.22, 0], radii: [0.46, 0.34, 0.44] },
  { at: [0.28, 0.16, 0.2], radii: [0.3, 0.22, 0.28] },
  { at: [-0.3, 0.17, 0.12], radii: [0.3, 0.25, 0.32] },
  { at: [0.05, 0.42, -0.08], radii: [0.3, 0.27, 0.28] },
  { at: [-0.12, 0.13, -0.34], radii: [0.32, 0.19, 0.27] },
  { at: [0.24, 0.13, -0.26], radii: [0.27, 0.19, 0.27] },
];

/** Where eyes can open: [blob index, position on that blob (unit direction)]. */
const EYES: readonly { blob: number; direction: Vec3; size: number }[] = [
  { blob: 3, direction: [0.15, 0.55, 0.8], size: 0.085 },
  { blob: 3, direction: [-0.62, 0.45, 0.6], size: 0.055 },
  { blob: 0, direction: [0.35, 0.35, 0.85], size: 0.07 },
  { blob: 2, direction: [-0.35, 0.6, 0.7], size: 0.075 },
  { blob: 1, direction: [0.55, 0.65, 0.5], size: 0.06 },
  { blob: 1, direction: [-0.1, 0.75, 0.65], size: 0.042 },
  { blob: 3, direction: [0.8, 0.55, -0.1], size: 0.06 },
  { blob: 4, direction: [-0.5, 0.8, -0.2], size: 0.065 },
  { blob: 2, direction: [-0.8, 0.5, -0.15], size: 0.045 },
  { blob: 5, direction: [0.5, 0.8, -0.3], size: 0.055 },
];
/** These stay open while it waits. */
const WATCHFUL_EYES = new Set([0, 1, 6]);

const PSEUDOPODS: readonly { at: Vec3; heading: number; length: number }[] = [
  { at: [0.3, 0.22, 0.3], heading: 0.45, length: 0.2 },
  { at: [-0.32, 0.24, 0.26], heading: -0.5, length: 0.22 },
  { at: [0.02, 0.5, 0.12], heading: 0, length: 0.2 },
  { at: [-0.38, 0.16, -0.3], heading: -2.2, length: 0.17 },
  { at: [0.42, 0.14, -0.2], heading: 1.9, length: 0.16 },
];
const POD_SEGMENTS = 4;
const POD_RADIUS = 0.115;

export function sculptShoggothSpawn(lookIndex: number): RigTemplate {
  const rig = new RigTemplate(new Rng(1931 + lookIndex));
  rig.joint('mass', BODY_JOINT, [0, 0, 0]);
  BLOBS.forEach((blob, index) => {
    rig.joint(`blob${index}`, 'mass', blob.at, (sculptor) => {
      const base = PALETTE.slime[index % PALETTE.slime.length]!;
      sculptor.lump(blob.radii, base, { detail: 1, wobble: 0.025, mottle: 0.22, topColour: mixColours(base, PALETTE.slimeSheen, 0.42), surface: 'slime' });
      // Smaller bubbles breaking the surface
      for (let bubble = 0; bubble < 5; bubble++) {
        const angle = sculptor.rng.range(0, Math.PI * 2);
        const height = sculptor.rng.range(0.1, 0.8);
        const reach = Math.sqrt(1 - height * height);
        const size = sculptor.rng.range(0.04, 0.085);
        const hue = sculptor.rng.pick([PALETTE.slime[2], PALETTE.slime[3], PALETTE.slimeSheen]);
        sculptor.lump([size, size, size], hue, { at: [Math.cos(angle) * reach * blob.radii[0], height * blob.radii[1], Math.sin(angle) * reach * blob.radii[2]], surface: 'slime' });
      }
    });
  });
  EYES.forEach((eye, index) => {
    const { radii } = BLOBS[eye.blob]!;
    const length = Math.hypot(...eye.direction);
    const [x, y, z] = eye.direction.map((value) => value / length) as [number, number, number];
    rig.joint(`eye${index}`, `blob${eye.blob}`, [x * radii[0] * 0.95, y * radii[1] * 0.95, z * radii[2] * 0.95], (sculptor) => {
      sculptor.lump([eye.size, eye.size, eye.size], PALETTE.unblinkingEye, { detail: 1, wobble: 0.002, mottle: 0.04, surface: 'slime' });
      sculptor.lump([eye.size * 0.45, eye.size * 0.62, eye.size * 0.3], PALETTE.monsterDark, { at: [0, 0, eye.size * 0.78], wobble: 0, surface: 'slime' });
    }, [-Math.asin(y) * 0.8, Math.atan2(x, z), 0]);
  });
  PSEUDOPODS.forEach((pod, index) => {
    let parent = 'mass';
    for (let segment = 0; segment < POD_SEGMENTS; segment++) {
      const name = podJoint(index, segment);
      const radius = POD_RADIUS * (1 - segment / (POD_SEGMENTS + 2.5));
      const nextRadius = POD_RADIUS * (1 - (segment + 1) / (POD_SEGMENTS + 2.5));
      rig.joint(name, parent, segment === 0 ? pod.at : [0, 0, pod.length], (sculptor) => {
        const colour = PALETTE.slime[(index + segment) % PALETTE.slime.length]!;
        sculptor.strut([0, 0, 0], [0, 0, pod.length], radius, nextRadius, colour, { sides: 6, surface: 'slime', topColour: mixColours(colour, PALETTE.slimeSheen, 0.4), wobble: 0.006 });
        sculptor.lump([radius * 1.05, radius * 1.05, radius * 1.05], colour, { surface: 'slime' });
        const isTip = segment === POD_SEGMENTS - 1;
        if (isTip) sculptor.lump([nextRadius * 1.25, nextRadius * 1.15, nextRadius * 1.5], colour, { at: [0, 0, pod.length], surface: 'slime' });
      }, segment === 0 ? [-0.55, pod.heading, 0] : [0.12, 0, 0]);
      parent = name;
    }
  });
  return rig;
}

function podJoint(pod: number, segment: number): string {
  return `pod${pod}_${segment}`;
}

interface Mood {
  /** Seconds of restlessness per second. */
  pace: number;
  /** 0 flat in the mud, 1 heaped up. */
  height: number;
  /** 0 no limbs, 1 fully extended. */
  limbs: number;
  /** Share of eyes open at any moment. */
  wakefulness: number;
}

const MOODS: Record<'idle' | 'walk' | 'attack' | 'dormant', Mood> = {
  idle: { pace: 1, height: 1, limbs: 0.75, wakefulness: 0.55 },
  walk: { pace: 2.4, height: 0.92, limbs: 0.95, wakefulness: 0.65 },
  attack: { pace: 3, height: 1.1, limbs: 1.1, wakefulness: 1 },
  dormant: { pace: 0.35, height: 0.42, limbs: 0, wakefulness: 0 },
};

function poseProtoplasm(rig: Rig, time: number, mood: Mood): void {
  const flow = time * mood.pace;
  rig.scale('mass', 1 + (1 - mood.height) * 0.35, mood.height, 1 + (1 - mood.height) * 0.35);
  BLOBS.forEach((_, index) => {
    const swell = Math.sin(flow * 1.7 + index * 1.9) * 0.1;
    rig.scale(`blob${index}`, 1 + swell, 1 - swell * 0.8 + Math.sin(flow * 1.1 + index) * 0.05, 1 + Math.cos(flow * 1.3 + index * 2.4) * 0.09);
    rig.move(`blob${index}`, wander(flow, index * 3) * 0.045, wander(flow, index * 5) * 0.03, wander(flow, index * 7) * 0.045);
  });
  EYES.forEach((_, index) => {
    const tide = Math.sin(flow * 0.8 + index * 2.63) * 0.5 + 0.5;
    const threshold = 1 - mood.wakefulness;
    const isWatchful = WATCHFUL_EYES.has(index);
    const openness = Math.max(easeBetween(tide, threshold - 0.12, threshold + 0.12), mood.wakefulness === 0 && isWatchful ? 0.9 : 0);
    rig.scale(`eye${index}`, openness);
    rig.turn(`eye${index}`, wander(time, index) * 0.25, wander(time * 1.2, index * 4) * 0.4, 0);
  });
  PSEUDOPODS.forEach((_, pod) => {
    const extension = mood.limbs * (0.72 + 0.28 * Math.sin(flow * 0.9 + pod * 2.1));
    rig.scale(podJoint(pod, 0), extension);
    for (let segment = 0; segment < POD_SEGMENTS; segment++) {
      rig.turn(podJoint(pod, segment), Math.sin(flow * 1.8 - segment * 0.9 + pod * 1.7) * 0.3, Math.cos(flow * 1.4 - segment * 0.8 + pod * 2.3) * 0.28, 0);
    }
  });
}

/** A flood in more of a hurry. */
const RUN_PACE = 1.6;

export function poseShoggothSpawn(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'run':
      poseShoggothSpawn(rig, 'walk', time * RUN_PACE);
      break;
    case 'idle':
      poseProtoplasm(rig, time, MOODS.idle);
      break;
    case 'dormant':
      poseProtoplasm(rig, time, MOODS.dormant);
      break;
    case 'walk': {
      // It pours: the front reaches out, the back catches up
      poseProtoplasm(rig, time, MOODS.walk);
      const phase = time * 7;
      BLOBS.forEach((blob, index) => rig.move(`blob${index}`, 0, Math.max(0, Math.sin(phase - blob.at[2] * 5)) * 0.07, Math.sin(phase - blob.at[2] * 4) * 0.12));
      rig.turn(BODY_JOINT, 0.06 + Math.sin(phase) * 0.05);
      break;
    }
    case 'attack': {
      poseProtoplasm(rig, time, MOODS.attack);
      const heap = pulse(time, 0, 0.2, 0.32);
      const lash = pulse(time, 0.2, 0.34, 0.6);
      rig.scale('mass', 1 - heap * 0.18 + lash * 0.1, MOODS.attack.height + heap * 0.4 - lash * 0.25, 1 - heap * 0.18 + lash * 0.3);
      rig.move(BODY_JOINT, 0, 0, lash * 0.25);
      for (const pod of [0, 1, 2]) {
        const girth = 1 + lash * 0.12;
        rig.scale(podJoint(pod, 0), girth, girth, 1 + heap * 0.2 + lash * 0.75);
        rig.turn(podJoint(pod, 0), -heap * 1.1 + lash * 0.35);
        for (let segment = 1; segment < POD_SEGMENTS; segment++) rig.turn(podJoint(pod, segment), -heap * 0.4 + lash * 0.12);
      }
      break;
    }
    case 'hurt': {
      const shock = pulse(time, 0, 0.08, 0.35);
      poseProtoplasm(rig, time, { ...MOODS.idle, wakefulness: 0.55 * (1 - shock), limbs: 0.75 - shock * 0.5 });
      rig.scale('mass', 1 + shock * 0.25, 1 - shock * 0.35, 1 + shock * 0.25);
      rig.move(BODY_JOINT, 0, 0, -shock * 0.12);
      break;
    }
    case 'die': {
      // Every eye opens; then it loses the idea of a shape and spreads out flat
      const melt = easeBetween(time, 0.25, 1.2);
      poseProtoplasm(rig, time, { pace: 4 * (1 - melt), height: 1, limbs: 0.75 * (1 - melt), wakefulness: time < 0.3 ? 1 : 1 - melt });
      EYES.forEach((_, index) => rig.scale(`eye${index}`, 1 - easeBetween(time, 0.25 + index * 0.06, 0.5 + index * 0.06)));
      rig.scale('mass', 1 + melt * 0.65, 1 - melt * 0.86, 1 + melt * 0.65);
      break;
    }
  }
}
