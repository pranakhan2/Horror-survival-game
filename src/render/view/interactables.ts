/**
 * Containers, notes and devices: everything the player can use. Handles how they
 * look once searched or switched on, and the faint glint that marks unused ones.
 */
import * as THREE from 'three';
import type { DeviceSpot, Interactable, IslandData } from '../../world/types';
import { PALETTE } from '../palette';
import type { ModelLibrary } from '../api';
import { bakeModel, bakedGroup } from './bakeModel';
import type { BillboardBatch } from './billboards';
import type { HeightField } from './heightField';
import type { LampGlow } from './lampGlow';
import { findGlow } from './lampGlow';
import type { LighthouseBeam } from './lighthouseBeam';
import { smoothstep } from './maths';
import { createNoteModel } from './noteModel';
import type { SurfaceMaterials } from './surfaceMaterials';

/** Names the model library may give to parts that change with state. */
const LID_NAME = 'lid';
const BELL_NAME = 'bell';
const GLOW_NAME = 'glow';
const OPEN_LID_ANGLE = -1.25;
/** How quickly a lid swings, per second. */
const LID_RATE = 6;

/** A struck bell swings this many times a second, this wide at first (radians), and falls still at this rate per second. */
const BELL_SWINGS_PER_SECOND = 0.85;
const BELL_ANGLE = 0.5;
const BELL_DAMPING = 0.42;
const BELL_SECONDS = 11;

/** Glints: seconds between two on the same object, their length, and how near the camera target they show. */
const GLINT_PERIOD = 5.5;
const GLINT_LENGTH = 1.1;
const GLINT_REACH = 13;
const GLINT_OPACITY = 0.55;
/** Emissive boost of a running device's glowing parts. */
const ACTIVE_GLOW_BOOST = 3;
const IDLE_GLOW_LEVEL = 0.15;

type DeviceKind = DeviceSpot['kind'];
const LAMP_LIKE_DEVICES: ReadonlySet<DeviceKind> = new Set<DeviceKind>(['generator', 'radio_transmitter']);
const ELDRITCH_DEVICES: ReadonlySet<DeviceKind> = new Set<DeviceKind>(['rune_stone', 'ritual_altar', 'shrine']);

export interface InteractableState {
  opened?: boolean;
  activated?: boolean;
  removed?: boolean;
}

export interface PlacedInteractable {
  spot: Interactable;
  root: THREE.Group;
  /** Rough height of the model, for picking and glints. */
  height: number;
  state: Required<InteractableState>;
}

interface DrawnInteractable extends PlacedInteractable {
  fixedMeshes: THREE.Mesh[];
  freshMaterials: THREE.Material[];
  lid: THREE.Object3D | null;
  bell: THREE.Object3D | null;
  /** Seconds since the bell was struck, or null while it hangs still. */
  bellStruckFor: number | null;
  glowMaterials: { material: THREE.MeshStandardMaterial; idleIntensity: number }[];
  glowPlace: THREE.Vector3;
}

export class Interactables {
  readonly group = new THREE.Group();
  private readonly drawn = new Map<number, DrawnInteractable>();
  private readonly glintColour = new THREE.Color(PALETTE.selection);

  constructor(
    private readonly island: IslandData,
    private readonly models: ModelLibrary,
    private readonly ground: HeightField,
    private readonly materials: SurfaceMaterials,
    private readonly lamps: LampGlow,
    /** Where each lighthouse's great lamp hangs, by building id. */
    private readonly greatLamps: ReadonlyMap<number, THREE.Vector3>,
    private readonly beam: LighthouseBeam,
  ) {
    for (const spot of island.interactables) this.place(spot);
  }

  get all(): Iterable<PlacedInteractable> {
    return this.drawn.values();
  }

  setState(id: number, change: InteractableState): void {
    const item = this.drawn.get(id);
    if (!item) return;
    // A bell rung in an earlier sitting, or out of sight, hangs still; it does not strike again when a game is restored.
    if (change.activated && !item.state.activated && item.root.visible) item.bellStruckFor = 0;
    Object.assign(item.state, change);
    // Searched containers without a lid simply look darker and emptier.
    const looksSpent = item.state.opened && !item.lid && item.spot.type !== 'device';
    item.fixedMeshes.forEach((mesh, index) => {
      const fresh = item.freshMaterials[index]!;
      mesh.material = looksSpent ? this.materials.spentCopy(fresh) : fresh;
    });
    this.updateDeviceGlow(item);
  }

