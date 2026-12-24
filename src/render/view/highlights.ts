/**
 * Tactical overlays painted on the ground: where the player can go, what can be
 * attacked, the route about to be walked, and the tile under the finger.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import type { TileHighlights } from '../api';
import { HIGHLIGHT_TINTS, PALETTE } from '../palette';
import type { HeightField } from './heightField';

/** Overlays float this far above the ground, in world units, so they never flicker against it. */
const LIFT = 0.06;
/** Squares per tile edge, so that overlays follow uneven ground. */
const DRAPE_DIVISIONS = 2;
const PATH_DOTS_PER_TILE = 3;
/** Opacity of overlays where something stands in front of them. */
const HIDDEN_STRENGTH = 0.4;

/** How each kind of tile is painted, matching the branches in the shader below. */
const TILE_STYLES = { reachable: 0, attackable: 1, destination: 2, hover: 3, pathDot: 4, provoking: 5 } as const;
type TileStyle = keyof typeof TILE_STYLES;

const STYLE_COLOURS: Record<TileStyle, number> = {
  reachable: PALETTE.moveRange,
  attackable: PALETTE.attackRange,
  destination: PALETTE.pathMarker,
  hover: PALETTE.selection,
  pathDot: PALETTE.pathMarker,
  provoking: HIGHLIGHT_TINTS.provoking,
};

const VERTEX = /* glsl */ `
attribute vec2 tilePlace;   // -1..1 across the tile
attribute vec4 openSides;   // 1 where the neighbour (west, east, north, south) is not highlighted
attribute vec3 tint;
attribute float tileStyle;
varying vec2 vPlace;
varying vec4 vOpenSides;
varying vec3 vTint;
varying float vStyle;
void main() {
  vPlace = tilePlace;
  vOpenSides = openSides;
  vTint = tint;
  vStyle = tileStyle;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;

const FRAGMENT = /* glsl */ `
uniform float time;
uniform float strength;
varying vec2 vPlace;
varying vec4 vOpenSides;
varying vec3 vTint;
varying float vStyle;

/** A soft-edged ring of the given radius. */
float ring(float radius, float thickness) {
  return 1.0 - smoothstep(thickness * 0.5, thickness, abs(length(vPlace) - radius));
}

