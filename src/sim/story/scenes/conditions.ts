/** Whether the things a scene asks for are so. */
import type { Condition } from '../../../content/story/sceneTypes';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import { MINUTES_PER_DAY } from '../../types';
import { dealOf } from '../deal';
import { countOwned } from '../effects';
import { FLAGS, flagSet } from '../flags';
import { household, livesAtHouse } from '../survivors';
import { isBelieved } from '../truth/beliefs';
import { FRAGMENTS_NEEDED, MINUTES_PER_HOUR } from '../tuning';
import { hasMark } from './marks';
import { holderOf, isAbout } from './sceneSlots';

export function allHold(ctx: SimContext, conditions: readonly Condition[] | undefined): boolean {
  return (conditions ?? []).every((condition) => holds(ctx, condition));
}

function holds(ctx: SimContext, condition: Condition): boolean {
  const { player, base } = ctx.state;
  const isLit = player.lightOn && player.equippedLight !== null;
  switch (condition.is) {
    case 'carrying': return countItem(player.inventory, condition.item) >= (condition.count ?? 1);
    case 'marked': return hasMark(ctx, condition.mark);
    case 'unmarked': return !hasMark(ctx, condition.mark);
    case 'accompanied': return player.followerId !== null;
    case 'hour': return isBetween(hourOf(ctx), condition.from, condition.to);
    case 'lightOut': return !isLit;
    case 'lightLit': return isLit;
    case 'built': return base.structures.some((structure) => structure.kind === condition.structure);
    case 'household': return household(ctx).length >= condition.atLeast;
    case 'cast': return isAbout(holderOf(ctx, condition.role));
    case 'atHouse': {
      const holder = holderOf(ctx, condition.role);
      return isAbout(holder) && livesAtHouse(holder);
    }
    case 'pieces': return piecesFound(ctx) >= condition.atLeast;
    case 'believes': return isBelieved(ctx, condition.topic);
    case 'truth': return dealOf(ctx).truth[condition.topic] === condition.value;
    case 'dreading': return player.sanity < condition.sanityBelow;
    case 'anyOf': return condition.of.some((one) => holds(ctx, one));
  }
}

export function hourOf(ctx: SimContext): number {
  return (ctx.state.clockMinutes % MINUTES_PER_DAY) / MINUTES_PER_HOUR;
}

function isBetween(hour: number, from: number, to: number): boolean {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** Pieces of the seal come by so far, joined or not. */
export function piecesFound(ctx: SimContext): number {
  return flagSet(ctx.state, FLAGS.sealAssembled) ? FRAGMENTS_NEEDED : countOwned(ctx, 'ritual_fragment');
}
