/**
 * The handful of materials every model shares.
 *
 * Colour lives in vertex colours, so one matte material covers nearly everything
 * and most models draw in a single call. Extra surfaces exist only where light
 * must behave differently: worn metal and car paint, window glass, and things
 * that glow by themselves.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';

/** How a surface responds to light. Each value maps to one shared material and one mesh per model. */
export type SurfaceKind = 'matte' | 'gloss' | 'windows' | 'glow' | 'ember' | 'eldritch';

/**
 * Mesh names the world view can look for: anything called `GLOW_MESH_NAME` emits
 * light of its own, anything called `WINDOW_MESH_NAME` is dark glass that may be lit at night.
 */
export const GLOW_MESH_NAME = 'glow';
export const WINDOW_MESH_NAME = 'windows';

/** Surfaces that shine by themselves and therefore cast no shadow. */
const SELF_LIT_SURFACES: ReadonlySet<SurfaceKind> = new Set<SurfaceKind>(['glow', 'ember', 'eldritch']);

const materials: Record<SurfaceKind, THREE.MeshStandardMaterial> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }),
  windows: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 }),
  glow: createEmissiveMaterial(PALETTE.lamplight, 1.6),
  ember: createEmissiveMaterial(PALETTE.ember, 1.5),
  eldritch: createEmissiveMaterial(PALETTE.eldritch, 1.4),
};

function createEmissiveMaterial(colour: number, intensity: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colour,
    emissive: colour,
    emissiveIntensity: intensity,
    roughness: 0.6,
  });
}

/** Wraps geometry in a mesh with the right shared material, name and shadow flags for its surface. */
export function createSurfaceMesh(surface: SurfaceKind, geometry: THREE.BufferGeometry): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, materials[surface]);
  mesh.material.name = surface;
  const isSelfLit = SELF_LIT_SURFACES.has(surface);
  mesh.name = isSelfLit ? GLOW_MESH_NAME : surface === 'windows' ? WINDOW_MESH_NAME : surface;
  mesh.castShadow = !isSelfLit;
  mesh.receiveShadow = !isSelfLit;
  return mesh;
}
