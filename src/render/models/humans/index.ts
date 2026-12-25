/**
 * The people of the island: the nephew who came for a funeral, and whoever is left.
 *
 * One skeleton serves everybody. Bodies are smooth-shaded skins (see form.ts) with
 * crisp facets kept for lapels, collars and hats, so that a figure reads as a person
 * at a glance while still belonging among the flat-shaded houses.
 *
 * Figures face +Z; their left is +X. Joints: body > hips > torso > head, with
 * {left,right}{UpperArm > Forearm > Hand} from the torso and {left,right}{Thigh > Shin > Foot}
 * and {left,right}Skirt from the hips. See heldItems.ts for what the right hand can hold.
 */
import * as THREE from 'three';
import { mixSeeds, Rng } from '../../../core/rng';
import type { AnimatedModel } from '../../api';
import { BODY_JOINT, createAnimatedModel, RigTemplate } from '../rig';
import {
  ANKLE_HEIGHT, FOREARM_LENGTH, HIP_HEIGHT, NECK_TOP, SHIN_LENGTH, SHOULDER_HEIGHT, shoulderReach, SIDES, THIGH_DROP, THIGH_LENGTH, UPPER_ARM_LENGTH, WAIST_RISE,
} from './anatomy';
import { hangsBelowWaist, sculptHips, sculptSkirtHalf, sculptTorso, sleeveStyle } from './clothing';
import { sculptHead } from './head';
import { addHeldItems, DEFAULT_HELD_ITEMS, readHeldItems } from './heldItems';
import { sculptForearm, sculptHand, sculptShin, sculptShoe, sculptThigh, sculptUpperArm } from './limbs';
import { inventSurvivorLook, PLAYER_LOOK, type HumanLook } from './looks';
import { poseHuman } from './motion';

export { poseBipedRun, poseBipedWalk, poseCollapse, poseCrouch } from './motion';

function sculptHuman(look: HumanLook, seed: number, hasLights: boolean): RigTemplate {
  const rig = new RigTemplate(new Rng(seed));
  const sleeve = sleeveStyle(look);
  const reach = shoulderReach(look);
  rig.joint('hips', BODY_JOINT, [0, HIP_HEIGHT, 0], (sculptor) => sculptHips(sculptor, look));
  rig.joint('torso', 'hips', [0, WAIST_RISE, 0], (sculptor) => sculptTorso(sculptor, look));
  rig.joint('head', 'torso', [0, NECK_TOP, 0.012], (sculptor) => sculptHead(sculptor, look));
  for (const [side, sign] of SIDES) {
    rig.joint(`${side}UpperArm`, 'torso', [sign * reach, SHOULDER_HEIGHT, -0.004], (sculptor) => sculptUpperArm(sculptor, look, sleeve, sign), [0, 0, sign * 0.13]);
    rig.joint(`${side}Forearm`, `${side}UpperArm`, [0, -UPPER_ARM_LENGTH, 0], (sculptor) => sculptForearm(sculptor, look, sleeve), [-0.12, 0, sign * -0.06]);
    rig.joint(`${side}Hand`, `${side}Forearm`, [0, -FOREARM_LENGTH, 0], (sculptor) => sculptHand(sculptor, look, sign, side === 'right' && hasLights));
    rig.joint(`${side}Thigh`, 'hips', [sign * 0.058 * look.girth, -THIGH_DROP, 0], (sculptor) => sculptThigh(sculptor, look));
    rig.joint(`${side}Shin`, `${side}Thigh`, [0, -THIGH_LENGTH, 0], (sculptor) => sculptShin(sculptor, look));
    rig.joint(`${side}Foot`, `${side}Shin`, [0, -SHIN_LENGTH, 0], (sculptor) => sculptShoe(sculptor, look, sign, ANKLE_HEIGHT));
    if (hangsBelowWaist(look)) rig.joint(`${side}Skirt`, 'hips', [0, WAIST_RISE - 0.03, 0], (sculptor) => sculptSkirtHalf(sculptor, look, sign));
  }
  addHeldItems(rig, 'rightHand', { hasLights });
  return rig;
}

const templateCache = new Map<string, RigTemplate>();

/** Sizes a person inside a clean root, so the view may scale or turn the root freely. */
export function wrapWithStature(model: AnimatedModel, stature: number): AnimatedModel {
  const root = new THREE.Group();
  model.root.scale.setScalar(stature);
  root.add(model.root);
  return { ...model, root };
}

/** `hasLights` also closes the right hand round whatever it carries. */
function createHuman(cacheKey: string, look: HumanLook, seed: number, hasLights: boolean): AnimatedModel {
  let template = templateCache.get(cacheKey);
  if (!template) {
    template = sculptHuman(look, seed, hasLights);
    templateCache.set(cacheKey, template);
  }
  let flags: Record<string, unknown> = {};
  const model = createAnimatedModel(template, (rig, animation, time) => poseHuman(rig, animation, time, look, readHeldItems(flags)));
  const person = wrapWithStature(model, look.stature);
  flags = Object.assign(person.root.userData, DEFAULT_HELD_ITEMS);
  return person;
}

export function createPlayerModel(): AnimatedModel {
  return createHuman('player', PLAYER_LOOK, 1978, true);
}

export function createSurvivorModel(appearanceSeed: number): AnimatedModel {
  return createHuman(`survivor:${appearanceSeed}`, inventSurvivorLook(appearanceSeed), mixSeeds(appearanceSeed, 7), false);
}
