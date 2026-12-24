/**
 * Where the four pieces of the seal went, and how the player comes to know. Every
 * source (notes, gossip, dreams, the uncle's pages) goes through `learnOfFragment`.
 */
import { GATHER_QUEST, FRAGMENT_LEAD_QUEST } from '../../content/text/storyText';
import type { ContainerSpot } from '../../world/types';
import type { SimContext } from '../context';
import { rectCentre, distance } from '../../core/grid';
import { countOwned, revealSite } from './effects';
import { flagFor, flagSet } from './flags';
import { Slots, fill, siteName, worldSlots } from './phrases';
import { allContainers, familyHome, siteById, whereabouts } from './places';
import { QuestDraft, objective, startQuest } from './quests/engine';
import { FRAGMENTS_NEEDED } from './tuning';

/** The containers that hold pieces, nearest the family home first. */
export function fragmentContainers(ctx: SimContext): ContainerSpot[] {
  const home = rectCentre(familyHome(ctx).footprint);
  return allContainers(ctx)
    .filter((container) => container.guaranteed.some((stack) => stack.item === 'ritual_fragment'))
    .sort((a, b) => distance(a.tile, home) - distance(b.tile, home));
}

/** Pieces the player has not found and has no lead on. */
export function unknownFragments(ctx: SimContext): ContainerSpot[] {
  return fragmentContainers(ctx).filter((container) =>
    !flagSet(ctx.state, flagFor.fragmentKnown(container.id)) && !ctx.state.interactables[container.id]?.opened);
}

export function fragmentSlots(ctx: SimContext, container: ContainerSpot): Slots {
  const site = siteById(ctx, container.siteId);
  return { ...worldSlots(ctx), fragmentSite: siteName(site), where: whereabouts(ctx.state.player.tile, site.centre) };
}

/**
 * The player learns that a piece is at a certain place: it goes on the map, and once
 * the uncle's desk has explained what the pieces are it becomes a quest of its own.
 */
export function learnOfFragment(ctx: SimContext, container: ContainerSpot): void {
  const flag = flagFor.fragmentKnown(container.id);
  if (flagSet(ctx.state, flag) || ctx.state.interactables[container.id]?.opened) return;
  ctx.state.flags[flag] = true;
  revealSite(ctx, container.siteId);
  if (knowsWhatFragmentsAre(ctx)) startQuest(ctx, leadQuest(ctx, container));
}

function knowsWhatFragmentsAre(ctx: SimContext): boolean {
  return ctx.state.quests.some((quest) => quest.templateId === 'main:fragments' && quest.status === 'active');
}

/** Begins the search in earnest, with whatever leads were picked up before their meaning was clear. */
export function beginGathering(ctx: SimContext): void {
  const slots = worldSlots(ctx);
  startQuest(ctx, storyQuest('main:fragments', {
    title: GATHER_QUEST.title, description: fill(GATHER_QUEST.description, slots), done: GATHER_QUEST.done,
    objectives: [objective('acquire_item', GATHER_QUEST.objective, { item: 'ritual_fragment', count: FRAGMENTS_NEEDED })],
  }));
  for (const container of fragmentContainers(ctx)) {
    if (flagSet(ctx.state, flagFor.fragmentKnown(container.id)) && !ctx.state.interactables[container.id]?.opened) {
      startQuest(ctx, leadQuest(ctx, container));
    }
  }
  const nearest = unknownFragments(ctx)[0];
  if (nearest) learnOfFragment(ctx, nearest);
}

export function hasAllFragments(ctx: SimContext): boolean {
  return countOwned(ctx, 'ritual_fragment') >= FRAGMENTS_NEEDED;
}

function leadQuest(ctx: SimContext, container: ContainerSpot): QuestDraft {
  const slots = fragmentSlots(ctx, container);
  return storyQuest('main:fragment', {
    title: fill(FRAGMENT_LEAD_QUEST.title, slots), description: fill(FRAGMENT_LEAD_QUEST.description, slots),
    done: fill(FRAGMENT_LEAD_QUEST.done, slots), markerSiteId: container.siteId,
    objectives: [objective('search_container', fill(FRAGMENT_LEAD_QUEST.objective, slots), { targetId: container.id })],
  });
}

/** A main-story quest: no giver, no deadline, no reward but what comes of it. */
export function storyQuest(
  templateId: string,
  parts: Pick<QuestDraft, 'title' | 'description' | 'objectives'> & { done: string; markerSiteId?: number },
): QuestDraft {
  return {
    templateId, title: parts.title, description: parts.description, objectives: parts.objectives,
    reward: { items: [], trust: 0, sanity: 0 }, deadlineMinute: null, markerSiteId: parts.markerSiteId ?? null,
    isMainStory: true, giverSurvivorId: null, lines: { remind: '', thanks: '', done: parts.done, failed: '' },
  };
}
