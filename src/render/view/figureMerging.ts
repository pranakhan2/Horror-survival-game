/**
 * Draws a jointed figure in a couple of calls instead of dozens.
 *
 * The library builds creatures from many small rigid meshes hanging from joints.
 * Here those meshes become the "bones" of one skinned mesh per material: the
 * library keeps posing them exactly as before, but they are no longer drawn
 * themselves. Merged geometry is shared by every figure cloned from one template.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export class FigureMerger {
  private readonly geometries = new Map<string, THREE.BufferGeometry>();

  /** Replaces the drawn meshes under `root` with merged skinned ones. Call once, after materials are final. */
  merge(root: THREE.Object3D): void {
    root.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    root.traverse((object) => {
      if (object instanceof THREE.Mesh && !Array.isArray(object.material)) parts.push(object);
    });
    if (parts.length === 0) return;

    const partsOfMaterial = new Map<THREE.Material, number[]>();
    parts.forEach((part, index) => {
      const material = part.material as THREE.Material;
      const list = partsOfMaterial.get(material);
      if (list) list.push(index);
      else partsOfMaterial.set(material, [index]);
    });

    // Each part's own transform moves its vertices, so any object with a world matrix serves as a bone.
    const skeleton = new THREE.Skeleton(
      parts as THREE.Object3D[] as THREE.Bone[],
      parts.map(() => new THREE.Matrix4()),
    );
    for (const [material, indices] of partsOfMaterial) {
      const mesh = new THREE.SkinnedMesh(this.mergedGeometry(parts, indices), material);
      mesh.bind(skeleton, new THREE.Matrix4());
      mesh.castShadow = indices.some((index) => parts[index]!.castShadow);
      mesh.receiveShadow = indices.some((index) => parts[index]!.receiveShadow);
      mesh.frustumCulled = false; // figures out of view are hidden whole
      root.add(mesh);
    }
    for (const part of parts) part.layers.disableAll();
  }

  dispose(): void {
    for (const geometry of this.geometries.values()) geometry.dispose();
    this.geometries.clear();
  }

  private mergedGeometry(parts: readonly THREE.Mesh[], indices: readonly number[]): THREE.BufferGeometry {
    const key = indices.map((index) => `${index}:${parts[index]!.geometry.id}`).join('|');
    const existing = this.geometries.get(key);
    if (existing) return existing;

    const pieces = indices.map((index) => boundPiece(parts[index]!.geometry, index));
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    this.geometries.set(key, geometry);
    return geometry;
  }
}

/** A copy of a part's geometry whose every vertex follows one bone completely. */
function boundPiece(source: THREE.BufferGeometry, bone: number): THREE.BufferGeometry {
  const piece = source.index ? source.toNonIndexed() : source.clone();
  for (const name of Object.keys(piece.attributes)) {
    if (!['position', 'normal', 'color'].includes(name)) piece.deleteAttribute(name);
  }
  const count = piece.getAttribute('position').count;
  const bones = new Uint16Array(count * 4);
  const weights = new Float32Array(count * 4);
  for (let vertex = 0; vertex < count; vertex++) {
    bones[vertex * 4] = bone;
    weights[vertex * 4] = 1;
  }
  piece.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(bones, 4));
  piece.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weights, 4));
  return piece;
}
