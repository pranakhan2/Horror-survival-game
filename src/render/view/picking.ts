/**
 * Works out what a tap landed on. Targets are deliberately generous: a finger is
 * wider than a mouse pointer, and creatures matter more than the ground beneath them.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import { inBounds } from '../../core/grid';
import type { PickResult } from '../api';
import type { Entities } from './entities';
import type { HeightField } from './heightField';
import type { InnerRooms } from './innerRooms';
import type { Interactables } from './interactables';

const ENTITY_RADIUS = 0.45;
const ENTITY_HEIGHT = 1.2;
const INTERACTABLE_RADIUS = 0.55;
const INNER_DOOR_HEIGHT = 1.4;
const INNER_DOOR_RADIUS = 0.42;
const TALLEST_INTERACTABLE_TARGET = 1.4;
/** Every target is at least this wide on screen, in CSS pixels (half of a 44-pixel touch target). */
const MINIMUM_TOUCH_RADIUS = 22;
const FURTHEST_PICK = 260;

export class Picker {
  private readonly raycaster = new THREE.Raycaster();

  constructor(
    private readonly camera: THREE.PerspectiveCamera,
    private readonly ground: HeightField,
    private readonly entities: Entities,
    private readonly interactables: Interactables,
    private readonly innerRooms: InnerRooms,
    private readonly mapSize: number,
  ) {}

  pick(
    screenX: number, screenY: number, viewport: { width: number; height: number },
    tilesPerPixel: number, insideBuildingId: number | null,
  ): PickResult {
    const pointer = new THREE.Vector2((screenX / viewport.width) * 2 - 1, 1 - (screenY / viewport.height) * 2);
    this.raycaster.setFromCamera(pointer, this.camera);
    const { ray } = this.raycaster;
    const touchRadius = MINIMUM_TOUCH_RADIUS * tilesPerPixel;

    const entity = nearestToRay(ray, this.entities.standing(), ({ position }) => ({
      base: position, height: ENTITY_HEIGHT, radius: Math.max(ENTITY_RADIUS, touchRadius),
    }));
    if (entity) return { type: 'entity', key: entity.key, tile: tileOf(entity.position) };

    const exposed = [...this.interactables.all].filter((item) => this.interactables.isExposed(item, insideBuildingId));
    const interactable = nearestToRay(ray, exposed, ({ root, height }) => ({
      base: root.position, height: Math.min(height, TALLEST_INTERACTABLE_TARGET), radius: Math.max(INTERACTABLE_RADIUS, touchRadius),
    }));
    if (interactable) return { type: 'interactable', id: interactable.spot.id, tile: { ...interactable.spot.tile } };

    // A shut door hides the floor behind it, so tapping its leaf means the doorway.
    const doorway = nearestToRay(ray, this.innerRooms.shutDoorsIn(insideBuildingId), (tile) => ({
      base: new THREE.Vector3(tile.x + 0.5, this.ground.surfaceAt(tile.x + 0.5, tile.y + 0.5), tile.y + 0.5),
      height: INNER_DOOR_HEIGHT, radius: INNER_DOOR_RADIUS,
    }));
    if (doorway) return { type: 'tile', tile: { ...doorway } };

    const place = this.ground.intersectRay(ray, FURTHEST_PICK);
    if (!place) return null;
    const tile = tileOf(place);
    return inBounds(this.mapSize, tile.x, tile.y) ? { type: 'tile', tile } : null;
  }
}

function tileOf(position: THREE.Vector3): GridPoint {
  return { x: Math.floor(position.x), y: Math.floor(position.z) };
}

/** The candidate whose upright capsule the ray passes closest to the middle of, or null when it misses them all. */
function nearestToRay<T>(
  ray: THREE.Ray, candidates: Iterable<T>, capsuleOf: (candidate: T) => { base: THREE.Vector3; height: number; radius: number },
): T | null {
  const foot = new THREE.Vector3();
  const head = new THREE.Vector3();
  let best: T | null = null;
  let bestMiss = 1;
  for (const candidate of candidates) {
    const { base, height, radius } = capsuleOf(candidate);
    foot.copy(base).setY(base.y + 0.15);
    head.copy(base).setY(base.y + Math.max(height - 0.15, 0.2));
    // Rounding can push a dead-centre hit fractionally below zero, hence the clamp.
    const miss = Math.sqrt(Math.max(0, ray.distanceSqToSegment(foot, head))) / radius;
    if (miss >= bestMiss) continue;
    best = candidate;
    bestMiss = miss;
  }
  return best;
}
