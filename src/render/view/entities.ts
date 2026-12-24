/**
 * The living and the not-quite-dead: keeps one animated model per `EntityView`,
 * smooths its movement, plays its animations and carries its lamp.
 */
import * as THREE from 'three';
import type { AnimatedModel, AnimationName, EntityView, ModelLibrary, SceneConditions } from '../api';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import type { BillboardBatch } from './billboards';
import { FigureMerger } from './figureMerging';
import type { HeightField } from './heightField';
import type { LightPool } from './lampGlow';
import { flameFlicker } from './lampGlow';
import { easeFactor, wrapAngle } from './maths';
import type { SurfaceMaterials } from './surfaceMaterials';
import { materialsOf } from './surfaceMaterials';

const POSITION_RATE = 22;
const TURN_RATE = 11;
const HEIGHT_RATE = 14;
/** Jumps longer than this are teleports, not steps, in tiles. */
const TELEPORT_DISTANCE = 3;

/** Where a carried lamp hangs relative to its bearer, in world units. */
const LAMP_FORWARD = 0.34;
const LAMP_SIDE = 0.24;
const LAMP_HEIGHT = 0.85;
/** Light radius for lamp bearers other than the player, in tiles. */
const SURVIVOR_LIGHT_RADIUS = 4;
/** Lamplight brightness per tile of radius. */
const LAMP_INTENSITY_PER_TILE = 1.5;
/** A lamp's light dies out completely at this multiple of its useful radius. */
const LAMP_REACH_FACTOR = 1.9;

const GHOST_OPACITY = 0.38;
/** Radius of the soft contact shadow under each figure, in tiles. */
const CONTACT_SHADOW_RADIUS = 0.46;
const MAXIMUM_CONTACT_SHADOWS = 48;

/** A translucent copy of a library material, and the original whose colours it keeps following. */
interface GhostMaterial {
  source: THREE.Material;
  copy: THREE.Material;
}

interface EntityActor {
  model: AnimatedModel;
  view: EntityView;
  animation: AnimationName;
  animationStartedAt: number;
  height: number;
  ghostMaterials: GhostMaterial[];
}

export class Entities {
  readonly group = new THREE.Group();
  private readonly actors = new Map<string, EntityActor>();
  private readonly merger = new FigureMerger();
  private readonly contactShadows: THREE.InstancedMesh;
  private readonly lampColour = new THREE.Color(PALETTE.lamplight);

  constructor(
    private readonly models: ModelLibrary,
    private readonly ground: HeightField,
    private readonly materials: SurfaceMaterials,
    private readonly atmosphere: Atmosphere,
  ) {
    this.contactShadows = createContactShadows();
    this.group.add(this.contactShadows);
  }

  /** Where a figure is drawn right now, or null when it is not in the scene. */
  positionOf(key: string): THREE.Vector3 | null {
    return this.actors.get(key)?.model.root.position ?? null;
  }

  /** Every figure in the scene with its current drawn position. */
  *standing(): Iterable<{ key: string; position: THREE.Vector3 }> {
    for (const [key, actor] of this.actors) yield { key, position: actor.model.root.position };
  }

