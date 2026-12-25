/**
 * Model gallery: a development page that lays the whole library out on a ground
 * plane under the game's intended light, so models can be judged together.
 *
 * URL parameters:
 *   show=props|vegetation|buildings|curios|creatures|monsters|interactables|structures|vehicles
 *   only=pine,oak          keep only items whose label contains one of these
 *   anim=idle|walk|...     pose creatures (default idle); anim=sheet shows several frames side by side
 *   time=1.2               freeze time in seconds (default: run in real time)
 *   roof=off               hide roofs to see interiors
 *   barred=1               bar the doors and board the windows
 *   night=1                night light with lamps
 *   zoom=1.5  turn=0.8     closer camera; camera heading in radians
 *   spread=1.4             more room between exhibits
 *   labels=off
 *   opened=1               lids lifted, levers thrown, inner doors open
 *   aim=1.1  height the camera looks at (for faces, with a high zoom)
 *   carry=flashlight|lantern|weapon|revolver   what people hold
 * `window.galleryReady` turns true after the first frame; `window.galleryReport` lists triangle counts.
 */
import * as THREE from 'three';
import { MONSTER_KINDS, STRUCTURE_KINDS } from '../../../content/ids';
import type { Direction } from '../../../core/grid';
import type { Building, BuildingKind, ContainerKind, DeviceSpot, PropKind } from '../../../world/types';
import { PROP_VARIANT_COUNT, type AnimatedModel, type AnimationName } from '../../api';
import { PALETTE, TERRAIN_COLOURS } from '../../palette';
import { Terrain } from '../../../world/types';
import { CONTAINER_SCULPTS } from '../containers';
import { CURIO_LOOKS } from '../curios';
import { DEVICE_SCULPTS } from '../devices';
import { createModelLibrary } from '../index';
import { PROP_SCULPTS } from '../props';
import { VEGETATION_SCULPTS } from '../props/vegetation';

declare global {
  interface Window {
    galleryReady?: boolean;
    galleryReport?: Record<string, number>;
  }
}

interface Exhibit {
  label: string;
  object: THREE.Object3D;
  /** Room to leave around it, in tiles. */
  size: number;
  animate?: (time: number) => void;
}

const parameters = new URLSearchParams(location.search);
const category = parameters.get('show') ?? 'props';
const animationParameter = parameters.get('anim') ?? 'idle';
const frozenTime = parameters.has('time') ? Number(parameters.get('time')) : null;
const isNight = parameters.has('night');
const zoom = Number(parameters.get('zoom') ?? 1);
const cameraHeading = Number(parameters.get('turn') ?? Math.PI / 4);
const only = parameters.get('only')?.split(',') ?? null;
const spread = Number(parameters.get('spread') ?? 1);
const library = createModelLibrary();
/** Camera elevation above the ground. */
const VIEW_ANGLE = THREE.MathUtils.degToRad(48);

const ANIMATIONS: readonly AnimationName[] = ['idle', 'walk', 'run', 'attack', 'hurt', 'die', 'dormant'];
/** Moments shown by anim=sheet. */
const SHEET: readonly (readonly [AnimationName, number])[] = [
  ['idle', 1.1], ['walk', 0.1], ['walk', 0.3], ['run', 0.08], ['run', 0.17], ['attack', 0.18], ['attack', 0.33], ['hurt', 0.1], ['die', 0.5], ['die', 3], ['dormant', 1],
];

function keysOf<Key extends string>(record: Record<Key, unknown>): Key[] {
  return Object.keys(record) as Key[];
}

// ---------------------------------------------------------------------------
// Collections
// ---------------------------------------------------------------------------

const LARGE_PROPS: Partial<Record<PropKind, number>> = { ship_hull: 6.5, antenna_mast: 4.2, wrecked_car: 3, abandoned_truck: 3.3, rowboat: 2.4, tent: 2.2 };

function collectProps(kinds: readonly PropKind[]): Exhibit[] {
  return kinds.flatMap((kind) =>
    Array.from({ length: PROP_VARIANT_COUNT }, (_, variant) => ({ label: `${kind} ${variant}`, object: library.createProp(kind, variant), size: LARGE_PROPS[kind] ?? 1.9 })));
}

const BUILDING_SIZES: Record<BuildingKind, readonly [number, number]> = {
  house: [6, 5], family_home: [10, 8], shop: [7, 6], tavern: [8, 6], church: [6, 10], lighthouse: [6, 6], barn: [7, 9],
  shed: [4, 4], cabin: [6, 5], boathouse: [5, 7], radio_station: [7, 6], ferry_office: [5, 4], crypt: [4, 5], ruin: [6, 5],
  ship_hull: [7, 23],
};

