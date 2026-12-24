/**
 * One-off objects the story moves around: the ferry at its berth, the player's car
 * on the dock, and whatever has been built on the family home's plots.
 */
import * as THREE from 'three';
import { NEIGHBOUR_STEPS, inBounds, rectCentre, tileIndex } from '../../core/grid';
import type { StructureKind } from '../../content/ids';
import { SEA_LEVEL } from '../../world/types';
import type { IslandData } from '../../world/types';
import type { ModelLibrary } from '../api';
import { bakeModel, bakedGroup } from './bakeModel';
import type { HeightField } from './heightField';
import type { LampGlow } from './lampGlow';
import { findGlow } from './lampGlow';
import type { SurfaceMaterials } from './surfaceMaterials';
import { floatingMotion } from './water';

const LIT_STRUCTURES: ReadonlySet<StructureKind> = new Set<StructureKind>(['campfire', 'watch_lamp']);

export class SetPieces {
  readonly group = new THREE.Group();
  private readonly ferry: THREE.Group;
  private readonly structures = new Map<number, THREE.Group>();

  constructor(
    private readonly island: IslandData,
    private readonly models: ModelLibrary,
    private readonly ground: HeightField,
    private readonly materials: SurfaceMaterials,
    private readonly lamps: LampGlow,
  ) {
    this.ferry = bakedGroup(bakeModel(models.createFerry(), materials, {}));
    this.ferry.rotation.order = 'YXZ';
    this.setFerryPose(island.ferryBerth.x, island.ferryBerth.y, island.ferryBerth.rotation);
    this.group.add(this.ferry);
    this.parkCar();
  }

  update(time: number): void {
    const motion = floatingMotion(time);
    this.ferry.position.y = SEA_LEVEL + motion.lift;
    this.ferry.rotation.x = motion.pitch;
    this.ferry.rotation.z = motion.roll;
  }

  setFerryVisible(visible: boolean): void {
    this.ferry.visible = visible;
  }

  setFerryPose(x: number, y: number, rotation: number): void {
    this.ferry.position.set(x, SEA_LEVEL, y);
    this.ferry.rotation.y = rotation;
  }

  setStructure(plotId: number, kind: StructureKind | null): void {
    const lampKey = `structure:${plotId}`;
    const previous = this.structures.get(plotId);
    if (previous) {
      this.group.remove(previous);
      freeGeometries(previous);
      this.structures.delete(plotId);
      this.lamps.setExtraSpot(lampKey, null);
    }
    const plot = this.island.buildPlots.find((candidate) => candidate.id === plotId);
    if (!kind || !plot) return;

    const centre = { x: plot.tile.x + 1, y: plot.tile.y + 1 };
    const model = this.models.createStructure(kind);
    const structure = bakedGroup(bakeModel(model, this.materials, {}));
    structure.position.set(centre.x, this.ground.surfaceAt(centre.x, centre.y), centre.y);
    this.structures.set(plotId, structure);
    this.group.add(structure);
    if (LIT_STRUCTURES.has(kind)) {
      const glow = findGlow(model);
      this.lamps.setExtraSpot(lampKey, {
        position: glow.position.add(structure.position), colour: glow.colour, buildingId: null, size: 'lamp', alwaysLit: true,
      });
    }
  }

  dispose(): void {
    freeGeometries(this.group);
  }

  /** Parks the car on a free tile beside where the player starts, pointing towards the village. */
  private parkCar(): void {
    const { island } = this;
    const { playerStart } = island;
    const village = island.sites[island.landmarks.village];
    const inland = village?.centre ?? rectCentre({ x: 0, y: 0, w: island.size, h: island.size });
    const heading = new THREE.Vector2(inland.x - playerStart.x, inland.y - playerStart.y).normalize();
    // Prefer standing beside the player rather than blocking the way inland.
    const freeSteps = NEIGHBOUR_STEPS
      .filter(({ x, y }) => {
        const tileX = playerStart.x + x;
        const tileY = playerStart.y + y;
        return inBounds(island.size, tileX, tileY) && island.blocked[tileIndex(island.size, tileX, tileY)] === 0;
      })
      .sort((a, b) => Math.abs(a.x * heading.x + a.y * heading.y) - Math.abs(b.x * heading.x + b.y * heading.y));
    const step = freeSteps[0];
    if (!step) return;
    const x = playerStart.x + step.x + 0.5;
    const y = playerStart.y + step.y + 0.5;
    const car = bakedGroup(bakeModel(this.models.createCar(), this.materials, {}));
    car.position.set(x, this.ground.surfaceAt(x, y), y);
    // Line up with the dock: whichever compass direction is closest to inland.
    car.rotation.y = Math.round(Math.atan2(heading.x, heading.y) / (Math.PI / 2)) * (Math.PI / 2);
    this.group.add(car);
  }
}

function freeGeometries(root: THREE.Object3D): void {
  root.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
}
