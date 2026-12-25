/**
 * Curios: things the story gives a new meaning each playthrough. Every one stands within
 * its own tile and faces +Z.
 *
 * Moving parts are children with their hinge at their own origin, turning about local x:
 *   'lid'    strongbox, trapdoor, loose_boards, lever. Same name and angle as the lids of
 *            containers, so the view opens them with the same code.
 *   'bell'   ship_bell, for a swing that dies away; not something to leave open.
 * Each records `userData.openAngle`. Meshes named 'glow' (machine, altar_niche)
 * brighten when the curio is activated, as on any other device.
 */
import * as THREE from 'three';
import { hashString, Rng } from '../../../core/rng';
import type { CurioLook } from '../../../world/types';
import { Sculptor } from '../geometry';
import { CONTRIVANCE_CURIOS } from './contrivances';
import type { CurioRecipe } from './curio';
import { ELDER_CURIOS } from './elder';
import { HOUSEHOLD_CURIOS } from './household';

const RECIPES: Record<CurioLook, CurioRecipe> = { ...HOUSEHOLD_CURIOS, ...CONTRIVANCE_CURIOS, ...ELDER_CURIOS };
export const CURIO_LOOKS = Object.keys(RECIPES) as CurioLook[];

/** Built once per look by the library, which then hands out clones. */
export function buildCurio(look: CurioLook): THREE.Group {
  const { sculpt, moving } = RECIPES[look];
  const rng = new Rng(hashString(`curio:${look}`));
  const sculptor = new Sculptor(rng);
  const curio = sculptor.build(sculpt(sculptor, 0) ?? {});
  curio.name = `curio:${look}`;
  if (moving) {
    const movingSculptor = new Sculptor(rng.fork(moving.name));
    moving.sculpt(movingSculptor);
    // Two nested groups: the outer holds the resting pose, so that the hinge itself rests at zero.
    const hinge = movingSculptor.build({ groundShade: 1 });
    hinge.name = moving.name;
    hinge.userData['openAngle'] = moving.openAngle;
    const mount = new THREE.Group();
    mount.position.set(...moving.at);
    mount.rotation.set(...(moving.turn ?? [0, 0, 0]));
    mount.add(hinge);
    curio.add(mount);
  }
  return curio;
}
