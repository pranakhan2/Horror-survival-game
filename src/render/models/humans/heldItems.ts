/**
 * What a right hand may hold. Each item hangs from a joint of its own beneath
 * 'held_light' or 'held_weapon', and is put away by shrinking that joint to nothing:
 * the world view merges a figure's parts into one skin, where hiding a mesh has no effect.
 */
import { PALETTE } from '../../palette';
import type { RigTemplate, Rig } from '../rig';

export const HELD_LIGHT = 'held_light';
export const HELD_WEAPON = 'held_weapon';

/** Set on a model's `root.userData` by whoever knows; read afresh on every pose. */
export interface HeldItemFlags {
  /** Shows the light in the right hand and raises that arm. Default false. */
  carriesLight: boolean;
  /** Which light. Default 'flashlight'. */
  lightKind: 'flashlight' | 'lantern';
  /** Shows the weapon while attacking (and all the time if no light is carried). Default false. */
  carriesWeapon: boolean;
  /** Swing or shoot; a firearm also shows a revolver in place of the tire iron. Default 'melee'. */
  attackStyle: 'melee' | 'firearm';
}

export const DEFAULT_HELD_ITEMS: HeldItemFlags = { carriesLight: false, lightKind: 'flashlight', carriesWeapon: false, attackStyle: 'melee' };

export function readHeldItems(userData: Record<string, unknown>): HeldItemFlags {
  return {
    carriesLight: userData['carriesLight'] === true,
    lightKind: userData['lightKind'] === 'lantern' ? 'lantern' : 'flashlight',
    carriesWeapon: userData['carriesWeapon'] === true,
    attackStyle: userData['attackStyle'] === 'firearm' ? 'firearm' : 'melee',
  };
}

/** Centre of the right hand's grip, from the wrist. */
const GRIP = [0.026, -0.058, 0] as const;

export function addHeldItems(rig: RigTemplate, hand: string, options: { hasLights: boolean }): void {
  rig.joint(HELD_WEAPON, hand, GRIP);
  rig.joint('held_tire_iron', HELD_WEAPON, [0, 0, 0], (sculptor) => {
    const steel = PALETTE.metalDark;
    // Gripped near one end, standing up out of the fist, with the socket bent over at the top
    sculptor.limb([[0, 0, -0.07], [0, 0, 0.27], [0, -0.022, 0.31]], 0.0085, 0.0085, steel, { sides: 4, isOpenEnded: false });
    sculptor.strut([0, -0.015, 0.305], [0, -0.05, 0.335], 0.015, 0.015, PALETTE.metalPale, { sides: 5, isOpenEnded: false });
    sculptor.strut([0, 0, -0.07], [0, 0.004, -0.115], 0.01, 0.003, PALETTE.metalPale, { sides: 4 });
  }, [0.25, 0, 0]);
  rig.joint('held_revolver', HELD_WEAPON, [0, 0, 0], (sculptor) => {
    // Barrel along the forearm
    sculptor.box([0.014, 0.055, 0.022], PALETTE.woodDark, { at: [0, -0.012, -0.012], turn: [0.35 + Math.PI / 2, 0, 0] });
    sculptor.strut([0, 0.015, 0.03], [0, -0.13, 0.036], 0.0085, 0.0075, PALETTE.metalDark, { sides: 5, isOpenEnded: false });
    sculptor.strut([0, -0.005, 0.026], [0, -0.042, 0.027], 0.015, 0.015, PALETTE.metalPale, { sides: 5, isOpenEnded: false });
  });
  if (!options.hasLights) return;

  rig.joint(HELD_LIGHT, hand, GRIP);
  rig.joint('held_flashlight', HELD_LIGHT, [0, 0, 0], (sculptor) => {
    sculptor.strut([0, 0, -0.05], [0, 0, 0.065], 0.0135, 0.0135, PALETTE.metalPale, { sides: 8, isOpenEnded: false });
    sculptor.strut([0, 0, 0.06], [0, 0, 0.1], 0.0145, 0.025, PALETTE.metalDark, { sides: 8 });
    sculptor.strut([0, 0, 0.098], [0, 0, 0.112], 0.026, 0.026, PALETTE.metalPale, { sides: 8, isOpenEnded: true });
    sculptor.strut([0, 0, 0.095], [0, 0, 0.111], 0.023, 0.025, PALETTE.lamplight, { sides: 8, isOpenEnded: false, surface: 'glow' });
    sculptor.box([0.007, 0.006, 0.02], PALETTE.crossRed, { at: [0, 0.012, 0.035] });
  }, [1.2, 0, 0]);
  rig.joint('held_lantern', HELD_LIGHT, [0, 0, 0], (sculptor) => {
    const tin = PALETTE.metalDark;
    sculptor.limb([[0, -0.075, -0.04], [0, -0.02, -0.036], [0, 0, 0], [0, -0.02, 0.036], [0, -0.075, 0.04]], 0.0035, 0.0035, tin, { sides: 3 });
    sculptor.lathe([[0.012, -0.055], [0.034, -0.075], [0.028, -0.082]], 8, tin);
    sculptor.lathe([[0.024, -0.15], [0.032, -0.118], [0.022, -0.082]], 8, PALETTE.lamplight, { surface: 'glow' });
    sculptor.lathe([[0.04, -0.192], [0.042, -0.165], [0.026, -0.15]], 8, tin);
    for (const z of [-0.04, 0.04]) sculptor.strut([0, -0.17, z], [0, -0.075, z], 0.004, 0.004, tin, { sides: 3 });
  });
}

/** Brings out what the hand should hold now and puts away the rest. */
export function showHeldItems(rig: Rig, flags: HeldItemFlags, isAttacking: boolean): void {
  const showsWeapon = flags.carriesWeapon && (isAttacking || !flags.carriesLight);
  const show = (joint: string, isShown: boolean): void => rig.scale(joint, isShown ? 1 : 0);
  show(HELD_WEAPON, showsWeapon);
  show('held_tire_iron', flags.attackStyle === 'melee');
  show('held_revolver', flags.attackStyle === 'firearm');
  show(HELD_LIGHT, flags.carriesLight && !showsWeapon);
  show('held_flashlight', flags.lightKind === 'flashlight');
  show('held_lantern', flags.lightKind === 'lantern');
}
