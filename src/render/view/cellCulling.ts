/**
 * Coarse visibility for the thousands of static things on the island.
 *
 * The map is divided into square cells. Each frame the camera decides which cells
 * can be seen; `CellInstances` then packs only the instances standing in those
 * cells into one InstancedMesh per look. That keeps both the triangle count and
 * the number of draw calls low, however large the forest is.
 */
import * as THREE from 'three';
import { SEA_LEVEL } from '../../world/types';
import type { BakedPart } from './bakeModel';

/** Edge length of a visibility cell, in tiles. */
export const CELL_SIZE = 8;
/** Vertical range assumed for scenery when testing a cell, in world units. */
const CELL_BOTTOM = SEA_LEVEL - 1;
const CELL_TOP = 18;
/** Extra margin around each cell so shadows and leaning crowns do not pop in, in tiles. */
const CELL_MARGIN = 2.5;

export function cellOf(x: number, y: number, mapSize: number): number {
  const cellsPerRow = Math.ceil(mapSize / CELL_SIZE);
  const column = Math.min(cellsPerRow - 1, Math.max(0, Math.floor(x / CELL_SIZE)));
  const row = Math.min(cellsPerRow - 1, Math.max(0, Math.floor(y / CELL_SIZE)));
  return row * cellsPerRow + column;
}

/** Tracks which cells the camera can currently see. */
export class VisibleCells {
  /** Cell numbers in view, ascending. */
  current: number[] = [];
  /** Changes whenever `current` does, so users can skip needless work. */
  revision = 0;

  private readonly cellsPerRow: number;
  private readonly frustum = new THREE.Frustum();
  private readonly viewProjection = new THREE.Matrix4();
  private readonly box = new THREE.Box3();

  constructor(mapSize: number) {
    this.cellsPerRow = Math.ceil(mapSize / CELL_SIZE);
  }

  /** Recomputes the visible set. Cells further than `reach` tiles from `focus` are lost in fog and skipped. */
  update(camera: THREE.Camera, focus: THREE.Vector3, reach: number): void {
    this.viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.viewProjection);
    const visible: number[] = [];
    for (let row = 0; row < this.cellsPerRow; row++) {
      for (let column = 0; column < this.cellsPerRow; column++) {
        const west = column * CELL_SIZE;
        const north = row * CELL_SIZE;
        const nearestX = Math.max(west, Math.min(focus.x, west + CELL_SIZE));
        const nearestZ = Math.max(north, Math.min(focus.z, north + CELL_SIZE));
        if (Math.hypot(nearestX - focus.x, nearestZ - focus.z) > reach) continue;
        this.box.min.set(west - CELL_MARGIN, CELL_BOTTOM, north - CELL_MARGIN);
        this.box.max.set(west + CELL_SIZE + CELL_MARGIN, CELL_TOP, north + CELL_SIZE + CELL_MARGIN);
        if (this.frustum.intersectsBox(this.box)) visible.push(row * this.cellsPerRow + column);
      }
    }
    const isUnchanged = visible.length === this.current.length
      && visible.every((cell, index) => cell === this.current[index]);
    if (isUnchanged) return;
    this.current = visible;
    this.revision++;
  }
}

/** One placed copy of a look. */
export interface InstancePlacement {
  matrix: THREE.Matrix4;
  cell: number;
  colour?: THREE.Color;
}

/** All copies of one baked model, drawn with one InstancedMesh per baked part. */
export class CellInstances {
  readonly group = new THREE.Group();
  private readonly meshes: THREE.InstancedMesh[];
  /** Matrices of every copy, sorted by cell. */
  private readonly allMatrices: Float32Array;
  private readonly allColours: Float32Array | null;
  private readonly rangeOfCell = new Map<number, { start: number; count: number }>();

  constructor(parts: readonly BakedPart[], placements: InstancePlacement[], castShadow = true) {
    const sorted = [...placements].sort((a, b) => a.cell - b.cell);
    this.allMatrices = new Float32Array(sorted.length * 16);
    this.allColours = sorted[0]?.colour ? new Float32Array(sorted.length * 3) : null;
    sorted.forEach((placement, index) => {
      placement.matrix.toArray(this.allMatrices, index * 16);
      if (this.allColours) placement.colour?.toArray(this.allColours, index * 3);
      const range = this.rangeOfCell.get(placement.cell);
      if (range) range.count++;
      else this.rangeOfCell.set(placement.cell, { start: index, count: 1 });
    });

    this.meshes = parts.map((part) => {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, sorted.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      if (this.allColours) {
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(sorted.length * 3), 3);
        mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      }
      mesh.castShadow = castShadow && part.castShadow;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false; // culled by cell instead
      mesh.count = 0;
      mesh.visible = false;
      this.group.add(mesh);
      return mesh;
    });
  }

  /** Repacks the instance buffers with the copies standing in the given cells. */
  showCells(cells: readonly number[]): void {
    const ranges = cells.flatMap((cell) => this.rangeOfCell.get(cell) ?? []);
    for (const mesh of this.meshes) {
      let count = 0;
      for (const range of ranges) {
        copyRange(this.allMatrices, mesh.instanceMatrix.array, range, count, 16);
        if (this.allColours && mesh.instanceColor) {
          copyRange(this.allColours, mesh.instanceColor.array, range, count, 3);
        }
        count += range.count;
      }
      mesh.count = count;
      mesh.visible = count > 0;
      uploadFirst(mesh.instanceMatrix, count);
      if (mesh.instanceColor) uploadFirst(mesh.instanceColor, count);
    }
  }

  dispose(): void {
    for (const mesh of this.meshes) {
      mesh.geometry.dispose();
      mesh.dispose();
    }
  }
}

function copyRange(
  source: Float32Array, target: THREE.TypedArray, range: { start: number; count: number }, targetIndex: number, stride: number,
): void {
  target.set(source.subarray(range.start * stride, (range.start + range.count) * stride), targetIndex * stride);
}

/** Sends only the instances in use to the GPU. */
function uploadFirst(attribute: THREE.InstancedBufferAttribute, count: number): void {
  attribute.clearUpdateRanges();
  if (count === 0) return;
  attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}