function describeBuilding(kind: BuildingKind, styleSeed: number, ruined = false, doorFacing: Direction = 'south'): Building {
  const [w, h] = BUILDING_SIZES[kind];
  const doors: Record<Direction, { x: number; y: number }> = {
    south: { x: Math.floor(w / 2), y: h - 1 }, north: { x: Math.floor(w / 2), y: 0 }, east: { x: w - 1, y: Math.floor(h / 2) }, west: { x: 0, y: Math.floor(h / 2) },
  };
  return { id: 0, siteId: 0, kind, footprint: { x: 0, y: 0, w, h }, door: doors[doorFacing], doorFacing, keyItem: null, styleSeed, ruined };
}

function exhibitBuilding(building: Building, label: string): Exhibit {
  const model = library.createBuilding(building);
  const object = new THREE.Group();
  const centred = new THREE.Group();
  centred.position.set(-building.footprint.w / 2, 0, -building.footprint.h / 2);
  centred.add(model.body);
  if (model.roof && parameters.get('roof') !== 'off') centred.add(model.roof);
  if (parameters.get('barred') === '1') {
    if (model.doorBarricade) centred.add(model.doorBarricade);
    if (model.windowBoards) centred.add(model.windowBoards);
  }
  for (const point of isNight ? model.lightPoints : []) {
    const light = new THREE.PointLight(PALETTE.lamplight, 1.2, 4);
    light.position.copy(point);
    centred.add(light);
  }
  object.add(centred);
  return { label, object, size: Math.max(building.footprint.w, building.footprint.h) + 2.4 };
}

function collectBuildings(): Exhibit[] {
  const kinds = keysOf(BUILDING_SIZES);
  const facings: readonly Direction[] = ['south', 'east', 'south', 'west'];
  return [
    ...kinds.map((kind, index) => exhibitBuilding(describeBuilding(kind, index * 31 + 5), kind)),
    ...facings.map((facing, index) => exhibitBuilding(describeBuilding('house', index * 7 + 40, false, facing), `house ${index + 2} (${facing})`)),
    ...collectWrecks(),
    exhibitBuilding(describeBuilding('house', 99, true), 'house ruined'),
    exhibitBuilding(describeBuilding('church', 12, false, 'east'), 'church east'),
  ];
}

/** The wreck as world generation lays her: whole with her side holed, or in two halves that face each other. */
function collectWrecks(): Exhibit[] {
  const wreck = (label: string, w: number, h: number, doorFacing: Direction, styleSeed: number): Exhibit => {
    const doors: Record<Direction, { x: number; y: number }> = {
      south: { x: Math.floor(w / 2), y: h - 1 }, north: { x: Math.floor(w / 2), y: 0 }, east: { x: w - 1, y: Math.floor(h / 2) }, west: { x: 0, y: Math.floor(h / 2) },
    };
    return exhibitBuilding({ ...describeBuilding('ship_hull', styleSeed), footprint: { x: 0, y: 0, w, h }, door: doors[doorFacing], doorFacing }, label);
  };
  return [
    wreck('wreck whole', 23, 7, 'south', 6), wreck('wreck whole east', 8, 21, 'east', 9),
    wreck('wreck stern', 12, 7, 'east', 3), wreck('wreck bow', 9, 7, 'west', 4),
  ];
}

function collectContainersAndDevices(): Exhibit[] {
  const containers = keysOf<ContainerKind>(CONTAINER_SCULPTS).map((kind) => ({ label: kind, object: library.createContainer(kind), size: 1.8 }));
  const devices = keysOf<Exclude<DeviceSpot['kind'], 'curio'>>(DEVICE_SCULPTS).filter((kind) => kind !== 'rune_stone').map((kind) => ({ label: kind, object: library.createDevice(kind), size: 2.2 }));
  const runes = [0, 1, 2, 3, 4].map((glyph) => ({ label: `rune_stone ${glyph}`, object: library.createDevice('rune_stone', glyph), size: 1.8 }));
  return [...containers, ...devices, ...runes];
}

function collectCurios(): Exhibit[] {
  const curios = CURIO_LOOKS.map((look) => ({ label: look, object: library.createCurio(look), size: 1.6 }));
  const doors = [false, true].map((isSturdy) => ({ label: isSturdy ? 'inner door (sturdy)' : 'inner door', object: library.createInnerDoor(isSturdy), size: 1.6 }));
  if (parameters.has('opened')) {
    for (const { object } of [...curios, ...doors]) {
      object.traverse((part) => {
        const openAngle: unknown = part.userData['openAngle'];
        if (typeof openAngle !== 'number') return;
        if (part.name === 'leaf') part.rotation.y = openAngle;
        else part.rotation.x = openAngle;
      });
    }
  }
  return [...curios, ...doors];
}