  /** True when the object can be seen and used: not taken, and not under a closed roof. */
  isExposed(item: PlacedInteractable, insideBuildingId: number | null): boolean {
    const { buildingId } = item.spot;
    if (item.state.removed) return false;
    return buildingId === null || buildingId === insideBuildingId || this.island.buildings[buildingId]!.ruined;
  }

  update(time: number, deltaSeconds: number, focus: THREE.Vector3, insideBuildingId: number | null, sprites: BillboardBatch): void {
    for (const item of this.drawn.values()) {
      item.root.visible = this.isExposed(item, insideBuildingId);
      if (!item.root.visible) continue;
      if (item.lid) {
        const goal = item.state.opened || (item.spot.type === 'device' && item.state.activated) ? OPEN_LID_ANGLE : 0;
        item.lid.rotation.x += (goal - item.lid.rotation.x) * Math.min(1, LID_RATE * deltaSeconds);
      }
      swingBell(item, deltaSeconds);
      if (!item.state.opened && !item.state.activated) this.addGlint(item, time, focus, sprites);
    }
  }

  dispose(): void {
    this.group.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
    for (const item of this.drawn.values()) for (const glow of item.glowMaterials) glow.material.dispose();
  }

  private place(spot: Interactable): void {
    const model = this.createModel(spot);
    const glow = findGlow(model);
    const isMovingPart = (mesh: THREE.Mesh): boolean =>
      hasAncestorNamed(mesh, LID_NAME) || hasAncestorNamed(mesh, BELL_NAME) || (spot.type === 'device' && mesh.name === GLOW_NAME);
    const fixed = bakedGroup(bakeModel(model, this.materials, {}, { include: (mesh) => !isMovingPart(mesh) }));

    const root = new THREE.Group();
    root.add(fixed);
    const lid = this.addHinged(model, LID_NAME, root);
    const bell = this.addHinged(model, BELL_NAME, root);
    const glowMaterials = this.keepGlowParts(model, spot, root);

    root.position.set(spot.tile.x + 0.5, this.ground.surfaceAt(spot.tile.x + 0.5, spot.tile.y + 0.5), spot.tile.y + 0.5);
    root.rotation.y = spot.rotation;
    // Indoors everything stands in shade; a shadow for each cupboard would double what a furnished house costs.
    if (spot.buildingId !== null) root.traverse((part) => { part.castShadow = false; });
    root.updateMatrixWorld(true);
    root.visible = false; // Until the first update decides whether it can be seen.
    this.group.add(root);

    const bounds = new THREE.Box3().setFromObject(root);
    const fixedMeshes = fixed.children as THREE.Mesh[];
    this.drawn.set(spot.id, {
      spot, root, lid, bell, bellStruckFor: null, glowMaterials, fixedMeshes,
      height: bounds.isEmpty() ? 0.6 : bounds.max.y - root.position.y,
      state: { opened: false, activated: false, removed: false },
      freshMaterials: fixedMeshes.map((mesh) => mesh.material as THREE.Material),
      glowPlace: glow.position.applyMatrix4(root.matrixWorld),
    });
  }

  private createModel(spot: Interactable): THREE.Object3D {
    switch (spot.type) {
      case 'container': return this.models.createContainer(spot.kind);
      case 'device': return spot.kind === 'curio' && spot.look ? this.models.createCurio(spot.look) : this.models.createDevice(spot.kind, spot.glyph);
      case 'note': return createNoteModel(spot.buildingId !== null);
    }
  }

  /** Bakes a moving part around its own hinge so it can still swing. */
  private addHinged(model: THREE.Object3D, name: string, root: THREE.Group): THREE.Object3D | null {
    const part = model.getObjectByName(name);
    if (!part) return null;
    const restingPose = new THREE.Group();
    restingPose.applyMatrix4(model.matrixWorld.clone().invert().multiply(part.matrixWorld));
    root.add(restingPose);
    const hinge = bakedGroup(bakeModel(part, this.materials, {}));
    restingPose.add(hinge);
    return hinge;
  }

