/**
 * Settles which of the curios at a chapter's place stands for which of its steps. Follows from
 * the deal and the island alone, so it is worked out afresh whenever it is wanted.
 */
import { farPapersOf } from '../../../content/story/chapters/movements';
import type { ExamineStep, VariantStep } from '../../../content/story/chapters/variantTypes';
import type { GridPoint } from '../../../core/grid';
import type { DeviceSpot, IslandData, SiteKind } from '../../../world/types';
import type { SimContext } from '../../context';
import { StoryDeal, dealOf } from '../deal';
import { devicesOfKind } from '../places';
import { doorsBefore, isBehindKeyedDoor, isEverReachable, isStoryReachable, storyDoorsAt } from '../rooms';
import { Ground, GroundId, chapterLayouts, radioGround } from './layout';
import { outOfTheWay } from './rounds';
import { tellingOf } from './telling';

export interface CurioClaim {
  ground: GroundId;
  step: ExamineStep;
  curio: DeviceSpot;
}

const remembered = new WeakMap<StoryDeal, readonly CurioClaim[]>();

/**
 * Every use a chapter has for a curio. A step has one to itself where there are enough that suit;
 * otherwise several share one, and it's looked at again as the story comes back to it.
 */
export function chapterClaims(ctx: SimContext): readonly CurioClaim[] {
  const deal = dealOf(ctx);
  const known = remembered.get(deal);
  if (known) return known;
  const grounds = [...chapterLayouts(ctx.island), radioGround(ctx.island)];
  const claims: CurioClaim[] = [];
  // What must be done at a chapter's own place comes first, and only then what could be done elsewhere.
  for (const isElsewhere of [false, true]) for (const ground of grounds) claimFor(ctx, ground, grounds, isElsewhere, claims);
  remembered.set(deal, claims);
  return claims;
}

export function isClaimed(ctx: SimContext, curioId: number): boolean {
  return chapterClaims(ctx).some(({ curio }) => curio.id === curioId);
}

/** The curio at which a step is done, or undefined where the island has nothing that would serve. */
export function curioForStep(ctx: SimContext, ground: GroundId, stepId: string): DeviceSpot | undefined {
  return chapterClaims(ctx).find((claim) => claim.ground === ground && claim.step.id === stepId)?.curio;
}

function claimFor(ctx: SimContext, ground: Ground, grounds: readonly Ground[], isElsewhere: boolean, claims: CurioClaim[]): void {
  const telling = tellingOf(ctx, ground.id);
  const { steps } = telling;
  const curios = devicesOfKind(ctx, 'curio');
  const isFree = (curio: DeviceSpot): boolean => !claims.some((claim) => claim.curio.id === curio.id);
  const stopsSoFar = (): GridPoint[] => [
    ...ground.farNotes.slice(0, farPapersOf(telling).length), ...claims.filter((claim) => claim.ground === ground.id && claim.step.at !== undefined).map(({ curio }) => curio),
  ].map(({ tile }) => tile);
  steps.forEach((step, index) => {
    if (step.do !== 'examine' || (step.at !== undefined) !== isElsewhere) return;
    const curio = step.at === undefined ? bestToUse(curios.filter((spot) => isWithinTheStory(ctx, ground, steps, index, spot)), step, claims)
      : step.at === 'house' ? bestToUse(atTheHouse(ctx, curios), step, claims)
        : somewhereElse(ctx, curios.filter(isFree), step, step.at, ground, grounds, stopsSoFar());
    if (curio) claims.push({ ground: ground.id, step, curio });
  });
}

/** How much worse than the best each fault makes a curio. To come back to one that suits, however often, is better than to be sent to one that doesn't. */
const USED_BEFORE = 2;
const USED_JUST_BEFORE = 4;
const DOES_NOT_SUIT = 100;
/** Breaks ties in favour of the looks a step names first. */
const PER_LOOK = 0.1;