/** Hands over what the query asks people to carry: carry=flashlight|lantern|weapon|revolver. */
function equip(model: AnimatedModel): AnimatedModel {
  const carried = parameters.get('carry');
  if (carried === null) return model;
  Object.assign(model.root.userData, {
    carriesLight: carried === 'flashlight' || carried === 'lantern', lightKind: carried,
    carriesWeapon: carried === 'weapon' || carried === 'revolver', attackStyle: carried === 'revolver' ? 'firearm' : 'melee',
  });
  return model;
}

function exhibitCreature(label: string, create: () => AnimatedModel, size: number): Exhibit[] {
  if (animationParameter === 'sheet') {
    return SHEET.map(([animation, time]) => {
      const model = equip(create());
      model.pose(animation, time);
      return { label: `${label} ${animation} ${time}`, object: model.root, size };
    });
  }
  const model = equip(create());
  const animation = ANIMATIONS.find((name) => name === animationParameter) ?? 'idle';
  return [{
    label, object: model.root, size,
    animate: (time) => {
      const length = model.duration(animation);
      model.pose(animation, length > 0 && frozenTime === null ? time % (length + 1) : time);
    },
  }];
}

function collectExhibits(): Exhibit[] {
  switch (category) {
    case 'vegetation': return collectProps(keysOf(VEGETATION_SCULPTS));
    case 'buildings': return collectBuildings();
    case 'interactables': return collectContainersAndDevices();
    case 'curios': return collectCurios();
    case 'structures': return STRUCTURE_KINDS.map((kind) => ({ label: kind, object: library.createStructure(kind), size: 3 }));
    case 'vehicles': return [
      { label: 'ferry', object: library.createFerry(), size: 15 },
      { label: 'car', object: library.createCar(), size: 5 },
      ...collectProps(['wrecked_car', 'abandoned_truck']),
    ];
    case 'creatures': return [
      ...exhibitCreature('player', () => library.createPlayer(), 1.3),
      ...Array.from({ length: animationParameter === 'sheet' ? 1 : 14 }, (_, seed) => exhibitCreature(`survivor ${seed}`, () => library.createSurvivor(seed), 1.3)).flat(),
    ];
    case 'monsters': return [
      ...MONSTER_KINDS.flatMap((kind) => {
        const looks = animationParameter === 'sheet' ? 1 : kind === 'fogwalker' || kind === 'thrall' ? 3 : 1;
        return Array.from({ length: looks }, () => exhibitCreature(kind, () => library.createMonster(kind), 2.2)).flat();
      }),
      ...(animationParameter === 'sheet' ? [] : exhibitCreature('player (scale)', () => library.createPlayer(), 1.8)),
    ];
    default: return collectProps(keysOf<PropKind>(PROP_SCULPTS).filter((kind) => !(kind in VEGETATION_SCULPTS)));
  }
}

// ---------------------------------------------------------------------------
// Scene
// ---------------------------------------------------------------------------

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.AgXToneMapping;
renderer.toneMappingExposure = 1.75;
document.body.append(renderer.domElement);

const fogColour = isNight ? PALETTE.fogNight : PALETTE.fogDay;
const scene = new THREE.Scene();
scene.background = new THREE.Color(fogColour);

const exhibits = collectExhibits().filter((exhibit) => only === null || only.some((term) => exhibit.label.includes(term)))
  .map((exhibit) => ({ ...exhibit, size: exhibit.size * spread }));

/** Ground hidden behind an exhibit when seen from the camera's height, measured from its centre. */
function depthHiddenBehind({ object, size }: Exhibit): number {
  const height = Math.max(0, new THREE.Box3().setFromObject(object).max.y);
  return Math.max(size / 2, height / Math.tan(VIEW_ANGLE) + size * 0.15);
}

