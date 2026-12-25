/**
 * Roads, pavements and footpaths, laid as their own surface just above the ground
 * so that they are the clearest thing in the landscape. The shape comes from
 * `RoadMap`; everything else (kerbs, slabs, ruts, cracks, verges) is painted per
 * pixel. The faded centre line is made of small quads laid along straight runs.
 */
import * as THREE from 'three';
import { inBounds, tileIndex } from '../../core/grid';
import { Terrain } from '../../world/types';
import type { IslandData } from '../../world/types';
import { ROAD_TINTS, TERRAIN_COLOURS } from '../palette';
import type { Atmosphere } from './atmosphere';
import { FRAGMENT_FOG } from './atmosphere';
import type { HeightField } from './heightField';
import { LATTICE_CELLS_PER_TILE } from './heightField';
import type { RoadMap } from './roadMap';
import { ROAD_DISTANCE_RANGE } from './roadMap';

/** Edge length of one road mesh, in tiles. */
const CHUNK_TILES = 32;
/** Height of the road and of its painted lines above the ground, in world units. */
const ROAD_LIFT = 0.03;
const PAINT_LIFT = 0.045;
/** One painted dash per tile, covering this much of it. */
const DASH_START = 0.22;
const DASH_END = 0.78;
const DASH_HALF_WIDTH = 0.055;
/** The widest carriageway that gets a centre line, in tiles. */
const WIDEST_ROAD = 5;
/** Share of the road's own colour that always shows through the fog, so that it can be followed in any weather. */
const FOG_PIERCING = 0.3;
/** Damp sheen: how much of the sky's colour the surface throws back. */
const SHEEN = { asphalt: 0.2, gravel: 0.12 };

const DECLARATIONS = /* glsl */ `
uniform sampler2D roadField;
uniform vec3 asphaltColour;
uniform vec3 asphaltPatchColour;
uniform vec3 gravelColour;
uniform vec3 wheelRutColour;
uniform vec3 vergeColour;
uniform vec3 kerbColour;
uniform vec3 gutterColour;
uniform vec3 centreLineColour;
uniform vec3 pavementColour;
uniform vec3 trailColour;
varying float vPaint;
float roadSheen = 0.0;

float roadHash(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

/** 1 within \`halfWidth\` of \`centre\`, with softened edges. */
float roadBand(float value, float centre, float halfWidth, float softness) {
  return 1.0 - smoothstep(halfWidth - softness, halfWidth + softness, abs(value - centre));
}

/** Lays \`colour\` over what has been painted so far. */
void roadLayer(inout vec4 painted, vec3 colour, float cover) {
  float alpha = cover + painted.a * (1.0 - cover);
  painted.rgb = mix(painted.rgb * painted.a, colour, cover) / max(alpha, 0.0001);
  painted.a = alpha;
}
`;

