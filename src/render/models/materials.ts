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
export type SurfaceKind =
  | 'matte' | 'gloss' | 'windows'
  | 'slime'                         // wet, dark and iridescent: shoggoth-spawn, eyes
  | 'glow' | 'ember' | 'eldritch'   // lamplight, fire, and runes
  | 'outside' | 'outsideEcho'       // the Colour out of Space, in two drifting hues
  | 'globes';                       // the shining congeries within the Hierophant

/**
 * Mesh names the world view can look for: anything called `GLOW_MESH_NAME` emits
 * light of its own, anything called `WINDOW_MESH_NAME` is dark glass that may be lit at night.
 */
export const GLOW_MESH_NAME = 'glow';
export const WINDOW_MESH_NAME = 'windows';

/** Surfaces that shine by themselves and therefore cast no shadow. */
const SELF_LIT_SURFACES: ReadonlySet<SurfaceKind> = new Set<SurfaceKind>([
  'glow', 'ember', 'eldritch', 'outside', 'outsideEcho', 'globes',
]);

/** Surfaces whose facets vary in how much light they let through, rather than in colour. */
export const VEILED_SURFACES: ReadonlySet<SurfaceKind> = new Set<SurfaceKind>(['outside', 'outsideEcho']);

const materials: Record<SurfaceKind, THREE.MeshStandardMaterial> = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0 }),
  gloss: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.15 }),
  windows: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 }),
  slime: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.05 }),
  glow: createEmissiveMaterial(PALETTE.lamplight, 1.6),
  ember: createEmissiveMaterial(PALETTE.ember, 1.5),
  eldritch: createEmissiveMaterial(PALETTE.eldritch, 1.4),
  outside: createLuminousMaterial(0.95, 0xffffff, 0.75),
  outsideEcho: createLuminousMaterial(0.6, 0xffffff, 0.6),
  globes: createLuminousMaterial(0.5, PALETTE.hierophantRobe, 0.7),
};

function createEmissiveMaterial(colour: number, intensity: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: colour,
    emissive: colour,
    emissiveIntensity: intensity,
    roughness: 0.6,
  });
}

/** Light that belongs to no lamp: translucent, vertex-coloured, and bright from within. */
function createLuminousMaterial(opacity: number, emissive: number, emissiveIntensity: number): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    vertexColors: true, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false,
    emissive, emissiveIntensity, roughness: 0.35,
  });
}

/** Seconds the Colour takes to drift through all of its hues. */
const HUE_DRIFT_SECONDS = 11;

/**
 * Moves the Colour out of Space along its unplaceable spectrum. The material is
 * shared, so every Colour on the island changes together, as if they were one thing.
 */
export function driftOutsideHues(timeSeconds: number): void {
  setDriftedHue(materials.outside, timeSeconds / HUE_DRIFT_SECONDS);
  setDriftedHue(materials.outsideEcho, timeSeconds / HUE_DRIFT_SECONDS + 0.35);
}

const hueScratch = new THREE.Color();

function setDriftedHue(material: THREE.MeshStandardMaterial, cycle: number): void {
  const hues = PALETTE.outsideHues;
  const position = (cycle - Math.floor(cycle)) * hues.length;
  const index = Math.floor(position) % hues.length;
  // Mixed by hue, because mixing green with violet directly would pass through grey.
  material.color.set(hues[index]!).lerpHSL(hueScratch.set(hues[(index + 1) % hues.length]!), position - Math.floor(position));
  material.emissive.copy(material.color);
}
driftOutsideHues(0);

/** Wraps geometry in a mesh with the right shared material, name and shadow flags for its surface. */
export function createSurfaceMesh(surface: SurfaceKind, geometry: THREE.BufferGeometry): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, materials[surface]);
  const isSelfLit = SELF_LIT_SURFACES.has(surface);
  mesh.name = isSelfLit ? GLOW_MESH_NAME : surface === 'windows' ? WINDOW_MESH_NAME : surface;
  mesh.userData['surface'] = surface; // lets the view tell lamplight from stranger light
  mesh.castShadow = !isSelfLit;
  mesh.receiveShadow = !isSelfLit;
  return mesh;
}
