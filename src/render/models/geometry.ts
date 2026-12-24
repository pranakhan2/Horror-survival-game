/**
 * The sculpting toolkit: coloured low-poly primitives that merge as they are made.
 *
 * A `Sculptor` collects flat-shaded, vertex-coloured triangles from simple parts
 * (boxes, lathed cylinders, lumps, struts, extrusions, sheets) or smooth skins
 * stretched over a grid of points (shells, for bodies and clothing), and finally bakes
 * them into one mesh per surface kind. Because everything is written straight into
 * its final position, the meshes a sculptor builds always have identity transforms.
 *
 * Placement convention: boxes, cylinders, cones and lathes stand ON their `at`
 * point (it is the centre of their base) and turn around it. Lumps are centred on it.
 */
import * as THREE from 'three';
import type { Rng } from '../../core/rng';
import { createSurfaceMesh, VEILED_SURFACES, type SurfaceKind } from './materials';

export type Vec3 = readonly [x: number, y: number, z: number];
export type Vec2 = readonly [x: number, y: number];

export interface PartOptions {
  /** Where the part's origin goes. */
  at?: Vec3;
  /** Euler rotation in radians (x, then y, then z axis order as Three.js 'XYZ'). */
  turn?: Vec3;
  /** Which shared material the part uses. Defaults to matte. */
  surface?: SurfaceKind;
  /** Random displacement of each corner, in units: makes things hand-made and weathered. */
  wobble?: number;
  /** Random brightness difference between faces, 0..1. */
  mottle?: number;
  /** Colour that settles on upward-facing faces: moss, dust, dead needles. */
  topColour?: number;
}

export interface StrutOptions extends PartOptions {
  sides?: number;
  /** Leaves out the end caps when they would be buried or too small to see. */
  isOpenEnded?: boolean;
}

export interface ShellOptions extends PartOptions {
  /** Joins the last column of each row back to the first: a tube rather than a strip. */
  isClosed?: boolean;
  /** Closes the first and last rows of a closed shell with flat ends. */
  isCapped?: boolean;
  /** Draws the back of an open shell as well: coat tails, a hood. */
  isDoubleSided?: boolean;
  /** Keeps every facet crisp, as the rest of the island is; otherwise light flows smoothly over the form. */
  isFaceted?: boolean;
  /** Colour at one point of the grid, blended between points; defaults to the plain colour. */
  paint?: (row: number, column: number) => number;
}

/** How a finished model is toned before it becomes meshes. */
export interface FinishOptions {
  /** Brightness at ground level, 0..1. Fakes contact shadow and grime. 1 disables it. */
  groundShade?: number;
  /** Height over which the ground shade fades out. */
  groundShadeHeight?: number;
}

const UNCAPPED_STRUT_RADIUS = 0.022;
const DEFAULT_MOTTLE = 0.09;
const DEFAULT_GROUND_SHADE = 0.68;
const DEFAULT_GROUND_SHADE_HEIGHT = 0.55;
/** Faces whose normal points up at least this much receive `topColour`. */
const TOP_FACE_THRESHOLD = 0.55;

interface TriangleBuffer {
  positions: number[];
  normals: number[];
  colours: number[];
}