const SURFACE = /* glsl */ `
#include <color_fragment>
{
  vec2 place = vAtmospherePlace.xz;
  vec4 field = texture2D(roadField, place / atmosphereMapSize);
  vec3 inside = (field.rgb - 0.5) * ${(2 * ROAD_DISTANCE_RANGE).toFixed(2)};
  float broad = texture2D(atmosphereNoise, place * 0.047 + 0.13).r;
  float medium = texture2D(atmosphereNoise, place * 0.19).g;
  float fine = texture2D(atmosphereNoise, place * 0.71 + 0.4).r;
  float grit = roadHash(floor(place * 15.0));

  float asphalt = smoothstep(0.42, 0.58, field.a + (medium - 0.5) * 0.35);
  float ragged = ((medium - 0.5) * 0.12 + (fine - 0.5) * 0.14) * mix(1.0, 0.3, asphalt);
  float road = inside.r + ragged;
  float paved = inside.g + ragged * 0.4;
  float trail = inside.b + (medium - 0.5) * 0.2 + (fine - 0.5) * 0.22 - 0.1;
  float soft = max(fwidth(inside.r), 0.012);

  vec4 painted = vec4(vergeColour, 0.0);

  // Footpath: bare trodden earth, darker where most feet fall.
  vec3 earth = trailColour * (0.82 + 0.3 * fine + 0.1 * grit) * mix(1.12, 0.84, smoothstep(0.05, 0.4, trail));
  roadLayer(painted, earth, smoothstep(-0.05, 0.07, trail) * 0.96);

  // Verge: pale grit thrown out beyond the edge of the road.
  float verge = smoothstep(-0.3, -0.13, paved + (fine - 0.5) * 0.16);
  roadLayer(painted, vergeColour * (0.8 + 0.3 * grit * fine + 0.12 * medium), verge * 0.92);

  // Pavement: concrete slabs, two to a tile, each its own shade.
  vec2 slab = place * 2.0;
  vec2 joint = min(fract(slab), 1.0 - fract(slab));
  float seam = smoothstep(0.0, 0.05 + soft, min(joint.x, joint.y));
  vec3 concrete = pavementColour * (0.86 + 0.24 * roadHash(floor(slab) + 7.0)) * (0.86 + 0.24 * medium) * mix(0.6, 1.0, seam);
  roadLayer(painted, concrete, smoothstep(-soft, soft, paved));

  // Gravel: loose stones, two packed wheel ruts and a scruffy crown between them.
  vec3 gravel = gravelColour * (0.74 + 0.34 * grit + 0.22 * (fine - 0.5) + 0.2 * (broad - 0.5));
  float rut = roadBand(road + (medium - 0.5) * 0.16, 0.5, 0.17, 0.09);
  gravel = mix(gravel, wheelRutColour * (0.88 + 0.24 * fine), rut * 0.78);

  // Asphalt: worn tone, square repairs, thin wandering cracks.
  vec3 tar = asphaltColour * (0.84 + 0.2 * broad + 0.12 * medium + 0.12 * grit);
  vec2 repairCell = floor(place / vec2(3.1, 2.3));
  vec2 withinRepair = fract(place / vec2(3.1, 2.3));
  float repairSize = 0.2 + 0.24 * roadHash(repairCell + 3.0);
  float repair = step(0.72, roadHash(repairCell)) * step(max(abs(withinRepair.x - 0.5), abs(withinRepair.y - 0.5)), repairSize);
  tar = mix(tar, asphaltPatchColour * (0.92 + 0.16 * grit), repair * 0.8);
  float wander = texture2D(atmosphereNoise, place * 0.115 + 0.67).g + (fine - 0.5) * 0.05;
  float crack = (1.0 - smoothstep(0.003, 0.011, abs(wander - 0.5))) * smoothstep(0.52, 0.62, broad);
  tar = mix(tar, gutterColour * 0.6, crack * 0.75);
  // A dark gutter and a pale kerbstone finish every asphalt edge.
  tar = mix(tar, gutterColour, 0.75 * (1.0 - smoothstep(0.04, 0.17, road)));

  float onRoad = smoothstep(-soft, soft, road);
  roadLayer(painted, mix(gravel, tar, asphalt), onRoad);
  float kerbStone = 0.9 + 0.16 * roadHash(floor(place * 1.25));
  roadLayer(painted, kerbColour * kerbStone, roadBand(road, -0.045, 0.055, soft) * asphalt);

  roadSheen = mix(${SHEEN.gravel.toFixed(2)}, ${SHEEN.asphalt.toFixed(2)}, asphalt) * onRoad + 0.06 * (1.0 - onRoad);
  diffuseColor = painted;

  if (vPaint > 0.5) {
    float wear = smoothstep(0.3, 0.52, fine * 0.65 + grit * 0.35);
    diffuseColor = vec4(centreLineColour, (0.35 + 0.5 * wear) * asphalt * (1.0 - repair));
  }
}
`;

const FOGGED_ROAD = /* glsl */ `
// Under a bright sky the sheen would wash the road out; it is after dark that it has to carry it.
float skyBrightness = max(atmosphereFogColour.r, max(atmosphereFogColour.g, atmosphereFogColour.b));
gl_FragColor.rgb += atmosphereFogColour * roadSheen * mix(1.0, 0.2, smoothstep(0.08, 0.35, skyBrightness));
gl_FragColor.rgb = mix(applyAtmosphere(gl_FragColor.rgb, vAtmospherePlace, ATMOSPHERE_FOG_HERE), gl_FragColor.rgb, ${FOG_PIERCING.toFixed(2)});
`;

export class Roads {
  readonly group = new THREE.Group();
  private readonly material: THREE.MeshStandardMaterial;

  constructor(private readonly island: IslandData, private readonly ground: HeightField, private readonly map: RoadMap, atmosphere: Atmosphere) {
    this.material = createRoadMaterial(map, atmosphere);
    for (let chunkY = 0; chunkY < island.size; chunkY += CHUNK_TILES) {
      for (let chunkX = 0; chunkX < island.size; chunkX += CHUNK_TILES) this.addChunk(chunkX, chunkY);
    }
  }

  dispose(): void {
    for (const child of this.group.children) if (child instanceof THREE.Mesh) child.geometry.dispose();
    this.material.dispose();
  }

  private addChunk(chunkX: number, chunkY: number): void {
    const surface: number[] = [];
    const paint: number[] = [];
    for (let y = chunkY; y < Math.min(chunkY + CHUNK_TILES, this.island.size); y++) {
      for (let x = chunkX; x < Math.min(chunkX + CHUNK_TILES, this.island.size); x++) {
        if (!this.isCovered(x, y)) continue;
        this.addTile(surface, x, y);
        this.addCentreLine(paint, x, y);
      }
    }
    if (surface.length === 0) return;
    const positions = new Float32Array([...surface, ...paint]);
    const count = positions.length / 3;
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) normals[i * 3 + 1] = 1; // lit as one flat surface, however the ground rolls
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute('paint', new THREE.BufferAttribute(new Float32Array(count).fill(1, surface.length / 3), 1));
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /** Tiles on or beside a way, except where a building or pier has its own floor. */
  private isCovered(x: number, y: number): boolean {
    const index = tileIndex(this.island.size, x, y);
    const terrain = this.island.terrain[index] as Terrain;
    return this.map.isNearWay[index] === 1 && terrain !== Terrain.Planks && terrain !== Terrain.Floor;
  }

