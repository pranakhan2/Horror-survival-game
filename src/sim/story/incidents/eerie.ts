/** Incidents that touch nothing but the nerves, and small kindnesses that soothe them. */
import type { ItemStack } from '../../../content/defs';
import type { ContainerSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import { isNight } from '../../queries';
import { spawnMonster } from '../../gameplay/monsters';
import type { SurvivorState } from '../../types';
import { addToStash, changeHouseholdMorale, changeSanity, stowInContainer } from '../effects';
import { fragmentSlots, learnOfFragment, unknownFragments } from '../fragments';
import { personSlots, siteName } from '../phrases';
import { allContainers, isInsideHome, isPlayerAtBase, randomTileAround, siteById } from '../places';
import { household, isIll } from '../survivors';
import { raiseTension } from '../tension';
import { FIRESIDE_SANITY, FOOTPRINT_SANITY, MORALE, TENSION, WHISPER_SANITY } from '../tuning';
import { Incident, tell } from './types';

const JETSAM: readonly (readonly ItemStack[])[] = [
  [{ item: 'canned_food', quantity: 3 }, { item: 'rope', quantity: 1 }],
  [{ item: 'scrap_wood', quantity: 8 }, { item: 'nails', quantity: 8 }],
  [{ item: 'lamp_oil', quantity: 2 }, { item: 'cloth', quantity: 3 }],
  [{ item: 'whiskey', quantity: 1 }, { item: 'flare', quantity: 2 }],
  [{ item: 'medicine', quantity: 1 }, { item: 'bandage', quantity: 2 }],
];
const DOORSTEP_GIFTS: readonly (readonly ItemStack[])[] = [
  [{ item: 'canned_food', quantity: 2 }, { item: 'candle', quantity: 3 }],
  [{ item: 'salt', quantity: 4 }, { item: 'matches', quantity: 1 }],
  [{ item: 'tea_tin', quantity: 1 }, { item: 'preserves', quantity: 2 }],
];

/** Containers on the shore that could plausibly have been filled by the tide. */
function shoreContainers(ctx: SimContext): ContainerSpot[] {
  return allContainers(ctx).filter((c) => c.lock === null && c.buildingId === null
    && (c.kind === 'washed_up_debris' || ['shipwreck', 'fishing_camp', 'ferry_dock'].includes(siteById(ctx, c.siteId).kind)));
}

/** People at the house well enough to hold a room. */
function fireside(ctx: SimContext): SurvivorState[] {
  return household(ctx).filter((s) => s.status === 'resident' && !isIll(ctx, s));
}

export const EERIE_INCIDENTS: readonly Incident[] = [
  {
    id: 'whispers', mood: 'eerie', mayPrecedeHouse: true,
    weight: (ctx) => (isNight(ctx.state) ? 6 : 2),
    run(ctx) {
      changeSanity(ctx, WHISPER_SANITY);
      raiseTension(ctx, TENSION.frighteningIncident);
      tell(ctx, 'whispers');
      return true;
    },
  },
  {
    id: 'footprints', mood: 'eerie', mayPrecedeHouse: true,
    weight: (ctx) => (isInsideHome(ctx, ctx.state.player.tile) ? 0 : 5),
    run(ctx) {
      changeSanity(ctx, FOOTPRINT_SANITY);
      raiseTension(ctx, TENSION.frighteningIncident / 2);
      tell(ctx, 'footprints', {}, 'event');
      return true;
    },
  },
  {
    id: 'distant_bell', mood: 'eerie', mayPrecedeHouse: true,
    weight: () => 3,
    run(ctx) {
      tell(ctx, 'distant_bell', {}, 'event');
      return true;
    },
  },
  {
    id: 'figure_on_road', mood: 'eerie',
    weight: (ctx) => (isInsideHome(ctx, ctx.state.player.tile) ? 0 : ctx.state.player.sanity < 50 ? 6 : 2),
    run(ctx) {
      const tile = randomTileAround(ctx, ctx.rng, ctx.state.player.tile, { min: 8, max: 11 });
      if (!tile) return false;
      spawnMonster(ctx, 'fogwalker', tile, { hallucination: true });
      raiseTension(ctx, TENSION.frighteningIncident);
      tell(ctx, 'figure_on_road', {}, 'event');
      return true;
    },
  },
  {
    id: 'washed_ashore', mood: 'quiet', mayPrecedeHouse: true,
    weight: (ctx) => (shoreContainers(ctx).length > 0 ? 4 : 0),
    run(ctx) {
      const candidates = shoreContainers(ctx);
      if (candidates.length === 0) return false;
      const container = ctx.rng.pick(candidates);
      stowInContainer(ctx, container.id, ctx.rng.pick(JETSAM));
      tell(ctx, 'washed_ashore', { site: siteName(siteById(ctx, container.siteId)) }, 'event');
      return true;
    },
  },
  {
    id: 'gift_at_door', mood: 'quiet',
    weight: (ctx) => (ctx.state.base.established ? 2 : 0),
    run(ctx) {
      addToStash(ctx, ctx.rng.pick(DOORSTEP_GIFTS));
      tell(ctx, 'gift_at_door', {}, 'event');
      return true;
    },
  },
  {
    id: 'dream', mood: 'quiet',
    // Only once the player knows what he is looking for.
    weight: (ctx) => (['the_study', 'gathering'].includes(ctx.state.storyteller.mainStoryStage)
      && unknownFragments(ctx).length > 0 ? 3 : 0),
    run(ctx) {
      const container = unknownFragments(ctx)[0];
      if (!container) return false;
      tell(ctx, 'dream', { site: fragmentSlots(ctx, container).fragmentSite! }, 'lore');
      learnOfFragment(ctx, container);
      return true;
    },
  },
  {
    id: 'fireside_tale', mood: 'quiet',
    weight: (ctx) => (isPlayerAtBase(ctx) && fireside(ctx).length > 0 ? (isNight(ctx.state) ? 9 : 3) : 0),
    run(ctx) {
      if (fireside(ctx).length === 0) return false;
      changeSanity(ctx, FIRESIDE_SANITY);
      changeHouseholdMorale(ctx, MORALE.tale);
      tell(ctx, 'fireside_tale', personSlots(ctx.rng.pick(fireside(ctx))), 'person');
      return true;
    },
  },
];
