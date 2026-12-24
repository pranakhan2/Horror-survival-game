/** The corrected line of the hymn: three loose pages of the uncle's diary, a part of the words on each. */
import { EXTRA_PAGE, LINE_QUEST, PAGE_LEAD, UNCLE_PAGES } from '../../content/text/storyText';
import type { SimContext } from '../context';
import type { ContainerSpot } from '../../world/types';
import { distance } from '../../core/grid';
import { countItem } from '../inventory';
import { announce, changeSanity, revealSite } from './effects';
import { FLAGS, flagFor, flagNumber, flagText } from './flags';
import { writeJournal } from './journal';
import { fill, siteName, worldSlots } from './phrases';
import { allContainers, siteById } from './places';
import { findQuest, objective, setStepProgress, startQuest } from './quests/engine';
import { storyQuest } from './quests/storyQuest';
import { PAGES_NEEDED, SANITY } from './tuning';

export function isLineKnown(ctx: SimContext): boolean {
  return flagNumber(ctx.state, FLAGS.pagesFound) >= PAGES_NEEDED;
}

export function startLineQuest(ctx: SimContext): void {
  if (findQuest(ctx, 'main:line') || isLineKnown(ctx)) return;
  const quest = startQuest(ctx, storyQuest('main:line', {
    title: LINE_QUEST.title, description: LINE_QUEST.description, done: LINE_QUEST.done,
    steps: [{ id: 'pages', siteId: null, objective: objective('search_container', LINE_QUEST.objective, { count: PAGES_NEEDED }) }],
  }));
  setStepProgress(ctx, quest, 'pages', flagNumber(ctx.state, FLAGS.pagesFound));
  pointToNextPage(ctx);
}

/** Notes how many pages lie in the stash, so that taking one out again is not mistaken for finding another. */
export function countPagesOnTheShelf(ctx: SimContext): void {
  ctx.state.flags[FLAGS.pagesShelved] = countItem(ctx.state.base.stash, 'journal_page');
}

/** How many of the pages just come into the pack were only fetched back from the stash. */
export function pagesTakenOffTheShelf(ctx: SimContext): number {
  const before = flagNumber(ctx.state, FLAGS.pagesShelved);
  countPagesOnTheShelf(ctx);
  return Math.max(0, before - flagNumber(ctx.state, FLAGS.pagesShelved));
}

/** A loose page has come to hand: the next part of the line. */
export function readUnclePage(ctx: SimContext): void {
  const found = flagNumber(ctx.state, FLAGS.pagesFound);
  ctx.state.flags[FLAGS.pagesFound] = found + 1;
  const page = UNCLE_PAGES[found];
  if (!page) {
    if (found === UNCLE_PAGES.length) writeJournal(ctx, 'lore', EXTRA_PAGE.title, EXTRA_PAGE.text);
    return;
  }
  const text = fill(page.text, worldSlots(ctx));
  writeJournal(ctx, 'lore', page.title, text);
  announce(ctx, `uncle_page_${found + 1}`, page.title, text);
  changeSanity(ctx, SANITY.page);
  const quest = findQuest(ctx, 'main:line');
  if (!quest) return;
  setStepProgress(ctx, quest, 'pages', found + 1);
  pointToNextPage(ctx);
}

/** Marks where the nearest unfound page is, one at a time. */
export function pointToNextPage(ctx: SimContext): void {
  const quest = findQuest(ctx, 'main:line');
  if (quest?.status !== 'active') return;
  const next = unfoundPages(ctx).sort((a, b) => distance(a.tile, ctx.state.player.tile) - distance(b.tile, ctx.state.player.tile))[0];
  if (!next || quest.markerSiteId === next.siteId) return;
  quest.markerSiteId = next.siteId;
  const slots = { site: siteName(siteById(ctx, next.siteId)) };
  writeJournal(ctx, 'lore', fill(PAGE_LEAD.title, slots), fill(PAGE_LEAD.text, slots));
  revealSite(ctx, next.siteId);
}

function unfoundPages(ctx: SimContext): ContainerSpot[] {
  return allContainers(ctx).filter((container) => !ctx.state.interactables[container.id]?.opened
    && (container.guaranteed.some((stack) => stack.item === 'journal_page')
      || (flagText(ctx.state, flagFor.stowed(container.id)) ?? '').includes('journal_page:')));
}