/** Packs exhibits into rows that read left to right on screen, nearest row last. */
function layOut(): { width: number; depth: number } {
  const totalArea = exhibits.reduce((sum, { size }) => sum + size * size, 0);
  const rowWidth = Math.max(exhibits.length === 1 ? 0 : Math.sqrt(totalArea) * 1.5, ...exhibits.map(({ size }) => size));
  const right = new THREE.Vector3(Math.cos(cameraHeading), 0, -Math.sin(cameraHeading));
  const near = new THREE.Vector3(Math.sin(cameraHeading), 0, Math.cos(cameraHeading));
  let along = 0;
  let down = 0;
  let row: Exhibit[] = [];
  const placements: { exhibit: Exhibit; along: number; down: number }[] = [];
  /** Settles how much depth the current row needs, so that tall exhibits do not hide the row behind. */
  const closeRow = (): void => {
    const behind = Math.max(...row.map(depthHiddenBehind));
    for (const placement of placements) if (row.includes(placement.exhibit)) placement.down += behind;
    down += behind + Math.max(...row.map(({ size }) => size / 2));
    along = 0;
    row = [];
  };
  for (const exhibit of exhibits) {
    if (along + exhibit.size > rowWidth + 0.01) {
      closeRow();
    }
    placements.push({ exhibit, along: along + exhibit.size / 2, down });
    along += exhibit.size;
    row.push(exhibit);
  }
  closeRow();
  const depth = down;
  for (const placement of placements) {
    const { object } = placement.exhibit;
    object.position.copy(right).multiplyScalar(placement.along - rowWidth / 2).addScaledVector(near, placement.down - depth / 2);
    scene.add(object);
  }
  if (exhibits.length === 1) exhibits[0]!.object.position.set(0, 0, 0);
  return { width: rowWidth, depth };
}

const layout = layOut();
const aspect = innerWidth / innerHeight;
const viewWidth = Math.max(layout.width * 1.04, layout.depth * Math.sin(VIEW_ANGLE) * aspect * 1.12) / zoom;
const camera = new THREE.OrthographicCamera(-viewWidth / 2, viewWidth / 2, viewWidth / aspect / 2, -viewWidth / aspect / 2, 0.1, 400);
const CAMERA_DISTANCE = 90;
/** aim=height: what the camera is centred on; handy with a high zoom for faces. */
const target = new THREE.Vector3(0, Number(parameters.get('aim') ?? 0.5), 0);
camera.position.set(Math.sin(cameraHeading) * Math.cos(VIEW_ANGLE), Math.sin(VIEW_ANGLE), Math.cos(cameraHeading) * Math.cos(VIEW_ANGLE)).multiplyScalar(CAMERA_DISTANCE).add(target);
camera.lookAt(target);
scene.fog = new THREE.Fog(fogColour, CAMERA_DISTANCE - layout.depth * 0.3, CAMERA_DISTANCE + layout.depth * 2.2 + 20);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: TERRAIN_COLOURS[category === 'vehicles' ? Terrain.Road : Terrain.Grass], roughness: 1 }));
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.005;
ground.receiveShadow = true;
scene.add(ground);

const sky = new THREE.HemisphereLight(isNight ? PALETTE.moonlight : 0xc8d4d8, 0x4a4a42, isNight ? 0.35 : 1.7);
const sun = new THREE.DirectionalLight(isNight ? PALETTE.moonlight : PALETTE.daylight, isNight ? 0.5 : 2.3);
const shadowSpan = Math.max(layout.width, layout.depth) * 0.62;
sun.position.set(-0.5, 1.15, 0.45).multiplyScalar(60);
sun.castShadow = true;
sun.shadow.mapSize.set(4096, 4096);
Object.assign(sun.shadow.camera, { left: -shadowSpan, right: shadowSpan, top: shadowSpan, bottom: -shadowSpan, near: 1, far: 200 });
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 5;
scene.add(sky, sun);

if (parameters.get('labels') !== 'off') {
  const labels = document.getElementById('labels')!;
  camera.updateMatrixWorld();
  for (const { label, object, size } of exhibits) {
    const point = object.position.clone().add(new THREE.Vector3(Math.sin(cameraHeading), 0, Math.cos(cameraHeading)).multiplyScalar(size * 0.44)).project(camera);
    const span = document.createElement('span');
    span.textContent = label;
    span.style.left = `${((point.x + 1) / 2) * innerWidth}px`;
    span.style.top = `${((1 - point.y) / 2) * innerHeight}px`;
    labels.append(span);
  }
}

function countTriangles(object: THREE.Object3D): number {
  let triangles = 0;
  object.traverse((child) => {
    if (child instanceof THREE.Mesh) triangles += child.geometry.getAttribute('position').count / 3;
  });
  return triangles;
}
window.galleryReport = Object.fromEntries(exhibits.map(({ label, object }) => [label, countTriangles(object)]));

const startTime = performance.now();
function drawFrame(): void {
  const time = frozenTime ?? (performance.now() - startTime) / 1000;
  for (const exhibit of exhibits) exhibit.animate?.(time);
  renderer.render(scene, camera);
  window.galleryReady = true;
  if (frozenTime === null) requestAnimationFrame(drawFrame);
}
drawFrame();
