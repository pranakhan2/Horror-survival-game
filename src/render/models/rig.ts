/**
 * Jointed models and the bookkeeping that animates them.
 *
 * A creature is sculpted once as a template: a tree of named joints, each with a
 * little geometry of its own. Every individual on the island is a clone of that
 * tree sharing the same geometry and materials, posed by a function of
 * (animation, time). Poses are written as offsets from the rest pose, and a change
 * of animation is eased over a fraction of a second so nothing snaps.
 */
import * as THREE from 'three';
import type { Rng } from '../../core/rng';
import type { AnimatedModel, AnimationName } from '../api';
import { Sculptor, type FinishOptions, type Vec3 } from './geometry';

/** The joint every rig has: the whole body, for falls, hops and lunges. The root itself belongs to the view. */
export const BODY_JOINT = 'body';

const TRANSITION_SECONDS = 0.14;
/** Limbs hang from joints, so ground shading by local height would be wrong; creatures are toned by colour instead. */
const JOINT_FINISH: FinishOptions = { groundShade: 1 };

/** Assembles a rig template joint by joint. */
export class RigTemplate {
  readonly root = new THREE.Group();
  private readonly joints = new Map<string, THREE.Object3D>();

  constructor(private readonly rng: Rng) {
    this.joint(BODY_JOINT, null, [0, 0, 0]);
  }

  /** Adds a joint at an offset from its parent and sculpts what hangs from it, in the joint's own space. */
  joint(name: string, parent: string | null, at: Vec3, sculpt?: (sculptor: Sculptor) => void, restTurn: Vec3 = [0, 0, 0]): void {
    const joint = new THREE.Group();
    joint.name = name;
    joint.userData['joint'] = name;
    joint.position.set(...at);
    joint.rotation.set(...restTurn);
    if (sculpt) {
      const sculptor = new Sculptor(this.rng.fork(name));
      sculpt(sculptor);
      for (const mesh of [...sculptor.build(JOINT_FINISH).children]) joint.add(mesh);
    }
    const parentJoint = parent === null ? this.root : this.joints.get(parent);
    if (!parentJoint) throw new Error(`Rig joint "${name}" has unknown parent "${parent}"`);
    parentJoint.add(joint);
    this.joints.set(name, joint);
  }
}

interface RestPose {
  position: THREE.Vector3;
  rotation: THREE.Euler;
}

/** One individual's joints, posed relative to rest. */
export class Rig {
  readonly root: THREE.Object3D;
  private readonly joints = new Map<string, THREE.Object3D>();
  private readonly restPoses = new Map<string, RestPose>();

  constructor(template: RigTemplate) {
    this.root = template.root.clone(true);
    this.root.traverse((object) => {
      const name: unknown = object.userData['joint'];
      if (typeof name !== 'string') return;
      this.joints.set(name, object);
      this.restPoses.set(name, { position: object.position.clone(), rotation: object.rotation.clone() });
    });
  }

  allJoints(): Iterable<THREE.Object3D> {
    return this.joints.values();
  }

  resetToRest(): void {
    for (const [name, joint] of this.joints) {
      const rest = this.restPoses.get(name)!;
      joint.position.copy(rest.position);
      joint.rotation.copy(rest.rotation);
      joint.scale.set(1, 1, 1);
    }
  }

  /** Adds to a joint's rotation, in radians. Joints a rig lacks are ignored, so poses can be shared between bodies. */
  turn(name: string, x: number, y = 0, z = 0): void {
    const joint = this.joints.get(name);
    if (!joint) return;
    joint.rotation.x += x;
    joint.rotation.y += y;
    joint.rotation.z += z;
  }

  /** Pulls a joint towards a fixed offset from rest; `firmness` 1 cancels whatever else has turned it. */
  steady(name: string, x: number, y: number, z: number, firmness: number): void {
    const joint = this.joints.get(name);
    if (!joint) return;
    const rest = this.restPoses.get(name)!.rotation;
    joint.rotation.x += (rest.x + x - joint.rotation.x) * firmness;
    joint.rotation.y += (rest.y + y - joint.rotation.y) * firmness;
    joint.rotation.z += (rest.z + z - joint.rotation.z) * firmness;
  }

  /** Adds to a joint's position. */
  move(name: string, x: number, y: number, z: number): void {
    const joint = this.joints.get(name);
    if (!joint) return;
    joint.position.x += x;
    joint.position.y += y;
    joint.position.z += z;
  }

  scale(name: string, x: number, y = x, z = x): void {
    this.joints.get(name)?.scale.set(Math.max(x, 1e-3), Math.max(y, 1e-3), Math.max(z, 1e-3));
  }
}

export type PoseFunction = (rig: Rig, animation: AnimationName, time: number) => void;

/** Seconds each one-shot animation lasts. */
export interface OneShotDurations {
  attack: number;
  hurt: number;
  die: number;
}

export const DEFAULT_DURATIONS: OneShotDurations = { attack: 0.5, hurt: 0.35, die: 1 };

interface JointSnapshot {
  joint: THREE.Object3D;
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
}

/** Brings one clone of a template to life. */
export function createAnimatedModel(template: RigTemplate, applyPose: PoseFunction, durations: OneShotDurations = DEFAULT_DURATIONS): AnimatedModel {
  const rig = new Rig(template);
  let currentAnimation: AnimationName | null = null;
  let departingPose: JointSnapshot[] = [];

  const duration = (animation: AnimationName): number =>
    animation === 'attack' || animation === 'hurt' || animation === 'die' ? durations[animation] : 0;

  return {
    root: rig.root,
    duration,
    pose(animation, time) {
      if (animation !== currentAnimation) {
        departingPose = currentAnimation === null ? [] : captureSnapshot(rig);
        currentAnimation = animation;
      }
      const length = duration(animation);
      rig.resetToRest();
      applyPose(rig, animation, length > 0 ? Math.min(time, length) : time);
      if (time < TRANSITION_SECONDS) easeFrom(departingPose, time / TRANSITION_SECONDS);
    },
  };
}

function captureSnapshot(rig: Rig): JointSnapshot[] {
  return [...rig.allJoints()].map((joint) => ({
    joint, position: joint.position.clone(), quaternion: joint.quaternion.clone(), scale: joint.scale.clone(),
  }));
}

function easeFrom(departing: readonly JointSnapshot[], progress: number): void {
  for (const { joint, position, quaternion, scale } of departing) {
    joint.position.lerpVectors(position, joint.position, progress);
    joint.quaternion.slerpQuaternions(quaternion, joint.quaternion.clone(), progress);
    joint.scale.lerpVectors(scale, joint.scale, progress);
  }
}

// ---------------------------------------------------------------------------
// Timing helpers for pose functions
// ---------------------------------------------------------------------------

/** 0 before `from`, 1 after `to`, eased between. */
export function easeBetween(time: number, from: number, to: number): number {
  const progress = Math.min(1, Math.max(0, (time - from) / (to - from)));
  return progress * progress * (3 - 2 * progress);
}

/** Rises from 0 to 1 at `peak`, then returns to 0 at `end`: wind-ups, flinches, lunges. */
export function pulse(time: number, start: number, peak: number, end: number): number {
  return easeBetween(time, start, peak) * (1 - easeBetween(time, peak, end));
}

/** Smooth wandering value in about -1..1, for restlessness that never visibly repeats. */
export function wander(time: number, offset: number): number {
  return (Math.sin(time * 1.13 + offset) + Math.sin(time * 0.71 + offset * 2.3) * 0.8 + Math.sin(time * 1.93 + offset * 0.7) * 0.4) / 2.2;
}
