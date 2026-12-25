/**
 * The model library: everything the island is made of, built in code.
 *
 * What the world view can rely on:
 *  - Props, containers, devices, structures and vehicles are a Group with one mesh per
 *    surface material (usually just one). ALL TRANSFORMS ARE BAKED: the group and its
 *    child meshes have identity transforms, so geometry can go straight into an InstancedMesh.
 *  - Geometry is non-indexed with vertex colours; normals are flat except on people and the
 *    bodies of what people become, which are smooth. Materials and
 *    geometries are cached and shared; never dispose of them or edit them for one object.
 *    Clone a material first to make a ghostly copy.
 *  - Meshes named 'glow' shine by themselves (`userData.surface` says how: 'glow' is
 *    lamplight, 'ember' fire, 'eldritch' runes). Meshes named 'windows' are dark glass.
 *  - Buildings are not cached, since no two are alike. See buildings/index.ts for the
 *    names of their parts (wall_north..., door with its open and closed angles, tower).
 *  - Curios are like devices; four have a child named 'lid' and the ship's bell one named 'bell',
 *    described in curios/index.ts. Inner doors have a child named 'leaf', whose `rotation.y` goes
 *    from `userData.closedAngle` to `userData.openAngle`.
 *  - Creatures are jointed hierarchies sharing cached geometry. Move, turn and scale `root` freely.
 *  - The player and survivors read what they hold from `root.userData` on every pose:
 *    carriesLight (default false), lightKind 'flashlight' | 'lantern', carriesWeapon (default
 *    false) and attackStyle 'melee' | 'firearm' (default 'melee'). The items hang from joints named
 *    'held_light' (the player's only) and 'held_weapon'. Set the flags rather than `visible`,
 *    which has no effect once a figure's parts are merged into one skin. See humans/heldItems.ts.
 */
import type * as THREE from 'three';
import { hashString, mixSeeds, Rng } from '../../core/rng';
import type { CurioLook } from '../../world/types';
import { MONSTER_KINDS, type MonsterKind } from '../../content/ids';
import { PROP_VARIANT_COUNT, type ModelLibrary } from '../api';
import { PALETTE } from '../palette';
import { createBuildingModel } from './buildings';
import { buildInnerDoor } from './buildings/innerDoor';
import { buildCurio } from './curios';
import { CONTAINER_SCULPTS } from './containers';
import { DEVICE_SCULPTS } from './devices';
import { Sculptor } from './geometry';
import { createPlayerModel, createSurvivorModel } from './humans';
import { createMonsterModel } from './monsters';
import { PROP_SCULPTS } from './props';
import type { PropSculpt } from './props/propSculpt';
import { STRUCTURE_SCULPTS } from './structures';
import { sculptCar, sculptFerry } from './vehicles';

export { GLOW_MESH_NAME, WINDOW_MESH_NAME } from './materials';

const sculptFerryModel: PropSculpt = (sculptor) => sculptFerry(sculptor);
const sculptPlayerCar: PropSculpt = (sculptor) => {
  sculptCar(sculptor, { paint: PALETTE.carPaint[3], body: 'sedan', decay: 0.08 });
  return { groundShade: 0.6, groundShadeHeight: 0.3 };
};

/** The library can also build the iron-bound inner door, once the contract asks for it. */
interface FullModelLibrary extends ModelLibrary {
  createInnerDoor(isSturdy?: boolean): THREE.Object3D;
}

export function createModelLibrary(): FullModelLibrary {
  const staticModels = new Map<string, THREE.Group>();
  /** How many of each monster exist so far, so successive ones dress differently. */
  const monsterCounts = Object.fromEntries(MONSTER_KINDS.map((kind) => [kind, 0])) as Record<MonsterKind, number>;

  /** Sculpts a static model once per key, then hands out clones that share its geometry. */
  const createStatic = (key: string, sculpt: PropSculpt, variant = 0): THREE.Object3D => {
    let template = staticModels.get(key);
    if (!template) {
      const sculptor = new Sculptor(new Rng(mixSeeds(hashString(key), variant)));
      const finish = sculpt(sculptor, variant) ?? {};
      template = sculptor.build(finish);
      template.name = key;
      staticModels.set(key, template);
    }
    return template.clone(true);
  };

  /** The same for models with moving parts, which build themselves. */
  const createJointed = (key: string, build: () => THREE.Group): THREE.Object3D => {
    const template = staticModels.get(key) ?? build();
    staticModels.set(key, template);
    return template.clone(true);
  };
  const createCurio = (look: CurioLook): THREE.Object3D => createJointed(`curio:${look}`, () => buildCurio(look));

  return {
    createProp(kind, variant) {
      const wrapped = ((Math.trunc(variant) % PROP_VARIANT_COUNT) + PROP_VARIANT_COUNT) % PROP_VARIANT_COUNT;
      return createStatic(`prop:${kind}:${wrapped}`, PROP_SCULPTS[kind], wrapped);
    },
    createBuilding: createBuildingModel,
    createContainer: (kind) => createStatic(`container:${kind}`, CONTAINER_SCULPTS[kind]),
    createCurio,
    createDevice(kind, glyph = 0) {
      // A curio asked for without its look can only be a mystery box.
      if (kind === 'curio') return createCurio('strongbox');
      if (kind === 'rune_stone') return createStatic(`device:${kind}:${glyph}`, DEVICE_SCULPTS.rune_stone(glyph));
      return createStatic(`device:${kind}`, DEVICE_SCULPTS[kind]);
    },
    createInnerDoor: (isSturdy = false) => createJointed(`inner_door:${isSturdy}`, () => buildInnerDoor(isSturdy)),
    createStructure: (kind) => createStatic(`structure:${kind}`, STRUCTURE_SCULPTS[kind]),
    createPlayer: createPlayerModel,
    createSurvivor: createSurvivorModel,
    createMonster: (kind) => createMonsterModel(kind, monsterCounts[kind]++),
    createFerry: () => createStatic('ferry', sculptFerryModel),
    createCar: () => createStatic('car', sculptPlayerCar),
  };
}