/** Blends two sRGB hex colours. */
export function mixColours(from: number, to: number, amount: number): number {
  const channel = (shift: number): number => {
    const a = (from >> shift) & 0xff;
    const b = (to >> shift) & 0xff;
    return Math.round(a + (b - a) * amount) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** Lightens (factor > 1) or darkens (factor < 1) an sRGB hex colour. */
export function shadeColour(colour: number, factor: number): number {
  const channel = (shift: number): number =>
    Math.min(255, Math.max(0, Math.round(((colour >> shift) & 0xff) * factor))) << shift;
  return channel(16) | channel(8) | channel(0);
}

export class Sculptor {
  private readonly buffers = new Map<SurfaceKind, TriangleBuffer>();
  private readonly frames: THREE.Matrix4[] = [new THREE.Matrix4()];

  constructor(readonly rng: Rng) {}

  // -------------------------------------------------------------------------
  // Frames
  // -------------------------------------------------------------------------

  /** Runs `sculpt` with every part it makes moved, turned and scaled together. */
  within(frame: { at?: Vec3; turn?: Vec3; scale?: number | Vec3 }, sculpt: () => void): void {
    const scale = frame.scale ?? 1;
    const scaleVector = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(...(frame.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(frame.turn ?? [0, 0, 0]))),
      scaleVector,
    );
    this.frames.push(this.currentFrame().clone().multiply(matrix));
    sculpt();
    this.frames.pop();
  }

  private currentFrame(): THREE.Matrix4 {
    return this.frames[this.frames.length - 1]!;
  }

  // -------------------------------------------------------------------------
  // Parts
  // -------------------------------------------------------------------------

  /** A box standing on its origin. `taper` scales the top face (x, z), for wedges and tapering posts. */
  box(size: Vec3, colour: number, options: PartOptions & { taper?: Vec2 } = {}): void {
    const [halfWidth, height, halfDepth] = [size[0] / 2, size[1], size[2] / 2];
    const [taperX, taperZ] = options.taper ?? [1, 1];
    const corners: Vec3[] = [
      [-halfWidth, 0, -halfDepth], [halfWidth, 0, -halfDepth], [halfWidth, 0, halfDepth], [-halfWidth, 0, halfDepth],
      [-halfWidth * taperX, height, -halfDepth * taperZ], [halfWidth * taperX, height, -halfDepth * taperZ],
      [halfWidth * taperX, height, halfDepth * taperZ], [-halfWidth * taperX, height, halfDepth * taperZ],
    ];
    this.polyhedron(corners, HEXAHEDRON_FACES, colour, options);
  }

  /** A solid between a bottom quad and a top quad, each given as four corners in matching order. */
  hexahedron(bottom: readonly Vec3[], top: readonly Vec3[], colour: number, options: PartOptions = {}): void {
    this.polyhedron([...bottom, ...top], HEXAHEDRON_FACES, colour, options);
  }

  /** A cylinder or truncated cone standing on its origin. */
  tube(bottomRadius: number, topRadius: number, height: number, sides: number, colour: number, options: PartOptions = {}): void {
    this.lathe([[bottomRadius, 0], [topRadius, height]], sides, colour, options);
  }

  /** A pointed cone standing on its origin. */
  cone(radius: number, height: number, sides: number, colour: number, options: PartOptions = {}): void {
    this.lathe([[radius, 0], [0, height]], sides, colour, options);
  }

  /**
   * Spins a profile of (radius, height) points, listed bottom to top, around the vertical axis.
   * `stretch` squashes the result along x and z, for oval bodies. Ends are capped unless `isOpenEnded`;
   * `isSmooth` rounds the light over the sides, for cloth and flesh.
   */
  lathe(profile: readonly Vec2[], sides: number, colour: number, options: PartOptions & { stretch?: Vec2; isOpenEnded?: boolean; isSmooth?: boolean } = {}): void {
    const [stretchX, stretchZ] = options.stretch ?? [1, 1];
    if (options.isSmooth) {
      const rows = profile.map(([radius, height]) => Array.from({ length: sides }, (_, side): Vec3 => {
        const angle = ((side + 0.5) / sides) * Math.PI * 2;
        return [Math.cos(angle) * radius * stretchX, height, Math.sin(angle) * radius * stretchZ];
      }));
      this.shell(rows, colour, { ...options, isClosed: true, isCapped: !options.isOpenEnded });
      return;
    }
    const vertices: Vec3[] = [];
    const rings: number[][] = profile.map(([radius, height]) => {
      const isPoint = radius < 1e-4;
      const ring: number[] = [];
      for (let side = 0; side < sides; side++) {
        if (isPoint && side > 0) {
          ring.push(ring[0]!);
          continue;
        }
        const angle = ((side + 0.5) / sides) * Math.PI * 2;
        ring.push(vertices.length);
        vertices.push([Math.cos(angle) * radius * stretchX, height, Math.sin(angle) * radius * stretchZ]);
      }
      return ring;
    });
    const faces: number[][] = [];
    for (let level = 0; level + 1 < rings.length; level++) {
      const lower = rings[level]!;
      const upper = rings[level + 1]!;
      for (let side = 0; side < sides; side++) {
        const next = (side + 1) % sides;
        faces.push([lower[side]!, upper[side]!, upper[next]!, lower[next]!]);
      }
    }
    if (!options.isOpenEnded) faces.push(rings[0]!, [...rings[rings.length - 1]!].reverse());
    this.mesh(vertices, faces, colour, options);
  }

  /** An irregular boulder-like ball centred on its origin. Detail 0 has 20 faces, 1 has 80. */
  lump(radii: Vec3, colour: number, options: PartOptions & { detail?: 0 | 1 } = {}): void {
    const template = options.detail === 1 ? FINE_BALL : COARSE_BALL;
    const vertices = template.vertices.map(([x, y, z]): Vec3 => [x * radii[0], y * radii[1], z * radii[2]]);
    const averageRadius = (radii[0] + radii[1] + radii[2]) / 3;
    this.mesh(vertices, template.faces, colour, { wobble: averageRadius * 0.14, ...options });
  }

  /**
   * A straight strut from one point to another, thickening or thinning along the way.
   * Thin ones are left open-ended by default: nobody can see the caps, and wires and twigs are many.
   */
  strut(from: Vec3, to: Vec3, startRadius: number, endRadius: number, colour: number, options: StrutOptions = {}): void {
    const start = new THREE.Vector3(...from);
    const direction = new THREE.Vector3(...to).sub(start);
    const length = direction.length();
    if (length < 1e-5) return;
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    const euler = new THREE.Euler().setFromQuaternion(quaternion);
    this.within({ at: from, turn: [euler.x, euler.y, euler.z] }, () => {
      const isOpenEnded = options.isOpenEnded ?? startRadius < UNCAPPED_STRUT_RADIUS;
      this.lathe([[startRadius, 0], [endRadius, length]], options.sides ?? 4, colour, { ...options, isOpenEnded });
    });
  }

  /** A chain of struts through several points, tapering from the first radius to the last. */
  limb(points: readonly Vec3[], startRadius: number, endRadius: number, colour: number, options: StrutOptions = {}): void {
    const segments = points.length - 1;
    const radiusAt = (index: number): number => startRadius + ((endRadius - startRadius) * index) / segments;
    for (let index = 0; index < segments; index++) {
      this.strut(points[index]!, points[index + 1]!, radiusAt(index), radiusAt(index + 1), colour, options);
    }
  }

  /** A flat outline (x, y; any winding, may be concave) given thickness along z, centred on z = 0. */
  extrude(outline: readonly Vec2[], depth: number, colour: number, options: PartOptions & { taperDepth?: (x: number, y: number) => number } = {}): void {
    const points = outline.map(([x, y]) => new THREE.Vector2(x, y));
    if (THREE.ShapeUtils.isClockWise(points)) points.reverse();
    const count = points.length;
    const halfDepthAt = (point: THREE.Vector2): number => (depth / 2) * (options.taperDepth?.(point.x, point.y) ?? 1);
    const vertices: Vec3[] = [
      ...points.map((p): Vec3 => [p.x, p.y, halfDepthAt(p)]),
      ...points.map((p): Vec3 => [p.x, p.y, -halfDepthAt(p)]),
    ];
    const faces: number[][] = [];
    for (const triangle of THREE.ShapeUtils.triangulateShape(points, [])) {
      const [a, b, c] = triangle as [number, number, number];
      faces.push([a, b, c], [a + count, c + count, b + count]);
    }
    for (let index = 0; index < count; index++) {
      const next = (index + 1) % count;
      faces.push([index, index + count, next + count, next]);
    }
    // Caps are split into triangles, so mottling them would show the triangulation; keep it subtle.
    this.mesh(vertices, faces, colour, { mottle: 0.03, ...options });
  }

  /** A thin polygon visible from both sides: cloth, leaves, ribbons, torn paper. */
  sheet(corners: readonly Vec3[], colour: number, options: PartOptions = {}): void {
    const front = corners.map((_, index) => index);
    this.mesh(corners, [front, [...front].reverse()], colour, options);
  }

  /** A one-sided polygon, visible from the side where its corners run counter-clockwise. */
  facet(corners: readonly Vec3[], colour: number, options: PartOptions = {}): void {
    this.mesh(corners, [corners.map((_, index) => index)], colour, options);
  }

  /**
   * A skin stretched over a grid of points: the primitive for bodies and the cloth on them.
   * Each row must have the same number of points. Front faces point away from the middle
   * of a closed shell, or away from the local vertical axis for an open one.
   */
  shell(rows: readonly (readonly Vec3[])[], colour: number, options: ShellOptions = {}): void {
    const matrix = this.partFrame(options);
    const columns = rows[0]!.length;
    const wobble = options.wobble ?? 0;
    const placed = rows.map((row) => row.map(([x, y, z]) =>
      new THREE.Vector3(x + this.jitter(wobble), y + this.jitter(wobble), z + this.jitter(wobble)).applyMatrix4(matrix)));
    const colours = rows.map((row, rowIndex) => row.map((_, column) => new THREE.Color(options.paint?.(rowIndex, column) ?? colour)));
    const triangles: ShellTriangle[] = [];
    let outwardness = 0;
    for (let row = 0; row + 1 < rows.length; row++) {
      const axis = options.isClosed
        ? averageVector([...placed[row]!, ...placed[row + 1]!])
        : new THREE.Vector3(0, rows[row]![0]![1], 0).applyMatrix4(matrix);
      for (let column = 0; column < (options.isClosed ? columns : columns - 1); column++) {
        const next = (column + 1) % columns;
        const corner = (r: number, c: number): ShellCorner => ({ position: placed[r]![c]!, colour: colours[r]![c]! });
        const [a, b, c, d] = [corner(row, column), corner(row, next), corner(row + 1, next), corner(row + 1, column)];
        for (const corners of [[a, b, c], [a, c, d]] as const) {
          const normal = areaNormal(corners[0].position, corners[1].position, corners[2].position);
          if (normal.lengthSq() < 1e-14) continue;
          outwardness += normal.dot(corners[0].position.clone().sub(axis));
          triangles.push({ corners, normal });
        }
      }
    }
    const buffer = this.bufferFor(options.surface ?? 'matte');
    const outward = outwardness < 0 ? -1 : 1;
    pushShell(buffer, triangles, outward, options.isFaceted ?? false);
    if (options.isDoubleSided) pushShell(buffer, triangles, -outward, options.isFaceted ?? false);
    if (options.isClosed && options.isCapped) {
      const middle = averageVector(placed.flat());
      for (const index of [0, rows.length - 1]) this.capShell(buffer, placed[index]!, colours[index]![0]!, middle);
    }
  }

  private capShell(buffer: TriangleBuffer, ring: readonly THREE.Vector3[], colour: THREE.Color, middle: THREE.Vector3): void {
    const facesOut = polygonNormal(ring).dot(ring[0]!.clone().sub(middle)) > 0;
    const corners = facesOut ? ring : [...ring].reverse();
    for (let index = 1; index + 1 < corners.length; index++) pushTriangle(buffer, corners[0]!, corners[index]!, corners[index + 1]!, colour);
  }

  // -------------------------------------------------------------------------
  // Finishing
  // -------------------------------------------------------------------------

  /** Bakes everything sculpted so far into a group with one identity-transform mesh per surface. */
  build(finish: FinishOptions = {}): THREE.Group {
    const group = new THREE.Group();
    for (const [surface, buffer] of this.buffers) {
      if (surface === 'matte' || surface === 'gloss') darkenTowardsGround(buffer, finish);
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(buffer.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(buffer.normals, 3));
      geometry.setAttribute('color', VEILED_SURFACES.has(surface) ? createVeilColours(buffer.colours) : new THREE.Float32BufferAttribute(buffer.colours, 3));
      geometry.computeBoundingSphere();
      group.add(createSurfaceMesh(surface, geometry));
    }
    this.buffers.clear();
    return group;
  }

  // -------------------------------------------------------------------------
  // Internals
  // -------------------------------------------------------------------------

  /** Adds a convex solid; faces may be listed in any winding because they are turned outwards here. */
  private polyhedron(vertices: readonly Vec3[], faces: readonly (readonly number[])[], colour: number, options: PartOptions): void {
    const centre = averagePoint(vertices);
    const outwardFaces = faces.map((face) => {
      const corners = face.map((index) => new THREE.Vector3(...vertices[index]!));
      const normal = polygonNormal(corners);
      const outward = averagePoint(face.map((index) => vertices[index]!)).sub(centre);
      return normal.dot(outward) < 0 ? [...face].reverse() : face;
    });
    this.mesh(vertices, outwardFaces, colour, options);
  }

  /** Transforms, tints and stores a set of polygons whose windings already face outwards. */
  private mesh(vertices: readonly Vec3[], faces: readonly (readonly number[])[], colour: number, options: PartOptions): void {
    const wobble = options.wobble ?? 0;
    const matrix = this.partFrame(options);
    const placed = vertices.map(([x, y, z]) =>
      new THREE.Vector3(x + this.jitter(wobble), y + this.jitter(wobble), z + this.jitter(wobble)).applyMatrix4(matrix),
    );
    const mottle = options.mottle ?? DEFAULT_MOTTLE;
    const buffer = this.bufferFor(options.surface ?? 'matte');
    for (const face of faces) {
      const corners = face.map((index) => placed[index]!);
      const facesUp = options.topColour !== undefined && polygonNormal(corners).y > TOP_FACE_THRESHOLD;
      const baseColour = facesUp ? options.topColour! : colour;
      const faceColour = new THREE.Color(shadeColour(baseColour, 1 + this.jitter(mottle)));
      for (let index = 1; index + 1 < corners.length; index++) {
        pushTriangle(buffer, corners[0]!, corners[index]!, corners[index + 1]!, faceColour);
      }
    }
  }

  /** Where a part's own space ends up, after its placement and every enclosing frame. */
  private partFrame(options: PartOptions): THREE.Matrix4 {
    const local = new THREE.Matrix4().compose(
      new THREE.Vector3(...(options.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(options.turn ?? [0, 0, 0]))),
      new THREE.Vector3(1, 1, 1),
    );
    return this.currentFrame().clone().multiply(local);
  }

  private jitter(amount: number): number {
    return amount === 0 ? 0 : this.rng.range(-amount, amount);
  }

  private bufferFor(surface: SurfaceKind): TriangleBuffer {
    let buffer = this.buffers.get(surface);
    if (!buffer) {
      buffer = { positions: [], normals: [], colours: [] };
      this.buffers.set(surface, buffer);
    }
    return buffer;
  }
}

/** Corner order: bottom 0-3, top 4-7. */
const HEXAHEDRON_FACES: readonly (readonly number[])[] = [
  [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0],
];

interface BallTemplate {
  vertices: Vec3[];
  faces: number[][];
}

const COARSE_BALL = createBallTemplate(0);
const FINE_BALL = createBallTemplate(1);

/** Turns Three's icosahedron into shared-vertex form so wobbling it never tears the surface. */
function createBallTemplate(detail: number): BallTemplate {
  const positions = new THREE.IcosahedronGeometry(1, detail).getAttribute('position');
  const vertices: Vec3[] = [];
  const indexByKey = new Map<string, number>();
  const faces: number[][] = [];
  for (let corner = 0; corner < positions.count; corner++) {
    const point: Vec3 = [positions.getX(corner), positions.getY(corner), positions.getZ(corner)];
    const key = point.map((value) => Math.round(value * 1000)).join(',');
    let index = indexByKey.get(key);
    if (index === undefined) {
      index = vertices.length;
      vertices.push(point);
      indexByKey.set(key, index);
    }
    if (corner % 3 === 0) faces.push([]);
    faces[faces.length - 1]!.push(index);
  }
  return { vertices, faces };
}

function averagePoint(points: readonly Vec3[]): THREE.Vector3 {
  const sum = new THREE.Vector3();
  for (const [x, y, z] of points) sum.add(new THREE.Vector3(x, y, z));
  return sum.divideScalar(points.length);
}

/** Newell's method: robust for slightly bent polygons and ones with repeated corners. */
function polygonNormal(corners: readonly THREE.Vector3[]): THREE.Vector3 {
  const normal = new THREE.Vector3();
  for (let index = 0; index < corners.length; index++) {
    const current = corners[index]!;
    const next = corners[(index + 1) % corners.length]!;
    normal.x += (current.y - next.y) * (current.z + next.z);
    normal.y += (current.z - next.z) * (current.x + next.x);
    normal.z += (current.x - next.x) * (current.y + next.y);
  }
  return normal.normalize();
}

function pushTriangle(buffer: TriangleBuffer, a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, colour: THREE.Color): void {
  const normal = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
  if (normal.lengthSq() < 1e-14) return; // collapsed corner of a cone or point
  normal.normalize();
  for (const corner of [a, b, c]) {
    buffer.positions.push(corner.x, corner.y, corner.z);
    buffer.normals.push(normal.x, normal.y, normal.z);
    buffer.colours.push(colour.r, colour.g, colour.b);
  }
}

interface ShellCorner {
  position: THREE.Vector3;
  colour: THREE.Color;
}

interface ShellTriangle {
  corners: readonly [ShellCorner, ShellCorner, ShellCorner];
  /** Length is twice the area, so that large faces weigh more in the smoothed normals. */
  normal: THREE.Vector3;
}

function averageVector(points: readonly THREE.Vector3[]): THREE.Vector3 {
  return points.reduce((sum, point) => sum.add(point), new THREE.Vector3()).divideScalar(points.length);
}

function areaNormal(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3): THREE.Vector3 {
  return new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
}

/** Stores a shell's triangles facing one way; `side` is 1 for the listed winding and -1 for the other. */
function pushShell(buffer: TriangleBuffer, triangles: readonly ShellTriangle[], side: number, isFaceted: boolean): void {
  // Points that coincide share a normal, which also hides the seam of a closed shell.
  const keyOf = ({ x, y, z }: THREE.Vector3): string => `${Math.round(x * 1e5)},${Math.round(y * 1e5)},${Math.round(z * 1e5)}`;
  const smoothed = new Map<string, THREE.Vector3>();
  if (!isFaceted) {
    for (const { corners, normal } of triangles) {
      for (const { position } of corners) {
        const key = keyOf(position);
        const sum = smoothed.get(key);
        if (sum) sum.add(normal);
        else smoothed.set(key, normal.clone());
      }
    }
  }
  for (const { corners, normal } of triangles) {
    for (const { position, colour } of side > 0 ? corners : [corners[0], corners[2], corners[1]]) {
      const facing = (smoothed.get(keyOf(position)) ?? normal).clone().normalize().multiplyScalar(side);
      buffer.positions.push(position.x, position.y, position.z);
      buffer.normals.push(facing.x, facing.y, facing.z);
      buffer.colours.push(colour.r, colour.g, colour.b);
    }
  }
}

/** For veils of light, turns each colour's brightness into opacity: dim facets are thin rather than grey. */
function createVeilColours(colours: readonly number[]): THREE.Float32BufferAttribute {
  const withOpacity: number[] = [];
  for (let offset = 0; offset < colours.length; offset += 3) withOpacity.push(1, 1, 1, colours[offset]!);
  return new THREE.Float32BufferAttribute(withOpacity, 4);
}

function darkenTowardsGround(buffer: TriangleBuffer, finish: FinishOptions): void {
  const groundShade = finish.groundShade ?? DEFAULT_GROUND_SHADE;
  const fadeHeight = finish.groundShadeHeight ?? DEFAULT_GROUND_SHADE_HEIGHT;
  if (groundShade >= 1) return;
  for (let offset = 0; offset < buffer.colours.length; offset += 3) {
    const height = buffer.positions[offset + 1]!;
    const fade = Math.min(1, Math.max(0, height / fadeHeight));
    const brightness = groundShade + (1 - groundShade) * fade;
    for (let channel = 0; channel < 3; channel++) buffer.colours[offset + channel]! *= brightness;
  }
}