void main() {
  float alpha = 0.0;
  vec2 inward = abs(vPlace);
  if (vStyle < 0.5) {
    // Reachable: a faint wash with a brighter line around the outside of the whole area.
    vec4 nearSide = smoothstep(vec4(0.76), vec4(0.94), vec4(-vPlace.x, vPlace.x, -vPlace.y, vPlace.y)) * vOpenSides;
    float border = max(max(nearSide.x, nearSide.y), max(nearSide.z, nearSide.w));
    float seam = smoothstep(0.9, 0.99, max(inward.x, inward.y));
    alpha = 0.13 + 0.05 * seam + 0.55 * border;
  } else if (vStyle < 1.5) {
    // Attackable: a ring that tightens like a held breath.
    float beat = 0.5 + 0.5 * sin(time * 4.0);
    alpha = 0.85 * ring(0.74 + 0.1 * beat, 0.13) + 0.16 * (1.0 - smoothstep(0.5, 0.9, length(vPlace)));
  } else if (vStyle < 2.5) {
    float beat = fract(time * 0.6);
    alpha = 0.8 * ring(0.52, 0.12) + 0.45 * ring(0.52 + 0.4 * beat, 0.09) * (1.0 - beat);
  } else if (vStyle < 3.5) {
    // Hover: corner brackets only.
    float outline = smoothstep(0.78, 0.86, max(inward.x, inward.y));
    alpha = 0.75 * outline * step(0.42, min(inward.x, inward.y));
  } else if (vStyle > 4.5) {
    // Provoking: amber hazard stripes inside a firm border.
    float stripes = smoothstep(0.35, 0.65, abs(fract((vPlace.x + vPlace.y) * 1.5) - 0.5) * 2.0);
    alpha = 0.12 + 0.34 * stripes + 0.5 * smoothstep(0.8, 0.9, max(inward.x, inward.y));
    alpha *= 1.0 - smoothstep(0.94, 1.0, max(inward.x, inward.y));
  } else {
    alpha = 0.8 * (1.0 - smoothstep(0.45, 0.95, length(vPlace)));
  }
  gl_FragColor = vec4(vTint, alpha * strength);
}`;

/** Collects draped squares into the buffers of one mesh. */
class DrapedSquares {
  private readonly positions: number[] = [];
  private readonly places: number[] = [];
  private readonly sides: number[] = [];
  private readonly tints: number[] = [];
  private readonly styles: number[] = [];
  private readonly indices: number[] = [];

  constructor(private readonly ground: HeightField) {}

  add(centreX: number, centreY: number, halfSize: number, style: TileStyle, openSides: readonly number[] = [0, 0, 0, 0]): void {
    const colour = new THREE.Color(STYLE_COLOURS[style]);
    const first = this.positions.length / 3;
    const pointsPerRow = DRAPE_DIVISIONS + 1;
    for (let row = 0; row < pointsPerRow; row++) {
      for (let column = 0; column < pointsPerRow; column++) {
        const u = (column / DRAPE_DIVISIONS) * 2 - 1;
        const v = (row / DRAPE_DIVISIONS) * 2 - 1;
        // Sample just inside the square: its edge may belong to a step up or down.
        const height = this.ground.surfaceAt(centreX + u * halfSize * 0.98, centreY + v * halfSize * 0.98);
        this.positions.push(centreX + u * halfSize, Math.max(height, 0) + LIFT, centreY + v * halfSize);
        this.places.push(u, v);
        this.sides.push(...openSides);
        this.tints.push(colour.r, colour.g, colour.b);
        this.styles.push(TILE_STYLES[style]);
        if (row === DRAPE_DIVISIONS || column === DRAPE_DIVISIONS) continue;
        const corner = first + row * pointsPerRow + column;
        this.indices.push(corner, corner + pointsPerRow, corner + 1, corner + 1, corner + pointsPerRow, corner + pointsPerRow + 1);
      }
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('tilePlace', new THREE.Float32BufferAttribute(this.places, 2));
    geometry.setAttribute('openSides', new THREE.Float32BufferAttribute(this.sides, 4));
    geometry.setAttribute('tint', new THREE.Float32BufferAttribute(this.tints, 3));
    geometry.setAttribute('tileStyle', new THREE.Float32BufferAttribute(this.styles, 1));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

export class Highlights {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private readonly current: TileHighlights = { reachable: [], attackable: [], provoking: [], path: [], hover: null };

  private readonly time = { value: 0 };
  /** The same tiles seen faintly through trees and walls, so nothing tactical is ever hidden. */
  private readonly hiddenMesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;

  constructor(private readonly ground: HeightField) {
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.createMaterial(1, THREE.LessEqualDepth));
    this.hiddenMesh = new THREE.Mesh(this.mesh.geometry, this.createMaterial(HIDDEN_STRENGTH, THREE.GreaterDepth));
    this.mesh.add(this.hiddenMesh);
    for (const mesh of [this.mesh, this.hiddenMesh]) {
      mesh.frustumCulled = false;
      mesh.renderOrder = 4;
    }
    this.mesh.visible = false;
  }

  /** Changes only the fields given; the rest stay as they were. */
  set(changes: Partial<TileHighlights>): void {
    Object.assign(this.current, changes);
    this.rebuild();
  }

  update(time: number): void {
    this.time.value = time;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.hiddenMesh.material.dispose();
  }

  private createMaterial(strength: number, depthFunc: THREE.DepthModes): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      uniforms: { time: this.time, strength: { value: strength } },
      vertexShader: VERTEX, fragmentShader: FRAGMENT,
      transparent: true, depthWrite: false, depthFunc,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    });
  }

  private rebuild(): void {
    const { reachable, attackable, provoking, path, hover } = this.current;
    const squares = new DrapedSquares(this.ground);
    const isReachable = new Set(reachable.map(tileKey));
    const isOpen = (x: number, y: number): number => (isReachable.has(tileKey({ x, y })) ? 0 : 1);
    for (const { x, y } of reachable) {
      squares.add(x + 0.5, y + 0.5, 0.5, 'reachable', [isOpen(x - 1, y), isOpen(x + 1, y), isOpen(x, y - 1), isOpen(x, y + 1)]);
    }
    for (const { x, y } of provoking) squares.add(x + 0.5, y + 0.5, 0.5, 'provoking');
    this.addPath(squares, path);
    for (const { x, y } of attackable) squares.add(x + 0.5, y + 0.5, 0.6, 'attackable');
    if (hover) squares.add(hover.x + 0.5, hover.y + 0.5, 0.5, 'hover');

    this.mesh.geometry.dispose();
    this.mesh.geometry = squares.build();
    this.hiddenMesh.geometry = this.mesh.geometry;
    this.mesh.visible = reachable.length + attackable.length + provoking.length + path.length > 0 || hover !== null;
  }

  private addPath(squares: DrapedSquares, path: readonly GridPoint[]): void {
    for (let step = 0; step + 1 < path.length; step++) {
      const from = path[step]!;
      const to = path[step + 1]!;
      for (let dot = 0; dot < PATH_DOTS_PER_TILE; dot++) {
        const along = dot / PATH_DOTS_PER_TILE;
        squares.add(from.x + 0.5 + (to.x - from.x) * along, from.y + 0.5 + (to.y - from.y) * along, 0.085, 'pathDot');
      }
    }
    const destination = path[path.length - 1];
    if (destination) squares.add(destination.x + 0.5, destination.y + 0.5, 0.5, 'destination');
  }
}

function tileKey({ x, y }: GridPoint): string {
  return `${x},${y}`;
}
