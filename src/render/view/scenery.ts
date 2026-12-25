/**
 * Everything in `IslandData.props`: trees, fences, gravestones, furniture.
 * Each (kind, variant) becomes one culled instance batch. Furniture is only drawn
 * for the building the player is standing in, since every other roof is closed.
 */
import * as THREE from 'three';
import { inBounds, tileIndex } from '../../core/grid';
import type { IslandData, Prop, PropKind } from '../../world/types';
import type { ModelLibrary } from '../api';
import { PROP_VARIANT_COUNT } from '../api';
import type { SurfaceFeatures } from './atmosphere';
import { bakeModel, bakedGroup } from './bakeModel';
import type { InstancePlacement, VisibleCells } from './cellCulling';
import { CellInstances, cellOf } from './cellCulling';
import type { HeightField } from './heightField';
import type { LampSpot } from './lampGlow';
import { findGlow } from './lampGlow';
import type { SurfaceMaterials } from './surfaceMaterials';

const SWAYING_KINDS: ReadonlySet<PropKind> = new Set<PropKind>(['pine', 'oak', 'dead_tree', 'birch', 'bush', 'reeds', 'tall_grass']);
/** Tall enough to hide the player, so they thin out when they do. */
const TALL_KINDS: ReadonlySet<PropKind> = new Set<PropKind>([
  'pine', 'oak', 'dead_tree', 'birch', 'boulder', 'standing_stone', 'antenna_mast', 'ship_hull', 'ritual_pillar', 'abandoned_truck',
]);
/** Too small for their shadows to be worth drawing. */
const SHADOWLESS_KINDS: ReadonlySet<PropKind> = new Set<PropKind>(['tall_grass', 'reeds', 'mushrooms', 'rug', 'bones', 'candles', 'rock', 'stump']);

export class Scenery {
  readonly group = new THREE.Group();
  /** Props that glow after dark, for the lamp system. */
  readonly lampSpots: LampSpot[] = [];

  private readonly batches: CellInstances[] = [];
  private readonly furnitureOfBuilding = new Map<number, THREE.Group>();
  private shownRevision = -1;
  private shownBuildingId: number | null = null;

  constructor(
    private readonly island: IslandData,
    models: ModelLibrary,
    private readonly ground: HeightField,
    private readonly materials: SurfaceMaterials,
  ) {
    const looks = new Map<string, { kind: PropKind; variant: number; props: Prop[] }>();
    for (const prop of island.props) {
      const variant = ((prop.variant % PROP_VARIANT_COUNT) + PROP_VARIANT_COUNT) % PROP_VARIANT_COUNT;
      const key = `${prop.kind}:${variant}`;
      const look = looks.get(key);
      if (look) look.props.push(prop);
      else looks.set(key, { kind: prop.kind, variant, props: [prop] });
    }
    for (const look of looks.values()) this.addLook(look.kind, look.props, models.createProp(look.kind, look.variant));
  }

  update(cells: VisibleCells, insideBuildingId: number | null): void {
    if (cells.revision !== this.shownRevision) {
      this.shownRevision = cells.revision;
      for (const batch of this.batches) batch.showCells(cells.current);
    }
    if (insideBuildingId !== this.shownBuildingId) {
      this.shownBuildingId = insideBuildingId;
      for (const [buildingId, furniture] of this.furnitureOfBuilding) {
        furniture.visible = buildingId === insideBuildingId || this.island.buildings[buildingId]!.ruined;
      }
    }
  }

  dispose(): void {
    for (const batch of this.batches) batch.dispose();
    for (const furniture of this.furnitureOfBuilding.values()) {
      furniture.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
    }
  }

  private addLook(kind: PropKind, props: readonly Prop[], model: THREE.Object3D): void {
    const features: SurfaceFeatures = { sways: SWAYING_KINDS.has(kind), thins: TALL_KINDS.has(kind), hasFineMesh: SWAYING_KINDS.has(kind) };
    const parts = bakeModel(model, this.materials, features);
    const glow = findGlow(model);
    const outdoorPlacements: InstancePlacement[] = [];

    for (const prop of props) {
      const matrix = this.placementMatrix(prop);
      const buildingId = this.buildingAt(prop);
      if (buildingId >= 0) {
        const piece = bakedGroup(parts);
        piece.applyMatrix4(matrix);
        this.furnitureGroup(buildingId).add(piece);
      } else {
        outdoorPlacements.push({ matrix, cell: cellOf(prop.x, prop.y, this.island.size) });
      }
      if (prop.emitsLight) {
        this.lampSpots.push({
          position: glow.position.clone().applyMatrix4(matrix),
          colour: glow.colour,
          buildingId: buildingId >= 0 ? buildingId : null,
          size: glow.position.y > 1 ? 'lamp' : 'candle',
        });
      }
    }
    if (outdoorPlacements.length === 0) return;
    const batch = new CellInstances(parts, outdoorPlacements, !SHADOWLESS_KINDS.has(kind));
    this.batches.push(batch);
    this.group.add(batch.group);
  }

  private furnitureGroup(buildingId: number): THREE.Group {
    let furniture = this.furnitureOfBuilding.get(buildingId);
    if (!furniture) {
      furniture = new THREE.Group();
      furniture.visible = this.island.buildings[buildingId]!.ruined;
      this.furnitureOfBuilding.set(buildingId, furniture);
      this.group.add(furniture);
    }
    return furniture;
  }

  private buildingAt(prop: Prop): number {
    const x = Math.floor(prop.x);
    const y = Math.floor(prop.y);
    return inBounds(this.island.size, x, y) ? this.island.buildingAt[tileIndex(this.island.size, x, y)]! : -1;
  }

  private placementMatrix(prop: Prop): THREE.Matrix4 {
    return new THREE.Matrix4().compose(
      new THREE.Vector3(prop.x, this.ground.surfaceAt(prop.x, prop.y), prop.y),
      new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, prop.rotation),
      new THREE.Vector3().setScalar(prop.scale),
    );
  }
}