  /** Copies a device's glowing parts with materials of their own, so each device can switch on separately. */
  private keepGlowParts(model: THREE.Object3D, spot: Interactable, root: THREE.Group): DrawnInteractable['glowMaterials'] {
    if (spot.type !== 'device') return [];
    const kept: DrawnInteractable['glowMaterials'] = [];
    const toModel = model.matrixWorld.clone().invert();
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.name !== GLOW_NAME) return;
      const source = Array.isArray(object.material) ? object.material[0] : object.material;
      const material = (source as THREE.Material).clone();
      if (!(material instanceof THREE.MeshStandardMaterial)) return;
      if (material.emissive.getHex() === 0) material.emissive.copy(material.color);
      const idleIntensity = Math.max(material.emissiveIntensity, 0.4);
      material.emissiveIntensity = idleIntensity * IDLE_GLOW_LEVEL;
      this.materials.adoptGlow(material);
      const copy = new THREE.Mesh(object.geometry.clone(), material);
      copy.applyMatrix4(toModel.clone().multiply(object.matrixWorld));
      root.add(copy);
      kept.push({ material, idleIntensity });
    });
    return kept;
  }

  private updateDeviceGlow(item: DrawnInteractable): void {
    if (item.spot.type !== 'device') return;
    const { activated, removed } = item.state;
    for (const glow of item.glowMaterials) {
      glow.material.emissiveIntensity = glow.idleIntensity * (activated ? ACTIVE_GLOW_BOOST : IDLE_GLOW_LEVEL);
    }
    if (item.spot.kind === 'lighthouse_lamp') {
      this.lightGreatLamp(item, activated);
      return;
    }
    const isLampLike = LAMP_LIKE_DEVICES.has(item.spot.kind);
    const isEldritch = ELDRITCH_DEVICES.has(item.spot.kind);
    const key = `interactable:${item.spot.id}`;
    if (!activated || removed || !(isLampLike || isEldritch)) {
      this.lamps.setExtraSpot(key, null);
      return;
    }
    this.lamps.setExtraSpot(key, {
      position: item.glowPlace,
      colour: new THREE.Color(isEldritch ? PALETTE.eldritch : PALETTE.lamplight),
      buildingId: item.spot.buildingId,
      size: isLampLike ? 'lamp' : 'candle',
      alwaysLit: true,
    });
  }

  /** The lighthouse shines from its lantern room, not from wherever its switch stands. */
  private lightGreatLamp(item: DrawnInteractable, isLit: boolean): void {
    const { buildingId } = item.spot;
    const place = (buildingId === null ? undefined : this.greatLamps.get(buildingId)) ?? item.glowPlace;
    this.beam.shineFrom(isLit ? place : null);
    this.lamps.setExtraSpot(`interactable:${item.spot.id}`, isLit
      ? { position: place, colour: new THREE.Color(PALETTE.lamplight), buildingId: null, size: 'beacon', alwaysLit: true }
      : null);
  }

  /** A slow wink of light, out of step with its neighbours. */
  private addGlint(item: DrawnInteractable, time: number, focus: THREE.Vector3, sprites: BillboardBatch): void {
    const { position } = item.root;
    const distance = Math.hypot(position.x - focus.x, position.z - focus.z);
    if (distance > GLINT_REACH) return;
    const phase = (time + item.spot.id * 1.37) % GLINT_PERIOD;
    if (phase > GLINT_LENGTH) return;
    const swell = Math.sin((phase / GLINT_LENGTH) * Math.PI);
    const fade = 1 - smoothstep(GLINT_REACH * 0.6, GLINT_REACH, distance);
    const place = position.clone().setY(position.y + Math.min(item.height, 1.3) * 0.9);
    sprites.add(place, 0.2 + 0.2 * swell, this.glintColour, GLINT_OPACITY * swell * fade, 'spark');
  }
}

/** A bell that has been rung swings ever less, then hangs still. */
function swingBell(item: DrawnInteractable, deltaSeconds: number): void {
  if (!item.bell || item.bellStruckFor === null) return;
  item.bellStruckFor += deltaSeconds;
  if (item.bellStruckFor > BELL_SECONDS) item.bellStruckFor = null;
  const time = item.bellStruckFor ?? 0;
  item.bell.rotation.x = BELL_ANGLE * Math.exp(-BELL_DAMPING * time) * Math.sin(time * BELL_SWINGS_PER_SECOND * Math.PI * 2);
}

function hasAncestorNamed(object: THREE.Object3D, name: string): boolean {
  for (let current: THREE.Object3D | null = object; current; current = current.parent) {
    if (current.name === name) return true;
  }
  return false;
}