  /** Follows the same triangles as the ground beneath (see terrainMesh.ts), so that neither pokes through the other. */
  private addTile(positions: number[], x: number, y: number): void {
    for (let row = y * LATTICE_CELLS_PER_TILE; row < (y + 1) * LATTICE_CELLS_PER_TILE; row++) {
      for (let column = x * LATTICE_CELLS_PER_TILE; column < (x + 1) * LATTICE_CELLS_PER_TILE; column++) {
        const corners = (row + column) % 2 === 0
          ? [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]] as const
          : [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]] as const;
        for (const [right, down] of corners) {
          this.addPoint(positions, (column + right) / LATTICE_CELLS_PER_TILE, (row + down) / LATTICE_CELLS_PER_TILE, ROAD_LIFT);
        }
      }
    }
  }

  private addPoint(positions: number[], x: number, y: number, lift: number): void {
    positions.push(x, this.ground.groundAt(x, y) + lift, y);
  }

  /** Paints a dash along the middle of the carriageway where it runs straight through this tile. */
  private addCentreLine(positions: number[], x: number, y: number): void {
    if (!this.isRoad(x, y) || !this.map.isAsphalt(x, y)) return;
    const eastWest = this.crossSection(x, y, 0, 1);
    const isEastWest = eastWest !== null && [-1, 1].every((step) => this.crossSection(x + step, y, 0, 1) === eastWest);
    const northSouth = this.crossSection(x, y, 1, 0);
    const isNorthSouth = northSouth !== null && [-1, 1].every((step) => this.crossSection(x, y + step, 1, 0) === northSouth);
    if (isEastWest === isNorthSouth) return;
    // Only the first tile across the road carries the dash, so that it is painted once.
    if (isEastWest ? this.isRoad(x, y - 1) : this.isRoad(x - 1, y)) return;
    const middle = (isEastWest ? y : x) + (isEastWest ? eastWest! : northSouth!) / 2;
    const along = isEastWest ? x : y;
    const place = (forward: number, sideways: number): [number, number] =>
      (isEastWest ? [along + forward, middle + sideways] : [middle - sideways, along + forward]);
    for (const [from, to] of [[DASH_START, 0.5], [0.5, DASH_END]] as const) {
      const corners = [
        [from, -DASH_HALF_WIDTH], [from, DASH_HALF_WIDTH], [to, -DASH_HALF_WIDTH],
        [to, -DASH_HALF_WIDTH], [from, DASH_HALF_WIDTH], [to, DASH_HALF_WIDTH],
      ] as const;
      for (const [forward, sideways] of corners) this.addPoint(positions, ...place(forward, sideways), PAINT_LIFT);
    }
  }

  /** Width of the road measured across it through a tile, or null when there is no road or it is a junction or square. */
  private crossSection(x: number, y: number, acrossX: number, acrossY: number): number | null {
    if (!this.isRoad(x, y)) return null;
    let width = 1;
    for (const direction of [-1, 1]) {
      for (let step = 1; this.isRoad(x + acrossX * step * direction, y + acrossY * step * direction); step++) {
        if (++width > WIDEST_ROAD) return null;
      }
    }
    return width >= 2 ? width : null;
  }

  private isRoad(x: number, y: number): boolean {
    const { size, terrain } = this.island;
    return inBounds(size, x, y) && terrain[tileIndex(size, x, y)] === Terrain.Road;
  }
}

function createRoadMaterial(map: RoadMap, atmosphere: Atmosphere): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({
    roughness: 0.62, metalness: 0, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const colours: Record<string, number> = {
    asphaltColour: TERRAIN_COLOURS[Terrain.Road],
    asphaltPatchColour: ROAD_TINTS.asphaltPatch,
    gravelColour: ROAD_TINTS.gravel,
    wheelRutColour: ROAD_TINTS.wheelRut,
    vergeColour: ROAD_TINTS.verge,
    kerbColour: ROAD_TINTS.kerb,
    gutterColour: ROAD_TINTS.gutter,
    centreLineColour: ROAD_TINTS.centreLine,
    pavementColour: TERRAIN_COLOURS[Terrain.Pavement],
    trailColour: TERRAIN_COLOURS[Terrain.Path],
  };
  atmosphere.patch(material, {}, (shader) => {
    shader.uniforms.roadField = { value: map.texture };
    for (const [name, hex] of Object.entries(colours)) shader.uniforms[name] = { value: new THREE.Color(hex) };
    shader.vertexShader = shader.vertexShader
      .replace('varying vec3 vAtmospherePlace;', 'varying vec3 vAtmospherePlace;\nattribute float paint;\nvarying float vPaint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = paint;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `${DECLARATIONS}void main() {`)
      .replace('#include <color_fragment>', SURFACE)
      .replace(FRAGMENT_FOG, FOGGED_ROAD);
  });
  return material;
}
