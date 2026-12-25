/** The names a scene may use, and who its effects fall on. */
import { ROLE_IDS, RoleId, SceneTarget } from '../../../content/story/sceneTypes';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { SurvivorState } from '../../types';
import { dealOf } from '../deal';
import { Slots, firstName, personSlots, worldSlots } from '../phrases';

/** Stands in for the name of a part nobody was given. */
const NOBODY = 'somebody';

export function holderOf(ctx: SimContext, role: RoleId): SurvivorState | undefined {
  const id = dealOf(ctx).cast[role];
  return id === undefined ? undefined : findSurvivor(ctx.state, id);
}

/** The part this person was dealt, if any. */
export function partOf(ctx: SimContext, survivorId: number): RoleId | undefined {
  const { cast } = dealOf(ctx);
  return ROLE_IDS.find((role) => cast[role] === survivorId);
}

/** Alive, and somewhere the player could find them. */
export function isAbout(survivor: SurvivorState | undefined): survivor is SurvivorState {
  return survivor !== undefined && survivor.status !== 'dead' && survivor.status !== 'missing';
}

/** World slots, everybody's part by name, and the scene's own person. */
export function sceneSlots(ctx: SimContext, self?: SurvivorState): Slots {
  const slots: Slots = { ...worldSlots(ctx) };
  for (const role of ROLE_IDS) {
    const holder = holderOf(ctx, role);
    slots[role] = holder ? firstName(holder) : NOBODY;
  }
  const suspect = findSurvivor(ctx.state, dealOf(ctx).truth.suspectId);
  slots.suspect = suspect ? firstName(suspect) : NOBODY;
  return self ? { ...slots, ...personSlots(self) } : slots;
}

export function targetOf(ctx: SimContext, who: SceneTarget, self?: SurvivorState): SurvivorState | undefined {
  return who === 'self' ? self : holderOf(ctx, who);
}
