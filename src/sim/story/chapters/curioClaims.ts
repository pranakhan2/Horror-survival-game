/**
 * Settles which of the curios at a chapter's place stands for which of its steps. Follows from
 * the deal and the island alone, so it is worked out afresh whenever it is wanted.
 */
import type { ExamineStep, VariantStep } from '../../../content/story/chapters/variantTypes';
import type { DeviceSpot, IslandData } from '../../../world/types';
import type { SimContext } from '../../context';
import { StoryDeal, dealOf } from '../deal';
import { devicesOfKind } from '../places';
import { doorsBefore, isEverReachable, storyDoorsAt } from '../rooms';
import { Ground, GroundId, chapterLayouts, radioGround } from './layout';
import { tellingOf } from './telling';

export interface CurioClaim {
  ground: GroundId;
  step: ExamineStep;
  curio: DeviceSpot;
}

const remembered = new WeakMap<StoryDeal, ReadonlyMap<number, CurioClaim>>();

/** Every curio a chapter has a use for, by interactable id. */
export function claimedCurios(ctx: SimContext): ReadonlyMap<number, CurioClaim> {
  const deal = dealOf(ctx);
  const known = remembered.get(deal);
  if (known) return known;
  const claims = new Map<number, CurioClaim>();
  for (const ground of [...chapterLayouts(ctx.island), radioGround(ctx.island)]) claimFor(ctx, ground, claims);
  remembered.set(deal, claims);
  return claims;
}

/** The curio at which a step is done, or undefined where the island has nothing that would serve. */
export function curioForStep(ctx: SimContext, ground: GroundId, stepId: string): DeviceSpot | undefined {
  return [...claimedCurios(ctx).values()].find((claim) => claim.ground === ground && claim.step.id === stepId)?.curio;
}

function claimFor(ctx: SimContext, ground: Ground, claims: Map<number, CurioClaim>): void {
  const { steps } = tellingOf(ctx, ground.id);
  steps.forEach((step, index) => {
    if (step.do !== 'examine') return;
    const free = devicesOfKind(ctx, 'curio').filter((curio) => !claims.has(curio.id) && isWithinTheStory(ctx, ground, steps, index, curio));
    const curio = bestLook(free, step);
    if (curio) claims.set(curio.id, { ground: ground.id, step, curio });
  });
}

/** The look that suits the step best, or else whatever is there. */
function bestLook(free: readonly DeviceSpot[], step: ExamineStep): DeviceSpot | undefined {
  for (const look of step.looks) {
    const match = free.find((curio) => curio.look === look);
    if (match) return match;
  }
  return free[0];
}

/** At the right place, and reachable by the time the player comes to the step. */
function isWithinTheStory(ctx: SimContext, ground: Ground, steps: readonly VariantStep[], index: number, curio: DeviceSpot): boolean {
  const { island } = ctx;
  if (!isEverReachable(island, curio)) return false;
  if ((steps[index] as ExamineStep).at === 'house') return curio.siteId === island.landmarks.familyHome;
  const sites = [ground.place.id, ground.pieceSite.id];
  if (!sites.includes(curio.siteId)) return false;
  const open = storyDoorsAt(island, sites).slice(0, doorsOpenBefore(island, ground, steps, index));
  if (!doorsBefore(island, curio).every((door) => open.includes(door))) return false;
  const building = curio.buildingId === null ? null : island.buildings[curio.buildingId]!;
  if (building === null || building.keyItem === null) return true;
  const siteOfKey = (step: VariantStep): number | null => (step.do === 'key' ? (step.to === 'place' ? ground.place.id : ground.pieceSite.id) : null);
  return steps.slice(0, index).some((step) => siteOfKey(step) === building.siteId);
}

/** The place's sealed doors are opened by the last of the steps that open one, so that nothing gives way too soon. */
export function doorsOpenBefore(island: IslandData, ground: Ground, steps: readonly VariantStep[], index: number): number {
  const doors = storyDoorsAt(island, [ground.place.id, ground.pieceSite.id]).length;
  const stillToOpen = steps.slice(index).filter((step) => step.do === 'examine' && step.opens).length;
  return Math.max(0, doors - stillToOpen);
}
