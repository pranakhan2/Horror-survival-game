/**
 * Bones and flesh: the measurements every islander shares, in world units for an
 * adult 1.2 units (seven and a half heads) tall, before stature and girth.
 */
import type { Form, Section } from './form';
import type { HumanLook } from './looks';

export const HIP_HEIGHT = 0.62;
export const THIGH_LENGTH = 0.28;
export const SHIN_LENGTH = 0.275;
/** The thigh's socket lies a little below the hip joint. */
export const THIGH_DROP = 0.01;
export const ANKLE_HEIGHT = HIP_HEIGHT - THIGH_DROP - THIGH_LENGTH - SHIN_LENGTH;
export const UPPER_ARM_LENGTH = 0.215;
export const FOREARM_LENGTH = 0.195;
/** Waist above hip joint; heights below are measured from here. */
export const WAIST_RISE = 0.05;
export const SHOULDER_HEIGHT = 0.276;
export const NECK_TOP = 0.375;

export const SIDES = [['left', 1], ['right', -1]] as const;

const MANS_TORSO: Form = [
  { y: -0.05, side: 0.106, front: 0.078, back: 0.082, shade: 0.86 },
  { y: 0.03, side: 0.103, front: 0.08, back: 0.07, shade: 0.84 },
  { y: 0.12, side: 0.12, front: 0.09, back: 0.08, shade: 0.95 },
  { y: 0.21, side: 0.136, front: 0.096, back: 0.092, shade: 1.02 },
  { y: 0.27, side: 0.138, front: 0.082, back: 0.088, shade: 1.1 },
  { y: 0.31, side: 0.112, front: 0.06, back: 0.074, shade: 1.18 },
  { y: 0.34, side: 0.058, front: 0.046, back: 0.056, shade: 1.1 },
];

const WOMANS_TORSO: Form = [
  { y: -0.05, side: 0.112, front: 0.078, back: 0.088, shade: 0.88 },
  { y: 0.03, side: 0.088, front: 0.068, back: 0.062, shade: 0.82 },
  { y: 0.12, side: 0.1, front: 0.082, back: 0.068, shade: 0.93 },
  { y: 0.19, side: 0.113, front: 0.108, back: 0.078, shade: 1.05 },
  { y: 0.27, side: 0.118, front: 0.074, back: 0.078, shade: 1.1 },
  { y: 0.31, side: 0.095, front: 0.053, back: 0.066, shade: 1.16 },
  { y: 0.34, side: 0.05, front: 0.041, back: 0.05, shade: 1.08 },
];

/** Shirt size: the torso from hips to the base of the neck, heights from the waist. */
export function torsoForm(look: HumanLook): Section[] {
  const paunch = Math.max(0, look.girth - 1) * (look.isWoman ? 0.05 : 0.11);
  return (look.isWoman ? WOMANS_TORSO : MANS_TORSO).map((section) => {
    // Extra weight settles low and in front, and never widens the neck.
    const girth = section.y > 0.3 ? 1 + (look.girth - 1) * 0.35 : look.girth;
    const belly = paunch * Math.max(0, 1 - Math.abs(section.y - 0.04) / 0.18);
    return { ...section, side: section.side * girth, front: section.front * girth + belly, back: section.back * girth };
  });
}

export function shoulderReach(look: HumanLook): number {
  return (look.isWoman ? 0.12 : 0.143) * (1 + (look.girth - 1) * 0.6);
}

/** Limbs thicken less than bodies do. */
export function limbGirth(look: HumanLook): number {
  return (look.isWoman ? 0.88 : 1) * (1 + (look.girth - 1) * 0.6);
}
