/**
 * The diorama camera: a long lens far away, looking down at about fifty degrees.
 * It eases after the player, turns in quarter circles, and can be dragged aside.
 */
import * as THREE from 'three';
import type { HeightField } from './heightField';
import { clamp, easeFactor, smoothstep } from './maths';

const FIELD_OF_VIEW_DEGREES = 30;
const PITCH_DEGREES = 50;
const DEFAULT_YAW = Math.PI / 4;
const DEFAULT_TILES_ACROSS = 24;
const CLOSEST_TILES_ACROSS = 12;
const WIDEST_TILES_ACROSS = 45;
/** Combat pulls the view in by this factor. */
const COMBAT_TIGHTENING = 0.88;
/** Approximate time to catch up with a moving target, in seconds. */
const FOLLOW_SECONDS = 0.32;
const TURN_SECONDS = 0.55;
const ZOOM_RATE = 9;
/** How quickly a dragged view returns once the target moves, per second. */
const PAN_RETURN_RATE = 3.5;
/** How far the view may be dragged from the target, in tiles. */
const FURTHEST_PAN = 26;
const HEIGHT_FOLLOW_RATE = 2.5;
/** The camera looks at this height above the ground, about a person's waist. */
const LOOK_HEIGHT = 0.6;
/** Target moves smaller than this do not cancel a drag, in tiles. */
const TARGET_MOVED_THRESHOLD = 0.05;

export class CameraRig {
  readonly camera = new THREE.PerspectiveCamera(FIELD_OF_VIEW_DEGREES, 1, 4, 260);
  /** The point on the ground at the centre of the view. */
  readonly focus = new THREE.Vector3();
  /** Horizontal unit vector pointing into the screen (x, z). */
  readonly viewAway = new THREE.Vector2(0, -1);
  /** Current width of the view at the target, in tiles. */
  tilesAcross = DEFAULT_TILES_ACROSS;

  private readonly target = new THREE.Vector2();
  private readonly followed = new THREE.Vector2();
  private readonly velocity = new THREE.Vector2();
  private readonly pan = new THREE.Vector2();
  private isPanReturning = false;
  private groundHeight = 0;
  private goalTilesAcross = DEFAULT_TILES_ACROSS;
  private combatAmount = 0;
  private yaw = DEFAULT_YAW;
  private turnFrom = DEFAULT_YAW;
  private turnTo = DEFAULT_YAW;
  private turnProgress = 1;
  private viewportWidth = 1;

  constructor(private readonly ground: HeightField) {}

  resize(width: number, height: number): void {
    this.viewportWidth = width;
    this.camera.aspect = width / Math.max(height, 1);
    this.camera.updateProjectionMatrix();
  }

  setTarget(x: number, y: number, snap: boolean): void {
    if (Math.hypot(x - this.target.x, y - this.target.y) > TARGET_MOVED_THRESHOLD) this.isPanReturning = true;
    this.target.set(x, y);
    if (!snap) return;
    this.followed.copy(this.target);
    this.velocity.set(0, 0);
    this.pan.set(0, 0);
    this.groundHeight = this.lookHeightAt(x, y);
  }

  /** Factors above 1 zoom in. */
  zoomBy(factor: number): void {
    if (!(factor > 0)) return;
    this.goalTilesAcross = clamp(this.goalTilesAcross / factor, CLOSEST_TILES_ACROSS, WIDEST_TILES_ACROSS);
  }

  rotateBy(quarterTurns: number): void {
    this.turnFrom = this.yaw;
    // Seen from above, a clockwise turn of the camera decreases its yaw.
    this.turnTo -= quarterTurns * (Math.PI / 2);
    this.turnProgress = 0;
  }

  /** Drags the ground with the finger: moving right shows what lies to the left. */
  panBy(deltaX: number, deltaY: number): void {
    const tilesPerPixel = this.tilesAcross / this.viewportWidth;
    const away = (deltaY * tilesPerPixel) / Math.sin(THREE.MathUtils.degToRad(PITCH_DEGREES));
    const right = { x: -this.viewAway.y, y: this.viewAway.x };
    this.pan.x += this.viewAway.x * away - right.x * deltaX * tilesPerPixel;
    this.pan.y += this.viewAway.y * away - right.y * deltaX * tilesPerPixel;
    this.pan.clampLength(0, FURTHEST_PAN);
    this.isPanReturning = false;
  }

  update(inCombat: boolean, deltaSeconds: number): void {
    this.followTarget(deltaSeconds);
    if (this.isPanReturning) {
      this.pan.multiplyScalar(1 - easeFactor(PAN_RETURN_RATE, deltaSeconds));
      if (this.pan.lengthSq() < 0.0001) {
        this.pan.set(0, 0);
        this.isPanReturning = false;
      }
    }
    if (this.turnProgress < 1) {
      this.turnProgress = Math.min(1, this.turnProgress + deltaSeconds / TURN_SECONDS);
      this.yaw = THREE.MathUtils.lerp(this.turnFrom, this.turnTo, smoothstep(0, 1, this.turnProgress));
    }
    this.combatAmount += ((inCombat ? 1 : 0) - this.combatAmount) * easeFactor(2.5, deltaSeconds);
    const goalWidth = this.goalTilesAcross * THREE.MathUtils.lerp(1, COMBAT_TIGHTENING, this.combatAmount);
    this.tilesAcross += (goalWidth - this.tilesAcross) * easeFactor(ZOOM_RATE, deltaSeconds);

    const focusX = this.followed.x + this.pan.x;
    const focusY = this.followed.y + this.pan.y;
    this.groundHeight += (this.lookHeightAt(focusX, focusY) - this.groundHeight) * easeFactor(HEIGHT_FOLLOW_RATE, deltaSeconds);
    this.focus.set(focusX, this.groundHeight, focusY);
    this.placeCamera();
  }

  /** Critically damped spring: quick to start, never overshoots. */
  private followTarget(deltaSeconds: number): void {
    const stiffness = 2 / FOLLOW_SECONDS;
    const decay = Math.exp(-stiffness * deltaSeconds);
    for (const axis of ['x', 'y'] as const) {
      const offset = this.followed[axis] - this.target[axis];
      const carried = (this.velocity[axis] + stiffness * offset) * deltaSeconds;
      this.velocity[axis] = (this.velocity[axis] - stiffness * carried) * decay;
      this.followed[axis] = this.target[axis] + (offset + carried) * decay;
    }
  }

  private lookHeightAt(x: number, y: number): number {
    return Math.max(this.ground.surfaceAt(x, y), 0) + LOOK_HEIGHT;
  }

  private placeCamera(): void {
    const halfFieldOfView = THREE.MathUtils.degToRad(FIELD_OF_VIEW_DEGREES / 2);
    const distance = this.tilesAcross / (2 * Math.tan(halfFieldOfView) * this.camera.aspect);
    const pitch = THREE.MathUtils.degToRad(PITCH_DEGREES);
    this.viewAway.set(-Math.sin(this.yaw), -Math.cos(this.yaw));
    this.camera.position.set(
      this.focus.x - this.viewAway.x * Math.cos(pitch) * distance,
      this.focus.y + Math.sin(pitch) * distance,
      this.focus.z - this.viewAway.y * Math.cos(pitch) * distance,
    );
    this.camera.lookAt(this.focus);
    this.camera.updateMatrixWorld();
  }
}
