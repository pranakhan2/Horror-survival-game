/**
 * Leads on the four pieces of the seal. Every source (papers, gossip, dreams) goes
 * through `learnOfFragment`, which marks the place and opens the chapter told there.
 */
import type { ContainerSpot } from '../../world/types';
import type { SimContext } from '../context';
import { rectCentre, distance } from '../../core/grid';
import { chapterStatus, startChapter } from './chapters/index';
import { chapterLayouts } from './chapters/layout';
import { countOwned, revealSite } from './effects';
import { FLAGS, flagFor, flagSet } from './flags';
import { Slots, siteName, worldSlots } from './phrases';
import { familyHome, siteById, whereabouts } from './places';
import { FRAGMENTS_NEEDED } from './tuning';

/** The containers that hold pieces, nearest the family home first. */
export function fragmentContainers(ctx: SimContext): ContainerSpot[] {
  const home = rectCentre(familyHome(ctx).footprint);
  return chapterLayouts(ctx.island).map((layout) => layout.piece).sort((a, b) => distance(a.tile, home) - distance(b.tile, home));
}

/** Pieces whose chapter has not been begun and which the player has no lead on. */
export function unknownFragments(ctx: SimContext): ContainerSpot[] {
  return fragmentContainers(ctx).filter((container) => {
    const layout = chapterLayouts(ctx.island).find(({ piece }) => piece.id === container.id)!;
    return chapterStatus(ctx, layout) === 'untouched'
      && !flagSet(ctx.state, flagFor.fragmentKnown(container.id)) && !ctx.state.interactables[container.id]?.opened;
  });
}

export function fragmentSlots(ctx: SimContext, container: ContainerSpot): Slots {
  const site = siteById(ctx, container.siteId);
  return { ...worldSlots(ctx), fragmentSite: siteName(site), where: whereabouts(ctx.state.player.tile, site.centre) };
}

/** The player learns that a piece is at a certain place. */
export function learnOfFragment(ctx: SimContext, container: ContainerSpot): void {
  ctx.state.flags[flagFor.fragmentKnown(container.id)] = true;
  revealSite(ctx, container.siteId);
  const layout = chapterLayouts(ctx.island).find(({ piece }) => piece.id === container.id);
  if (layout) startChapter(ctx, layout.id);
}

/** All four in hand, or already joined into one. */
export function hasAllFragments(ctx: SimContext): boolean {
  return flagSet(ctx.state, FLAGS.sealAssembled) || countOwned(ctx, 'ritual_fragment') >= FRAGMENTS_NEEDED;
}