  /** `reach` is how far from `focus`, in tiles, anything can still be seen. */
  update(
    entities: readonly EntityView[], conditions: SceneConditions, time: number, deltaSeconds: number,
    focus: THREE.Vector3, reach: number, halos: BillboardBatch, lights: LightPool,
  ): void {
    this.removeMissing(entities);
    let shadowCount = 0;
    let hasPlayerLamp = false;
    const shadowMatrix = new THREE.Matrix4();

    for (const view of entities) {
      const actor = this.actors.get(view.key) ?? this.createActor(view, time);
      actor.view = view;
      if (view.animation !== actor.animation) {
        actor.animation = view.animation;
        actor.animationStartedAt = time;
      }
      this.moveActor(actor, view, deltaSeconds);
      const { position } = actor.model.root;
      actor.model.root.visible = Math.hypot(position.x - focus.x, position.z - focus.z) < reach;
      if (!actor.model.root.visible) continue;
      // Human figures read this each pose to decide whether a light is held in the hand.
      actor.model.root.userData['carriesLight'] = view.carriesLight;
      this.animateActor(actor, time);

      if (!view.ghostly && shadowCount < MAXIMUM_CONTACT_SHADOWS) {
        this.contactShadows.setMatrixAt(shadowCount++, shadowMatrix.makeTranslation(position.x, position.y + 0.035, position.z));
      }
      if (view.carriesLight) {
        const isPlayer = view.model.type === 'player';
        const radius = isPlayer ? conditions.playerLightRadius : SURVIVOR_LIGHT_RADIUS;
        if (radius <= 0) continue;
        this.shineLamp(actor, radius, time, isPlayer ? 0 : position.distanceTo(focus), halos, lights);
        hasPlayerLamp ||= isPlayer;
      }
    }
    if (!hasPlayerLamp) this.atmosphere.uniforms.atmosphereLamp.value.w = 0;
    this.contactShadows.count = shadowCount;
    this.contactShadows.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    for (const actor of this.actors.values()) this.discard(actor);
    this.actors.clear();
    this.merger.dispose();
    this.contactShadows.geometry.dispose();
    (this.contactShadows.material as THREE.Material).dispose();
    this.contactShadows.dispose();
  }

  private createActor(view: EntityView, time: number): EntityActor {
    const model = this.createModel(view);
    const actor: EntityActor = {
      model, view, animation: view.animation,
      // A corpse seen for the first time (after loading a game, say) has long since finished falling.
      animationStartedAt: view.animation === 'die' ? time - model.duration('die') : time,
      height: this.ground.surfaceAt(view.x, view.y), ghostMaterials: [],
    };
    if (view.ghostly) actor.ghostMaterials = giveGhostMaterials(model.root);
    this.materials.adoptInPlace(model.root, { hasRim: true });
    model.root.position.set(view.x, actor.height, view.y);
    model.root.rotation.y = view.facing;
    this.merger.merge(model.root);
    this.group.add(model.root);
    this.actors.set(view.key, actor);
    return actor;
  }

  private createModel(view: EntityView): AnimatedModel {
    switch (view.model.type) {
      case 'player': return this.models.createPlayer();
      case 'survivor': return this.models.createSurvivor(view.model.appearanceSeed);
      case 'monster': return this.models.createMonster(view.model.kind);
    }
  }

  private moveActor(actor: EntityActor, view: EntityView, deltaSeconds: number): void {
    const { root } = actor.model;
    const isTeleport = Math.hypot(view.x - root.position.x, view.y - root.position.z) > TELEPORT_DISTANCE;
    const step = isTeleport ? 1 : easeFactor(POSITION_RATE, deltaSeconds);
    root.position.x += (view.x - root.position.x) * step;
    root.position.z += (view.y - root.position.z) * step;
    const surface = this.ground.surfaceAt(root.position.x, root.position.z);
    actor.height += (surface - actor.height) * (isTeleport ? 1 : easeFactor(HEIGHT_RATE, deltaSeconds));
    root.position.y = actor.height;
    root.rotation.y += wrapAngle(view.facing - root.rotation.y) * (isTeleport ? 1 : easeFactor(TURN_RATE, deltaSeconds));
  }

  private animateActor(actor: EntityActor, time: number): void {
    actor.model.pose(actor.animation, time - actor.animationStartedAt);
    if (actor.ghostMaterials.length === 0) return;
    const waver = 0.6 + 0.25 * Math.sin(time * 2.3) + 0.15 * Math.sin(time * 7.1);
    for (const { source, copy } of actor.ghostMaterials) {
      copy.opacity = source.opacity * GHOST_OPACITY * waver;
      // The library drifts the Colour's hue through its shared material; a plain copy would stand still.
      if (source instanceof THREE.MeshStandardMaterial && copy instanceof THREE.MeshStandardMaterial) {
        copy.color.copy(source.color);
        copy.emissive.copy(source.emissive);
      }
    }
    actor.model.root.position.x += Math.sin(time * 3.1) * 0.03;
    actor.model.root.scale.set(1 + Math.sin(time * 1.9) * 0.03, 1 + Math.sin(time * 1.3) * 0.05, 1);
  }

