/**
 * Flattens a model from the library into as few draw calls as possible.
 *
 * A house may arrive as forty small meshes in ten colours. Nothing about it moves,
 * so its plain painted parts are merged into one geometry with the colours baked
 * into the vertices; only glass, glows and see-through surfaces stay separate.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { SurfaceFeatures } from './atmosphere';
import type { SurfaceMaterials } from './surfaceMaterials';
import { isEmissive, isPlainSurface, materialsOf } from './surfaceMaterials';

/** What the model library calls its panes of glass. */
const WINDOW_MESH_NAME = 'windows';

/** One draw call's worth of a baked model, in the model's own space. */
export interface BakedPart {
  geometry: THREE.BufferGeometry;
  material: THREE.Material;
  castShadow: boolean;
}

export interface BakeOptions {
  /** Return false to leave a mesh out (for example a chest lid that must move on its own). */
  include?: (mesh: THREE.Mesh) => boolean;
  /** Puts lamplight behind the window glass after dark. */
  hasLitWindows?: boolean;
}

/** Bakes every visible mesh below `root` (ignoring the root's own placement). */
export function bakeModel(
  root: THREE.Object3D, materials: SurfaceMaterials, features: SurfaceFeatures, options: BakeOptions = {},
): BakedPart[] {
  root.updateMatrixWorld(true);
  const toRootSpace = root.matrixWorld.clone().invert();
  const groups = new Map<THREE.Material, { geometries: THREE.BufferGeometry[]; castShadow: boolean }>();

  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh) || !object.visible) return;
    if (options.include && !options.include(object)) return;
    const transform = toRootSpace.clone().multiply(object.matrixWorld);
    materialsOf(object).forEach((source, materialIndex) => {
      const geometry = extractFaces(object, materialIndex);
      if (!geometry) return;
      const isLitWindow = options.hasLitWindows === true && object.name === WINDOW_MESH_NAME && isPlainSurface(source);
      const isPlain = !isLitWindow && isPlainSurface(source);
      const material = isPlain
        ? materials.paintedSurface(features, source.side, source.flatShading || !object.geometry.getAttribute('normal'))
        : isLitWindow ? materials.litGlass(source, features) : materials.adoptCopy(source, features);
      const baseColour = isPlain ? source.color : WHITE;
      const usesVertexColours = source.vertexColors;
      bakeColours(geometry, baseColour, usesVertexColours);
      geometry.applyMatrix4(transform);
      if (transform.determinant() < 0) flipWinding(geometry);
      const group = groups.get(material) ?? { geometries: [], castShadow: false };
      group.geometries.push(geometry);
      group.castShadow ||= !source.transparent && !isEmissive(source);
      groups.set(material, group);
    });
  });

  return [...groups].map(([material, group]) => {
    const geometry = mergeGeometries(group.geometries);
    for (const piece of group.geometries) piece.dispose();
    return { geometry, material, castShadow: group.castShadow };
  });
}

/** Wraps baked parts as a group of ordinary meshes. */
export function bakedGroup(parts: readonly BakedPart[]): THREE.Group {
  const group = new THREE.Group();
  for (const part of parts) {
    const mesh = new THREE.Mesh(part.geometry, part.material);
    mesh.castShadow = part.castShadow;
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

const WHITE = new THREE.Color(1, 1, 1);

/** A non-indexed copy holding only position, normal and colour for the faces that use one material slot. */
function extractFaces(mesh: THREE.Mesh, materialIndex: number): THREE.BufferGeometry | null {
  const source = mesh.geometry as THREE.BufferGeometry;
  const flat = source.index ? source.toNonIndexed() : source;
  let start = 0;
  let count = flat.getAttribute('position').count;
  if (Array.isArray(mesh.material) && source.groups.length > 0) {
    const group = source.groups.find((candidate) => candidate.materialIndex === materialIndex);
    if (!group) return null;
    ({ start, count } = group);
  }
  const geometry = new THREE.BufferGeometry();
  for (const name of ['position', 'normal', 'color']) {
    const attribute = flat.getAttribute(name);
    if (!attribute) continue;
    const { itemSize } = attribute; // colours may carry opacity as a fourth component
    const values = new Float32Array(count * itemSize);
    for (let i = 0; i < count; i++) {
      for (let component = 0; component < itemSize; component++) {
        values[i * itemSize + component] = attribute.getComponent(start + i, component);
      }
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(values, itemSize));
  }
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
  if (flat !== source) flat.dispose();
  return geometry;
}

/** Writes the material colour into the vertices, multiplied by any colours already there. */
function bakeColours(geometry: THREE.BufferGeometry, base: THREE.Color, usesVertexColours: boolean): void {
  const count = geometry.getAttribute('position').count;
  const existing = usesVertexColours ? geometry.getAttribute('color') : undefined;
  const itemSize = existing?.itemSize ?? 3;
  const colours = new Float32Array(count * itemSize);
  for (let i = 0; i < count; i++) {
    colours[i * itemSize] = base.r * (existing ? existing.getX(i) : 1);
    colours[i * itemSize + 1] = base.g * (existing ? existing.getY(i) : 1);
    colours[i * itemSize + 2] = base.b * (existing ? existing.getZ(i) : 1);
    if (itemSize === 4) colours[i * itemSize + 3] = existing!.getW(i);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colours, itemSize));
}

/** Mirrored parts come out inside-out; swapping two corners of each triangle puts them right. */
function flipWinding(geometry: THREE.BufferGeometry): void {
  for (const name of ['position', 'normal', 'color']) {
    const attribute = geometry.getAttribute(name) as THREE.BufferAttribute;
    const { array: values, itemSize } = attribute;
    for (let i = 0; i < values.length; i += itemSize * 3) {
      for (let component = 0; component < itemSize; component++) {
        const swapped = values[i + component]!;
        values[i + component] = values[i + itemSize + component]!;
        values[i + itemSize + component] = swapped;
      }
    }
  }
}
