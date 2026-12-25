/**
 * Stand-in models made of boxes and cones, so the world view can be developed and
 * tested without the real model library.
 */
import * as THREE from 'three';
import type { AnimatedModel, BuildingModel, ModelLibrary } from '../../api';
import { PALETTE } from '../../palette';
import type { Building, CurioLook, PropKind } from '../../../world/types';

const materialCache = new Map<string, THREE.MeshStandardMaterial>();

function paint(colour: number, emissiveIntensity = 0): THREE.MeshStandardMaterial {
  const key = `${colour}|${emissiveIntensity}`;
  let material = materialCache.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color: colour, flatShading: true, roughness: 0.9 });
    if (emissiveIntensity > 0) {
      material.emissive.setHex(colour);
      material.emissiveIntensity = emissiveIntensity;
    }
    materialCache.set(key, material);
  }
  return material;
}

function part(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const box = (w: number, h: number, d: number, colour: number, x = 0, y = h / 2, z = 0): THREE.Mesh =>
  part(new THREE.BoxGeometry(w, h, d), paint(colour), x, y, z);
const cone = (radius: number, height: number, colour: number, y: number, sides = 6): THREE.Mesh =>
  part(new THREE.ConeGeometry(radius, height, sides), paint(colour), 0, y, 0);
const post = (radius: number, height: number, colour: number, sides = 6): THREE.Mesh =>
  part(new THREE.CylinderGeometry(radius * 0.8, radius, height, sides), paint(colour), 0, height / 2, 0);

function group(...children: THREE.Object3D[]): THREE.Group {
  return new THREE.Group().add(...children);
}

function createProp(kind: PropKind, variant: number): THREE.Object3D {
  const look = ((variant % 4) + 4) % 4;
  switch (kind) {
    case 'pine': {
      const height = 2.6 + look * 0.45;
      return group(
        post(0.1, 0.8, PALETTE.woodDark),
        cone(0.85, height * 0.5, PALETTE.pine, height * 0.42, 7),
        cone(0.65, height * 0.45, PALETTE.pine, height * 0.66, 7),
        cone(0.4, height * 0.36, PALETTE.pine, height * 0.88, 7),
      );
    }
    case 'oak':
    case 'birch': {
      const crown = part(new THREE.IcosahedronGeometry(0.95 + look * 0.1, 0), paint(PALETTE.oak), 0, 2.1, 0);
      return group(post(0.12, 1.6, kind === 'birch' ? PALETTE.birchBark : PALETTE.woodDark), crown);
    }
    case 'dead_tree': {
      const branch = post(0.05, 1, PALETTE.deadWood);
      branch.position.set(0.25, 1.5, 0);
      branch.rotation.z = -0.8;
      return group(post(0.11, 2.1, PALETTE.deadWood), branch);
    }
    case 'bush': return part(new THREE.IcosahedronGeometry(0.45, 0), paint(PALETTE.bush), 0, 0.3, 0);
    case 'reeds':
    case 'tall_grass': return group(...[0, 1, 2, 3].map((i) => {
      const blade = cone(0.05, 0.8, PALETTE.reeds, 0.4, 3);
      blade.position.x = Math.sin(i * 2.4) * 0.2;
      blade.position.z = Math.cos(i * 2.4) * 0.2;
      return blade;
    }));
    case 'rock':
    case 'boulder': return part(new THREE.DodecahedronGeometry(kind === 'rock' ? 0.3 : 0.75, 0), paint(PALETTE.stone), 0, 0.2, 0);
    case 'standing_stone':
    case 'ritual_pillar': return box(0.5, 2.3, 0.35, PALETTE.stoneDark);
    case 'gravestone': return box(0.45, 0.65, 0.12, PALETTE.stone);
    case 'cross_grave': return group(box(0.1, 0.9, 0.1, PALETTE.woodWeathered), box(0.5, 0.1, 0.1, PALETTE.woodWeathered, 0, 0.62));
    case 'lamppost': {
      const lantern = part(new THREE.BoxGeometry(0.2, 0.26, 0.2), paint(PALETTE.glassLit, 1.6), 0, 2.2, 0.35);
      return group(post(0.06, 2.4, PALETTE.metalDark), box(0.06, 0.06, 0.42, PALETTE.metalDark, 0, 2.38, 0.2), lantern);
    }
    case 'candles': return group(...[0, 1, 2].map((i) => group(
      box(0.06, 0.16, 0.06, PALETTE.birchBark, i * 0.13 - 0.13),
      part(new THREE.ConeGeometry(0.025, 0.07, 4), paint(PALETTE.glassLit, 2.4), i * 0.13 - 0.13, 0.2, 0),
    )));
    case 'strange_growth': return part(new THREE.OctahedronGeometry(0.3, 0), paint(PALETTE.eldritch, 0.35), 0, 0.2, 0);
    case 'fence': return group(box(1, 0.07, 0.05, PALETTE.woodWeathered, 0, 0.5), box(1, 0.07, 0.05, PALETTE.woodWeathered, 0, 0.28), box(0.09, 0.65, 0.09, PALETTE.woodDark, -0.45));
    case 'antenna_mast': return group(post(0.16, 11, PALETTE.metalRust, 4), box(2, 0.08, 0.08, PALETTE.metalDark, 0, 9));
    case 'bed': return group(box(1, 0.35, 1.8, PALETTE.woodDark), box(0.9, 0.12, 1.3, PALETTE.cloth[0], 0, 0.42, 0.2));
    case 'table': return group(box(1, 0.08, 0.7, PALETTE.woodPale, 0, 0.55), box(0.1, 0.5, 0.1, PALETTE.woodDark));
    case 'chair': return group(box(0.4, 0.36, 0.4, PALETTE.woodPale), box(0.4, 0.4, 0.06, PALETTE.woodPale, 0, 0.5, -0.18));
    case 'wrecked_car': return createCar();
    default: return box(0.6, 0.6, 0.6, PALETTE.woodWeathered);
  }
}

function createBuilding(building: Building): BuildingModel {
  const { w, h } = building.footprint;
  const wallHeight = building.kind === 'lighthouse' ? 7 : building.kind === 'church' ? 2.8 : 1.9;
  const colour = PALETTE.paintFaded[building.styleSeed % PALETTE.paintFaded.length]!;
  const thickness = 0.24;
  const wall = (width: number, depth: number, x: number, z: number): THREE.Mesh =>
    box(width, building.ruined ? wallHeight * 0.5 : wallHeight, depth, building.ruined ? PALETTE.stoneMossy : colour, x, undefined, z);
  const door = { x: building.door.x - building.footprint.x };
  const body = group(
    box(w, 0.06, h, PALETTE.woodWeathered, w / 2, 0.0, h / 2),
    wall(w, thickness, w / 2, 0.2),
    wall(thickness, h, 0.2, h / 2),
    wall(thickness, h, w - 0.2, h / 2),
    wall(door.x, thickness, door.x / 2, h - 0.2),
    wall(w - door.x - 1, thickness, (w + door.x + 1) / 2, h - 0.2),
  );
  const lightPoints: THREE.Vector3[] = [];
  if (!building.ruined) {
    for (const [x, z] of [[1.4, h - 0.06], [w - 0.06, h / 2]] as const) {
      const isSouth = z > h - 0.5;
      const pane = part(new THREE.BoxGeometry(isSouth ? 0.6 : 0.05, 0.6, isSouth ? 0.05 : 0.6), paint(PALETTE.glassLit, 1.2), x, 1.1, z);
      body.add(pane);
      lightPoints.push(pane.position.clone());
    }
  }
  if (building.ruined) return { body, roof: null, lightPoints, doorBarricade: null, windowBoards: null };

  const roof = new THREE.Group();
  const rise = Math.min(w, h) * 0.42;
  const slope = Math.hypot(h / 2 + 0.3, rise);
  for (const side of [-1, 1]) {
    const slab = box(w + 0.6, 0.14, slope, PALETTE.roofSlate, w / 2, wallHeight + rise / 2, h / 2 + (side * (h / 2 + 0.3)) / 2);
    slab.rotation.x = side * Math.atan2(rise, h / 2 + 0.3);
    roof.add(slab);
  }
  const doorBarricade = group(
    box(1.1, 0.16, 0.12, PALETTE.woodPale, door.x + 0.5, 0.35, h - 0.45),
    box(1.1, 0.16, 0.12, PALETTE.woodPale, door.x + 0.5, 0.8, h - 0.45),
    box(0.7, 0.5, 0.45, PALETTE.woodDark, door.x + 0.5, undefined, h - 0.75),
  );
  const windowBoards = group(...lightPoints.flatMap((point) => [-0.16, 0.12].map((offset) => {
    const isSouth = point.z > h - 0.5;
    return box(isSouth ? 0.85 : 0.08, 0.2, isSouth ? 0.08 : 0.85, PALETTE.woodPale, point.x, point.y + offset, point.z);
  })));
  return { body, roof, lightPoints, doorBarricade, windowBoards };
}

function createCar(): THREE.Object3D {
  return group(box(0.95, 0.42, 2.1, PALETTE.paintFaded[5], 0, 0.42), box(0.85, 0.36, 1.05, PALETTE.glassDark, 0, 0.8, -0.1));
}

/** A blocky figure that bobs while walking and topples when it dies. */
function createFigure(bodyColour: number, headColour: number, scale: number, eyeColour?: number): AnimatedModel {
  const figure = group(box(0.4, 0.75, 0.26, bodyColour, 0, 0.55), box(0.24, 0.26, 0.24, headColour, 0, 1.08));
  if (eyeColour !== undefined) figure.add(part(new THREE.BoxGeometry(0.18, 0.04, 0.03), paint(eyeColour, 3), 0, 1.1, 0.13));
  figure.scale.setScalar(scale);
  const root = group(figure);
  return {
    root,
    pose(animation, time) {
      figure.position.y = animation === 'walk' ? Math.abs(Math.sin(time * 8)) * 0.07 : 0;
      figure.rotation.x = animation === 'die' ? -Math.min(1, time * 2) * 1.5 : animation === 'attack' ? Math.sin(Math.min(time * 6, Math.PI)) * 0.5 : 0;
    },
    duration: (animation) => (animation === 'attack' || animation === 'hurt' ? 0.5 : animation === 'die' ? 0.8 : 0),
  };
}

function createChest(): THREE.Object3D {
  const lid = new THREE.Group();
  lid.name = 'lid';
  lid.position.set(0, 0.36, -0.22);
  lid.add(box(0.72, 0.12, 0.46, PALETTE.woodPale, 0, 0.06, 0.22));
  return group(box(0.7, 0.36, 0.44, PALETTE.woodDark), lid);
}

const TALL_CURIOS: ReadonlySet<CurioLook> = new Set<CurioLook>(['mirror', 'bookshelf', 'grandfather_clock', 'altar_niche', 'cairn', 'gravestone']);
const FLAT_CURIOS: ReadonlySet<CurioLook> = new Set<CurioLook>(['loose_boards', 'trapdoor', 'tide_pool']);

function createCurio(look: CurioLook): THREE.Object3D {
  const height = TALL_CURIOS.has(look) ? 1.4 : FLAT_CURIOS.has(look) ? 0.06 : 0.7;
  return box(0.7, height, 0.5, PALETTE.woodWeathered);
}

function createInnerDoor(isSturdy = false): THREE.Object3D {
  const leaf = new THREE.Group();
  leaf.name = 'leaf';
  leaf.position.x = -0.385;
  leaf.userData.closedAngle = 0;
  leaf.userData.openAngle = -1.45;
  leaf.add(box(0.77, 1.4, 0.06, isSturdy ? PALETTE.metalDark : PALETTE.woodDark, 0.385));
  return group(box(0.1, 1.7, 0.24, PALETTE.plaster, -0.45), box(0.1, 1.7, 0.24, PALETTE.plaster, 0.45), box(0.8, 0.28, 0.24, PALETTE.plaster, 0, 1.56), leaf);
}

export function createPlaceholderModels(): ModelLibrary {
  return {
    createProp,
    createBuilding,
    createCar,
    createCurio,
    createInnerDoor,
    createContainer: (kind) => (kind === 'chest' ? createChest() : box(0.6, kind === 'cupboard' ? 1.4 : 0.6, 0.5, PALETTE.woodPale)),
    createDevice(kind) {
      const glow = part(new THREE.BoxGeometry(0.24, 0.24, 0.06), paint(kind === 'generator' ? PALETTE.lamplight : PALETTE.eldritch, 0.8), 0, 0.9, 0.24);
      glow.name = 'glow';
      return group(box(0.6, kind === 'rune_stone' ? 1.8 : 0.9, 0.4, kind === 'generator' ? PALETTE.metalRust : PALETTE.stoneDark), glow);
    },
    createStructure: () => group(
      box(1.6, 0.14, 1.6, PALETTE.woodDark), box(0.7, 0.6, 0.7, PALETTE.woodPale),
      part(new THREE.ConeGeometry(0.2, 0.5, 5), paint(PALETTE.lamplight, 2), 0, 0.9, 0),
    ),
    createPlayer: () => createFigure(PALETTE.cloth[1], PALETTE.skin[0], 1),
    createSurvivor: (seed) => createFigure(PALETTE.cloth[seed % PALETTE.cloth.length]!, PALETTE.skin[seed % PALETTE.skin.length]!, 0.97),
    createMonster: () => createFigure(PALETTE.monsterFlesh, PALETTE.monsterPale, 1.12, PALETTE.eldritch),
    createFerry: () => group(
      box(4.4, 1.5, 14, PALETTE.paintFaded[5], 0, 0.3), box(3.6, 1.8, 3, PALETTE.plaster, 0, 1.9, -4.5),
      box(0.8, 1.1, 0.8, PALETTE.metalRust, 0, 3.2, -4.9),
    ),
  };
}