/** The curio that serves a step best: one of a look that suits, and not spoken for if that can be had. */
function bestToUse(there: readonly DeviceSpot[], step: ExamineStep, claims: readonly CurioClaim[]): DeviceSpot | undefined {
  const faultsOf = (curio: DeviceSpot): number => {
    const look = curio.look === undefined ? -1 : step.looks.indexOf(curio.look);
    const uses = claims.filter((claim) => claim.curio.id === curio.id).length;
    return (look < 0 ? DOES_NOT_SUIT : look * PER_LOOK) + uses * USED_BEFORE + (claims.at(-1)?.curio.id === curio.id ? USED_JUST_BEFORE : 0);
  };
  return [...there].sort((a, b) => faultsOf(a) - faultsOf(b))[0];
}

function atTheHouse({ island }: SimContext, curios: readonly DeviceSpot[]): DeviceSpot[] {
  return curios.filter((curio) => curio.siteId === island.landmarks.familyHome && isEverReachable(island, curio));
}

/** The one least out of the way that suits, at a place of the right kind that no chapter calls its own; failing that, one of any sort. */
function somewhereElse(
  ctx: SimContext, free: readonly DeviceSpot[], step: ExamineStep, kinds: readonly SiteKind[], ground: Ground, grounds: readonly Ground[], along: readonly GridPoint[],
): DeviceSpot | undefined {
  const { sites, landmarks } = ctx.island;
  const spokenFor = [landmarks.familyHome, landmarks.ritualSite, ...grounds.flatMap(({ place, pieceSite }) => [place.id, pieceSite.id])];
  const stops = [sites[landmarks.familyHome]!.centre, ground.place.centre, ...along];
  const open = free.filter((curio) => !spokenFor.includes(curio.siteId) && isStoryReachable(ctx.island, curio))
    .sort((a, b) => outOfTheWay(stops, a.tile) - outOfTheWay(stops, b.tile));
  const fitting = open.filter((curio) => kinds.includes(sites[curio.siteId]!.kind));
  return fitting.find((curio) => curio.look !== undefined && step.looks.includes(curio.look)) ?? fitting[0] ?? open[0];
}

/** At the right place, and reachable by the time the player comes to the step. */
function isWithinTheStory(ctx: SimContext, ground: Ground, steps: readonly VariantStep[], index: number, curio: DeviceSpot): boolean {
  const { island } = ctx;
  if (!isEverReachable(island, curio) && !isInTheRoomOfThePiece(island, ground, steps.slice(0, index), curio)) return false;
  const sites = [ground.place.id, ground.pieceSite.id];
  if (!sites.includes(curio.siteId)) return false;
  const open = storyDoorsAt(island, sites).slice(0, doorsOpenBefore(island, ground, steps, index));
  if (!doorsBefore(island, curio).every((door) => open.includes(door))) return false;
  const building = curio.buildingId === null ? null : island.buildings[curio.buildingId]!;
  if (building === null || building.keyItem === null) return true;
  const siteOfKey = (step: VariantStep): number | null => (step.do === 'key' ? (step.to === 'place' ? ground.place.id : ground.pieceSite.id) : null);
  return steps.slice(0, index).some((step) => siteOfKey(step) === building.siteId);
}

/** Whether a thing is shut in with the piece, behind a door whose key the chapter has asked for already. */
function isInTheRoomOfThePiece(island: IslandData, { piece }: Ground, before: readonly VariantStep[], thing: DeviceSpot): boolean {
  return piece !== undefined && isBehindKeyedDoor(island, piece) && piece.buildingId === thing.buildingId
    && before.some((step) => step.do === 'key' && step.to !== 'place');
}

/** The place's sealed doors are opened by the last of the steps that open one, so that nothing gives way too soon. */
export function doorsOpenBefore(island: IslandData, ground: Ground, steps: readonly VariantStep[], index: number): number {
  const doors = storyDoorsAt(island, [ground.place.id, ground.pieceSite.id]).length;
  const stillToOpen = steps.slice(index).filter((step) => step.do === 'examine' && step.opens).length;
  return Math.max(0, doors - stillToOpen);
}
