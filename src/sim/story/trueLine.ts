/** The corrected line of the hymn: three loose pages of the uncle's diary, a part of the words on each. */
import { EXTRA_PAGE, LINE_QUEST, PAGE_LEAD, UNCLE_PAGES } from '../../content/text/storyText';
import type { SimContext } from '../context';
import type { ContainerSpot } from '../../world/types';
import { distance } from '../../core/grid';
import type { ItemStore } from '../events';
import { countItem } from '../inventory';
import { announce, changeSanity, revealSite } from './effects';
import { FLAGS, flagFor, flagNumber, flagText } from './flags';
import { writeJournal } from './journal';
import { fill, siteName, worldSlots } from './phrases';
import { allContainers, siteById } from './places';
import { findQuest, objective, redirectStep, setStepProgress, startQuest } from './quests/engine';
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

// ---------------------------------------------------------------------------
// Telling a new page from one that was put down and picked up again
// ---------------------------------------------------------------------------

/** Where the story remembers how many pages, already read, the player has left in a store. */
function pagesLeftFlag(store: ItemStore): string {
  return store === 'stash' ? FLAGS.pagesShelved : flagFor.pagesLeftIn(store);
}

/** Remembers pages that the player has put away. Those given up for good need no remembering. */
export function putPagesAway(ctx: SimContext, quantity: number, store: ItemStore | undefined): void {
  if (store === undefined) return;
  const flag = pagesLeftFlag(store);
  ctx.state.flags[flag] = flagNumber(ctx.state, flag) + quantity;
}

/** Pages have come into the pack. Only those he has not held before have anything new to say. */
export function takeUpPages(ctx: SimContext, quantity: number, store: ItemStore | undefined): void {
  let readBefore = 0;
  if (store !== undefined) {
    const flag = pagesLeftFlag(store);
    const left = flagNumber(ctx.state, flag);
    readBefore = Math.min(left, quantity);
    ctx.state.flags[flag] = left - readBefore;
  }
  for (let i = readBefore; i < quantity; i++) readUnclePage(ctx);
}

/** A loose page has come to hand: the next part of the line. */
function readUnclePage(ctx: SimContext): void {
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

/** Marks where the nearest unfound page is, one at a time, and says so in the quests that want it. */
export function pointToNextPage(ctx: SimContext): void {
  const quest = findQuest(ctx, 'main:line');
  if (quest?.status !== 'active') return;
  const next = unfoundPages(ctx).sort((a, b) => distance(a.tile, ctx.state.player.tile) - distance(b.tile, ctx.state.player.tile))[0];
  if (!next || quest.markerSiteId === next.siteId) return;
  const slots = { site: siteName(siteById(ctx, next.siteId)) };
  for (const templateId of ['main:line', 'main:seal']) {
    const wanting = findQuest(ctx, templateId);
    if (wanting) redirectStep(ctx, wanting, 'pages', next.siteId, fill(LINE_QUEST.nextPage, slots));
  }
  writeJournal(ctx, 'lore', fill(PAGE_LEAD.title, slots), fill(PAGE_LEAD.text, slots));
  revealSite(ctx, next.siteId);
}

function unfoundPages(ctx: SimContext): ContainerSpot[] {
  return allContainers(ctx).filter((container) => {
    const progress = ctx.state.interactables[container.id];
    if (progress?.opened) return countItem(progress.contents ?? [], 'journal_page') > flagNumber(ctx.state, pagesLeftFlag(container.id));
    return container.guaranteed.some((stack) => stack.item === 'journal_page')
      || (flagText(ctx.state, flagFor.stowed(container.id)) ?? '').includes('journal_page:');
  });
}
