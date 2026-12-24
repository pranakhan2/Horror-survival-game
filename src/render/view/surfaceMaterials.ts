/**
 * The view's own materials, derived from the model library's.
 *
 * Library materials are shared between models and must not be altered per use, so
 * static scenery either collapses into one vertex-coloured material per set of
 * surface features, or (for glass, glows and other special surfaces) gets a clone.
 * Warm glows are registered here so they can dim by day and burn at night.
 */
import * as THREE from 'three';
import { PALETTE } from '../palette';
import type { Atmosphere, SurfaceFeatures } from './atmosphere';

const SCENERY_ROUGHNESS = 0.92;
/** Emissive colours at least this much redder than blue count as lamplight and follow the time of day. */
const WARM_GLOW_RATIO = 1.3;
/** Boost for glowing surfaces so they cross the bloom threshold. */
const GLOW_INTENSITY_BOOST = 1.7;

/** Emissive strength of a lit window at night, before the shared boost. */
const LIT_WINDOW_INTENSITY = 0.75;
/** Colour multiplier for containers that have been emptied. */
const SPENT_DARKENING = 0.5;

interface WarmGlow {
  material: THREE.MeshStandardMaterial;
  fullIntensity: number;
}

function featureKey(features: SurfaceFeatures): string {
  return Object.entries(features).filter(([, enabled]) => enabled).map(([name]) => name).sort().join('+');
}

export function isEmissive(material: THREE.Material): material is THREE.MeshStandardMaterial {
  return material instanceof THREE.MeshStandardMaterial
    && material.emissiveIntensity > 0
    && material.emissive.getHex() !== 0;
}

/** True when a material is a plain painted surface whose colour can be baked into vertices. */
export function isPlainSurface(material: THREE.Material): material is THREE.MeshStandardMaterial {
  return material instanceof THREE.MeshStandardMaterial
    && !material.transparent && !material.map && material.alphaTest === 0 && !isEmissive(material);
}

export class SurfaceMaterials {
  private readonly vertexColoured = new Map<string, THREE.MeshStandardMaterial>();
  private readonly adopted = new Map<string, THREE.Material>();
  private readonly litGlasses = new Set<THREE.Material>();
  private readonly warmGlows: WarmGlow[] = [];

  constructor(private readonly atmosphere: Atmosphere) {}

  /** The shared matte material for baked, vertex-coloured geometry. */
  paintedSurface(features: SurfaceFeatures, side: THREE.Side = THREE.FrontSide, flatShading = true): THREE.MeshStandardMaterial {
    const key = `${featureKey(features)}|${side}|${flatShading}`;
    let material = this.vertexColoured.get(key);
    if (!material) {
      material = new THREE.MeshStandardMaterial({
        vertexColors: true, flatShading, roughness: SCENERY_ROUGHNESS, metalness: 0, side,
      });
      this.atmosphere.patch(material, features);
      this.vertexColoured.set(key, material);
    }
    return material;
  }

  /** Like `paintedSurface`, but lit by the geometry's own normals: for grass, which should shade like the ground it grows from. */
  softSurface(features: SurfaceFeatures): THREE.MeshStandardMaterial {
    const key = `soft|${featureKey(features)}`;
    let material = this.vertexColoured.get(key);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 });
      this.atmosphere.patch(material, features);
      this.vertexColoured.set(key, material);
    }
    return material;
  }

  /** Window glass with lamplight behind it: dark by day, burning after dusk. */
  litGlass(source: THREE.MeshStandardMaterial, features: SurfaceFeatures): THREE.MeshStandardMaterial {
    const key = `lit|${featureKey(features)}|${source.uuid}`;
    const existing = this.adopted.get(key);
    if (existing instanceof THREE.MeshStandardMaterial) return existing;
    const glass = source.clone();
    glass.emissive.setHex(PALETTE.glassLit);
    glass.emissiveIntensity = LIT_WINDOW_INTENSITY;
    this.prepare(glass, features);
    this.adopted.set(key, glass);
    this.litGlasses.add(glass);
    return glass;
  }

  isLitGlass(material: THREE.Material | THREE.Material[]): boolean {
    return !Array.isArray(material) && this.litGlasses.has(material);
  }

  /** A dimmer version of a baked material, for containers already searched. */
  spentCopy(source: THREE.Material): THREE.Material {
    const key = `spent|${source.uuid}`;
    let copy = this.adopted.get(key);
    if (!copy) {
      copy = source.clone();
      if (copy instanceof THREE.MeshStandardMaterial) {
        this.atmosphere.patch(copy);
        copy.color.multiplyScalar(SPENT_DARKENING);
        copy.emissiveIntensity = 0;
      }
      this.adopted.set(key, copy);
    }
    return copy;
  }

  /** A fog-aware copy of a special library material, for static scenery. */
  adoptCopy(source: THREE.Material, features: SurfaceFeatures): THREE.Material {
    const key = `${featureKey(features)}|${source.uuid}`;
    let copy = this.adopted.get(key);
    if (!copy) {
      copy = source.clone();
      this.prepare(copy, features);
      this.adopted.set(key, copy);
    }
    return copy;
  }

  /** Makes every material under an animated model fog-aware in place, so the model may keep animating them. */
  adoptInPlace(root: THREE.Object3D, features: SurfaceFeatures): void {
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      for (const material of materialsOf(object)) this.prepare(material, features);
    });
  }

  /** Makes a material the caller owns fog-aware, leaving its glow entirely to the caller. */
  adoptGlow(material: THREE.MeshStandardMaterial): void {
    this.atmosphere.patch(material);
  }

  /** Dims or brightens every registered lamp-coloured surface; 0..1. */
  setLampStrength(strength: number): void {
    for (const glow of this.warmGlows) glow.material.emissiveIntensity = glow.fullIntensity * strength;
  }

  dispose(): void {
    for (const material of this.vertexColoured.values()) material.dispose();
    for (const material of this.adopted.values()) material.dispose();
  }

  private prepare(material: THREE.Material, features: SurfaceFeatures): void {
    if (material instanceof THREE.MeshBasicMaterial) this.atmosphere.patch(material, { ...features, hasRim: false });
    if (!(material instanceof THREE.MeshStandardMaterial)) return;
    this.atmosphere.patch(material, features);
    const isStaticCopy = !features.hasRim;
    if (!isStaticCopy || !isEmissive(material)) return;
    material.emissiveIntensity *= GLOW_INTENSITY_BOOST;
    if (material.emissive.r > material.emissive.b * WARM_GLOW_RATIO) {
      this.warmGlows.push({ material, fullIntensity: material.emissiveIntensity });
    }
  }
}

export function materialsOf(mesh: THREE.Mesh): THREE.Material[] {
  return Array.isArray(mesh.material) ? mesh.material : [mesh.material];
}