  /** Lights the ground, puts a halo on the lamp, and for the player pushes back the fog. */
  private shineLamp(
    actor: EntityActor, radius: number, time: number, distance: number, halos: BillboardBatch, lights: LightPool,
  ): void {
    const { root } = actor.model;
    const facing = root.rotation.y;
    const flicker = flameFlicker(time, 0);
    const place = new THREE.Vector3(
      root.position.x + Math.sin(facing) * LAMP_FORWARD - Math.cos(facing) * LAMP_SIDE,
      root.position.y + LAMP_HEIGHT,
      root.position.z + Math.cos(facing) * LAMP_FORWARD + Math.sin(facing) * LAMP_SIDE,
    );
    halos.add(place, 0.9, this.lampColour, 0.5 * flicker, 'glow');
    // The light itself burns a little higher than the lamp, so the bearer's feet are not swallowed in glare.
    lights.request(place.clone().setY(place.y + 1), this.lampColour, radius * LAMP_INTENSITY_PER_TILE * flicker, radius * LAMP_REACH_FACTOR, distance);
    if (actor.view.model.type === 'player') {
      this.atmosphere.uniforms.atmosphereLamp.value.set(place.x, place.y, place.z, radius);
    }
  }

  private removeMissing(entities: readonly EntityView[]): void {
    const present = new Set(entities.map((view) => view.key));
    for (const [key, actor] of this.actors) {
      if (present.has(key)) continue;
      this.discard(actor);
      this.actors.delete(key);
    }
  }

  /** Library materials and geometries may be shared between creatures, so only our own copies are freed. */
  private discard(actor: EntityActor): void {
    this.group.remove(actor.model.root);
    actor.model.root.traverse((object) => { if (object instanceof THREE.SkinnedMesh) object.skeleton.dispose(); });
    for (const { copy } of actor.ghostMaterials) copy.dispose();
  }
}

/** Swaps every material for a translucent copy owned by this one figure. */
function giveGhostMaterials(root: THREE.Object3D): GhostMaterial[] {
  const copies = new Map<THREE.Material, THREE.Material>();
  const ghostOf = (source: THREE.Material): THREE.Material => {
    let copy = copies.get(source);
    if (!copy) {
      copy = source.clone();
      copy.transparent = true;
      copy.opacity = GHOST_OPACITY;
      copies.set(source, copy);
    }
    return copy;
  };
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.castShadow = false;
    const ghosts = materialsOf(object).map(ghostOf);
    object.material = Array.isArray(object.material) ? ghosts : ghosts[0]!;
  });
  return [...copies].map(([source, copy]) => ({ source, copy }));
}

/** Soft dark discs that keep figures planted on the ground when the moon casts no real shadow. */
function createContactShadows(): THREE.InstancedMesh {
  const geometry = new THREE.PlaneGeometry(CONTACT_SHADOW_RADIUS * 2, CONTACT_SHADOW_RADIUS * 2);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec2 vOffset;
      void main() {
        vOffset = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec2 vOffset;
      void main() {
        float falloff = max(0.0, 1.0 - dot(vOffset, vOffset));
        gl_FragColor = vec4(0.0, 0.0, 0.0, falloff * 0.55);
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
  });
  const shadows = new THREE.InstancedMesh(geometry, material, MAXIMUM_CONTACT_SHADOWS);
  shadows.frustumCulled = false;
  shadows.renderOrder = 2;
  return shadows;
}
