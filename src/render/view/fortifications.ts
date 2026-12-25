/**
 * Barricades and boarded windows. The library supplies the planks for each
 * building; they are only baked when the player first uses them, then hammered
 * into place (or pulled away) with a short animation.
 */
import * as THREE from 'three';
import type { BuildingModel } from '../api';
import type { SurfaceFeatures } from './atmosphere';
import { bakeModel, bakedGroup } from './bakeModel';
import { smoothstep } from './maths';
import type { SurfaceMaterials } from './surfaceMaterials';

/** Time for planks to go up or come down, in seconds. */
const RAISE_SECONDS = 0.45;
/** Window boards start this much further out from the middle of the building, then close on the walls. */
const BOARD_APPROACH = 0.09;

export interface FortificationState {
  doorBarred: boolean;
  windowsBoarded: boolean;
}

/** One set of planks that can be raised and lowered. */
interface PlankSet {
  source: THREE.Object3D;
  features: SurfaceFeatures;
  /** Baked on first use. */
  drawn: THREE.Group | null;
  isWanted: boolean;
  /** 0 = absent, 1 = fully in place. */
  progress: number;
  place(drawn: THREE.Group, progress: number): void;
}

/** The planks belonging to a single building. */
export class Fortification {
  private readonly doorBarricade: PlankSet | null;
  private readonly windowBoards: PlankSet | null;

  /** `origin` is the building's north-west corner at floor level; `size` its footprint in tiles. */
  constructor(
    model: BuildingModel, origin: THREE.Vector3, size: { w: number; h: number },
    private readonly parent: THREE.Object3D, private readonly materials: SurfaceMaterials,
  ) {
    // The barricade is stacked up from the floor.
    this.doorBarricade = createPlankSet(model.doorBarricade, {}, (drawn, progress) => {
      drawn.position.copy(origin);
      drawn.scale.set(1, Math.max(progress, 0.01), 1);
    });
    // The boards close in on the walls from outside.
    this.windowBoards = createPlankSet(model.windowBoards, { isWall: true }, (drawn, progress) => {
      const spread = 1 + BOARD_APPROACH * (1 - progress);
      drawn.scale.set(spread, 1, spread);
      drawn.position.set(origin.x + (size.w / 2) * (1 - spread), origin.y, origin.z + (size.h / 2) * (1 - spread));
    });
  }

  setState(state: FortificationState): void {
    if (this.doorBarricade) this.doorBarricade.isWanted = state.doorBarred;
    if (this.windowBoards) this.windowBoards.isWanted = state.windowsBoarded;
  }

  get hasBoardedWindows(): boolean {
    return this.windowBoards?.isWanted ?? false;
  }

  update(deltaSeconds: number): void {
    for (const planks of [this.doorBarricade, this.windowBoards]) {
      if (planks) this.animate(planks, deltaSeconds);
    }
  }

  private animate(planks: PlankSet, deltaSeconds: number): void {
    const goal = planks.isWanted ? 1 : 0;
    if (planks.progress === goal) return;
    if (!planks.drawn) {
      planks.drawn = bakedGroup(bakeModel(planks.source, this.materials, planks.features));
      this.parent.add(planks.drawn);
    }
    const step = deltaSeconds / RAISE_SECONDS;
    planks.progress = goal > planks.progress ? Math.min(goal, planks.progress + step) : Math.max(goal, planks.progress - step);
    planks.drawn.visible = planks.progress > 0;
    planks.place(planks.drawn, smoothstep(0, 1, planks.progress));
  }
}

function createPlankSet(source: THREE.Object3D | null, features: SurfaceFeatures, place: PlankSet['place']): PlankSet | null {
  return source ? { source, features, drawn: null, isWanted: false, progress: 0, place } : null;
}
