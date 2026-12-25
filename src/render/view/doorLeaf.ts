/**
 * A building's front door. The library hangs each leaf on a pivot that records
 * its open and closed angles; this swings it between the two. A door that starts
 * locked stays shut until it is unlocked or someone is inside, and barring the door shuts it.
 */
import * as THREE from 'three';
import { bakeModel, bakedGroup } from './bakeModel';
import { easeFactor } from './maths';
import type { SurfaceMaterials } from './surfaceMaterials';

/** What the model library calls the pivot. */
const DOOR_PIVOT_NAME = 'door';
/** How briskly a door swings, per second. */
const SWING_RATE = 7;
/** How far a slammed door is flung, as a share of its whole swing. */
const SLAM_SHARE = 0.4;
/** Angles closer than this to the goal count as arrived, in radians. */
const ARRIVED_ANGLE = 0.002;

export class DoorLeaf {
  readonly leaf: THREE.Group;
  private readonly openAngle: number;
  private readonly closedAngle: number;
  private isUnlocked: boolean;
  private isBarred = false;

  private constructor(pivot: THREE.Object3D, origin: THREE.Vector3, materials: SurfaceMaterials) {
    this.openAngle = angleFrom(pivot, 'openAngle');
    this.closedAngle = angleFrom(pivot, 'closedAngle');
    this.isUnlocked = Math.abs(pivot.rotation.y - this.openAngle) < ARRIVED_ANGLE;
    this.leaf = bakedGroup(bakeModel(pivot, materials, { isWall: true }));
    // A door's shadow would fall on its own wall, and with a town in view the extra draws add up.
    for (const part of this.leaf.children) part.castShadow = false;
    this.leaf.position.copy(pivot.position).add(origin);
    this.leaf.rotation.copy(pivot.rotation);
  }

  /** The door hung directly in a building's `body`, or null when it has none. `origin` is the building's corner. */
  static of(body: THREE.Object3D, origin: THREE.Vector3, materials: SurfaceMaterials): DoorLeaf | null {
    const pivot = findDoorPivot(body);
    return pivot ? new DoorLeaf(pivot, origin, materials) : null;
  }

  /** The lock has been dealt with, so the door may stand open. */
  unlock(): void {
    this.isUnlocked = true;
  }

  setBarred(isBarred: boolean): void {
    this.isBarred = isBarred;
  }

  /** Flings the door ajar (or half shut) for it to bang back to where it belongs. */
  slam(): void {
    this.leaf.rotation.y += (this.openAngle + this.closedAngle - 2 * this.leaf.rotation.y) * SLAM_SHARE;
  }

  update(deltaSeconds: number): void {
    const goal = this.isUnlocked && !this.isBarred ? this.openAngle : this.closedAngle;
    const remaining = goal - this.leaf.rotation.y;
    if (remaining === 0) return;
    this.leaf.rotation.y = Math.abs(remaining) < ARRIVED_ANGLE
      ? goal
      : this.leaf.rotation.y + remaining * easeFactor(SWING_RATE, deltaSeconds);
  }
}

export function findDoorPivot(body: THREE.Object3D): THREE.Object3D | null {
  return body.children.find((child) => child.name === DOOR_PIVOT_NAME) ?? null;
}

function angleFrom(pivot: THREE.Object3D, key: 'openAngle' | 'closedAngle'): number {
  const angle: unknown = pivot.userData[key];
  return typeof angle === 'number' ? angle : pivot.rotation.y;
}
