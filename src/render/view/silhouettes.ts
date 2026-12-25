/**
 * Dark shapes in the fog: a creature from the library drawn as a flat silhouette that
 * can fade in and out as a whole. The fog only half covers it, so it still reads as
 * something standing (or running) in front of the grey. One with a colour of its own is
 * pale instead of dark: a shape that is too clear, rather than one hardly there.
 */
import * as THREE from 'three';
import type { AnimatedModel, AnimationName } from '../api';
import type { Atmosphere } from './atmosphere';
import { FRAGMENT_FOG } from './atmosphere';
import { FigureMerger } from './figureMerging';

/** Nearly black, with a breath of the sea in it. */
const SILHOUETTE_COLOUR = 0x020405;
/** Drawn over lamp halos and drifting fog, so the shape stays black against the light it passes through. */
const DEPTH_ORDER = 11;
const COLOUR_ORDER = 12;

/** A pale shape keeps this share of its own colour in the dark, so that it is pale by night as well. */
const PALE_GLOW = 0.16;

export class Silhouette {
  readonly root: THREE.Object3D;
  private readonly opacity = { value: 0 };
  /** Share of the shape's darkness that shows through any amount of fog, 0..1. */
  private readonly fogPiercing = { value: 0.5 };
  private readonly depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false });
  private readonly shade: THREE.MeshLambertMaterial;
  private readonly merger = new FigureMerger();

  constructor(private readonly model: AnimatedModel, atmosphere: Atmosphere, private readonly paleColour: THREE.Color | null = null) {
    this.root = model.root;
    this.shade = this.createShade(atmosphere);
    this.root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.material = this.shade;
      object.castShadow = false;
      object.receiveShadow = false;
    });
    this.merger.merge(this.root);
    for (const mesh of [...this.root.children]) if (mesh instanceof THREE.SkinnedMesh) this.addDepthTwin(mesh);
    this.root.visible = false;
  }

  pose(animation: AnimationName, time: number): void {
    this.model.pose(animation, time);
  }

  /** 0 hides the shape altogether. */
  show(opacity: number, fogPiercing: number): void {
    this.opacity.value = opacity;
    this.fogPiercing.value = fogPiercing;
    this.root.visible = opacity > 0.004;
  }

  dispose(): void {
    this.merger.dispose();
    this.depthOnly.dispose();
    this.shade.dispose();
  }

  private createShade(atmosphere: Atmosphere): THREE.MeshLambertMaterial {
    const shade = new THREE.MeshLambertMaterial({
      color: this.paleColour ?? SILHOUETTE_COLOUR, emissive: this.paleColour ?? SILHOUETTE_COLOUR, emissiveIntensity: this.paleColour ? PALE_GLOW : 0,
      flatShading: true, transparent: true, depthWrite: false, depthFunc: THREE.EqualDepth,
    });
    return atmosphere.patch(shade, { hasRim: true }, (shader) => {
      shader.uniforms.silhouetteOpacity = this.opacity;
      shader.uniforms.silhouettePiercing = this.fogPiercing;
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float silhouetteOpacity;\nuniform float silhouettePiercing;\nvoid main() {')
        .replace(FRAGMENT_FOG, `vec3 bareShape = gl_FragColor.rgb;\n${FRAGMENT_FOG}\ngl_FragColor.rgb = mix(gl_FragColor.rgb, bareShape, silhouettePiercing);\ngl_FragColor.a = silhouetteOpacity;`);
    });
  }

  /** Lays down the shape's depth first, so that its limbs do not show through one another as it fades. */
  private addDepthTwin(mesh: THREE.SkinnedMesh): void {
    const twin = new THREE.SkinnedMesh(mesh.geometry, this.depthOnly);
    twin.bind(mesh.skeleton, mesh.bindMatrix);
    twin.frustumCulled = false;
    twin.castShadow = false;
    mesh.castShadow = false;
    // Marked transparent only to be drawn in the same run as the shape itself.
    this.depthOnly.transparent = true;
    twin.renderOrder = DEPTH_ORDER;
    mesh.renderOrder = COLOUR_ORDER;
    this.root.add(twin);
  }
}
