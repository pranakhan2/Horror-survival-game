/**
 * Keys and parts for a chapter. The island has one of each for certain, but it may lie on the far side of it; where that is
 * so, somebody had a spare, and kept it somewhere that the player will be passing.
 */
import type { ItemId } from '../../../content/ids';
import type { SimContext } from '../../context';
import { countOwned, stowInContainer } from '../effects';
import { freeContainers, siteById } from '../places';
import { stopsBeforehand } from './asked';
import type { Ground } from './layout';
import { outOfTheWay } from './rounds';
import { siteHolding } from './steps';
import { tellingOf } from './telling';

/** How far out of his way (tiles) the player is sent for a key or a part before there turns out to be a nearer one. */
const TOO_FAR_FOR_AN_ERRAND = 20;

/** Lays a spare of whatever a chapter will ask for on the way to its place, if there's none near it already. */
export function laySparesOnTheWay(ctx: SimContext, ground: Ground): void {
  const { island } = ctx;
  const stops = stopsBeforehand(ctx, ground);
  for (const item of wantedFor(ctx, ground)) {
    const siteId = siteHolding(ctx, item, stops);
    if (countOwned(ctx, item) > 0 || (siteId !== null && outOfTheWay(stops, siteById(ctx, siteId).centre) <= TOO_FAR_FOR_AN_ERRAND)) continue;
    const [spot] = freeContainers(ctx, ({ siteId: at }) => at !== island.landmarks.familyHome).sort((a, b) => outOfTheWay(stops, a.tile) - outOfTheWay(stops, b.tile));
    if (spot) stowInContainer(ctx, spot.id, [{ item, quantity: 1 }]);
  }
}

function wantedFor(ctx: SimContext, { id, place, pieceSite }: Ground): ItemId[] {
  return tellingOf(ctx, id).steps.flatMap((step): ItemId[] => {
    if (step.do === 'part') return [step.item];
    if (step.do !== 'key') return [];
    const siteId = step.to === 'place' ? place.id : pieceSite.id;
    const key = ctx.island.buildings.find((building) => building.siteId === siteId && building.keyItem !== null)?.keyItem;
    return key ? [key] : [];
  });
}
