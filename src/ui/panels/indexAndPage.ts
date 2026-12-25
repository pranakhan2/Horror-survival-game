/**
 * The journal's reading layout: a list of entries on one side and the chosen one
 * on the other. On narrow screens the page covers the list, with a way back.
 */
import { element, fillWith } from '../dom';
import { button } from '../widgets/button';
import { fillWithCue } from '../widgets/moreBelow';

export interface IndexEntry {
  key: string;
  title: string;
  subtitle?: string;
  isUnread?: boolean;
  /** Finished matters are set in quieter type. */
  isFaded?: boolean;
  createPage: () => HTMLElement;
}

export interface IndexGroup {
  heading?: string;
  entries: IndexEntry[];
}

export interface IndexAndPageOptions {
  groups: readonly IndexGroup[];
  emptyText: string;
  /** Entry to show first; otherwise the first in the list. */
  selectedKey?: string;
  onRead: (key: string) => void;
}

export function indexAndPage({ groups, emptyText, selectedKey, onRead }: IndexAndPageOptions): HTMLElement {
  const entries = groups.flatMap((group) => group.entries);
  if (entries.length === 0) return element('p', { class: 'hint reading__empty', text: emptyText });

  const index = element('nav', { class: 'reading__index scroll' });
  const page = element('article', { class: 'reading__page scroll' });
  const written = element('div');
  fillWithCue(page, written);
  const container = element('div', { class: 'reading' }, index, page);
  const read = new Set<string>();

  const open = (entry: IndexEntry, isChosenByPlayer: boolean): void => {
    read.add(entry.key);
    onRead(entry.key);
    fillWith(written, button({ label: 'All entries', icon: 'back', kind: 'quiet', class: 'reading__back', onPress: () => container.classList.remove('is-page-open') }), entry.createPage());
    page.scrollTop = 0;
    if (isChosenByPlayer) container.classList.add('is-page-open');
    drawIndex(entry.key);
  };

  const drawIndex = (openKey: string): void => {
    const { scrollTop } = index;
    fillWith(index, ...groups.filter((group) => group.entries.length > 0).flatMap((group) => [
      group.heading !== undefined && element('h3', { class: 'reading__group', text: group.heading }),
      ...group.entries.map((entry) => element('button', {
        class: `reading__entry${entry.key === openKey ? ' is-selected' : ''}${entry.isFaded ? ' is-faded' : ''}`,
        attributes: { type: 'button' }, onClick: () => open(entry, true),
      },
      element('span', { class: 'reading__title', text: entry.title }),
      entry.subtitle && element('span', { class: 'reading__subtitle', text: entry.subtitle }),
      entry.isUnread && !read.has(entry.key) && element('span', { class: 'news-tag', text: 'New' }))),
    ]));
    index.scrollTop = scrollTop;
  };

  const requested = entries.find((entry) => entry.key === selectedKey);
  open(requested ?? entries[0]!, requested !== undefined);
  return container;
}
