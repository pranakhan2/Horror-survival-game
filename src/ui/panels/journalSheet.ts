/** The journal: quests, things read, people met, creatures seen, and any pages the story adds. This is where the story is kept. */
import type { JournalEntry, QuestObjective, QuestState, SurvivorState } from '../../sim/types';
import { ITEMS } from '../../content/items';
import { element, fillWith, paragraphs } from '../dom';
import { icon } from '../icons';
import { createMapSheet } from '../map/mapSheet';
import type { OpenStep } from '../../sim/story';
import { andMore } from '../openSteps';
import { isLongQuest, knownMovements } from '../questMovements';
import type { JournalMark, StoryJournalEntry, StoryJournalTab } from '../storyPort';
import type { UiContext } from '../uiContext';
import { tabRow } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { PROFESSION_NAMES, STATUS_NAMES, dayAndTime, stackInWords, trustInWords } from '../wording';
import { type IndexEntry, type IndexGroup, indexAndPage } from './indexAndPage';

type UsualTab = 'quests' | 'pages' | 'people' | 'bestiary';
/** One of the usual tabs, or the id of one that the story has added. */
export type JournalTab = UsualTab | `story:${string}`;

const ENTRY_KINDS: Record<Exclude<UsualTab, 'quests'>, readonly JournalEntry['kind'][]> = {
  pages: ['lore', 'event', 'quest'], people: ['person'], bestiary: ['bestiary'],
};
const EMPTY_TEXTS: Record<UsualTab, string> = {
  quests: 'Nothing is asked of you. It does not feel like peace.',
  pages: 'No pages yet.',
  people: 'You have met no one here. You have the impression that some of them have met you.',
  bestiary: 'Nothing you would care to draw.',
};

export function journalEntryKey(entry: JournalEntry): string {
  return `entry:${entry.id}`;
}

/** Whether anything in the journal has not been looked at. */
export function hasUnreadEntries(ui: Pick<UiContext, 'game' | 'readingMarks' | 'story'>): boolean {
  const storyTabs = ui.story.journalTabs();
  return ui.game.state.journal.some((entry) => ui.readingMarks.isUnread(journalEntryKey(entry)) && !isReplaced(entry, storyTabs))
    || storyTabs.some((tab) => hasUnreadStoryEntries(ui, tab));
}

/** Whether a tab of the story's own shows this entry better. */
function isReplaced(entry: JournalEntry, storyTabs: Iterable<StoryJournalTab>): boolean {
  return [...storyTabs].some(({ replacesEntryId }) => replacesEntryId === entry.id);
}

export function createJournalSheet(ui: UiContext, firstTab: JournalTab = 'quests', selectedKey?: string): Sheet {
  const { state } = ui.game;
  const toolbar = element('div', { class: 'sheet__toolbar' });
  const body = element('div', { class: 'sheet__body' });
  const storyTabs = new Map(ui.story.journalTabs().map((storyTab) => [`story:${storyTab.id}` as const, storyTab]));
  let tab = firstTab;

  const entriesFor = (which: Exclude<UsualTab, 'quests'>): JournalEntry[] =>
    state.journal.filter((entry) => ENTRY_KINDS[which].includes(entry.kind) && !isReplaced(entry, storyTabs.values())).reverse();
  const hasNews = (which: Exclude<UsualTab, 'quests'>): boolean =>
    entriesFor(which).some((entry) => ui.readingMarks.isUnread(journalEntryKey(entry)));

  const createTabs = (): HTMLElement => tabRow<JournalTab>([
    { id: 'quests', label: 'Quests' }, { id: 'pages', label: 'Notes & Lore', hasNews: hasNews('pages') },
    { id: 'people', label: 'People', hasNews: hasNews('people') }, { id: 'bestiary', label: 'Bestiary', hasNews: hasNews('bestiary') },
    ...[...storyTabs].map(([id, storyTab]) => ({ id, label: storyTab.label, hasNews: hasUnreadStoryEntries(ui, storyTab) })),
  ], tab, (id) => { tab = id; drawPage(); });
  const drawTabs = (): void => {
    fillWith(toolbar, createTabs());
    // On a phone the row is longer than the screen, and drawing it again would put it back to the start.
    toolbar.querySelector('.tab.is-selected')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  };

  const entryToIndex = (entry: JournalEntry): IndexEntry => ({
    key: journalEntryKey(entry), title: entry.title, subtitle: dayAndTime(entry.minute),
    isUnread: ui.readingMarks.isUnread(journalEntryKey(entry)), createPage: () => entryPage(entry),
  });

  const groupsFor = (which: UsualTab): IndexGroup[] => {
    if (which === 'quests') return questGroups(ui);
    const written = entriesFor(which).map(entryToIndex);
    if (which !== 'people') return [{ entries: written }];
    const met = state.survivors.filter((survivor) => survivor.status !== 'stranger');
    return [
      { heading: 'Known to you', entries: met.map((survivor) => personEntry(ui, survivor)) },
      { heading: 'Written down', entries: written },
    ];
  };

  const drawPage = (): void => {
    const storyTab = isStoryTab(tab) ? storyTabs.get(tab) : undefined;
    const usualTab = isStoryTab(tab) ? 'quests' : tab;
    fillWith(body, indexAndPage({
      groups: storyTab ? storyGroups(ui, storyTab) : groupsFor(usualTab), emptyText: storyTab?.emptyText ?? EMPTY_TEXTS[usualTab], selectedKey,
      onRead: (key) => { ui.readingMarks.markRead(key); drawTabs(); },
    }));
    drawTabs();
  };

  drawPage();
  return { id: 'journal', title: 'Journal', className: 'sheet--wide sheet--paper', toolbar, body };
}

function isStoryTab(tab: JournalTab): tab is `story:${string}` {
  return tab.startsWith('story:');
}

function storyEntryKey(tab: StoryJournalTab, entry: StoryJournalEntry): string {
  return `story:${tab.id}:${entry.key}`;
}

function hasUnreadStoryEntries(ui: Pick<UiContext, 'readingMarks'>, tab: StoryJournalTab): boolean {
  return tab.groups.some(({ entries }) => entries.some((entry) => ui.readingMarks.isUnread(storyEntryKey(tab, entry))));
}

function storyGroups(ui: UiContext, tab: StoryJournalTab): IndexGroup[] {
  return tab.groups.map(({ heading, entries }) => ({
    heading,
    entries: entries.map((entry) => ({
      key: storyEntryKey(tab, entry), title: entry.title, subtitle: entry.subtitle, isFaded: entry.isFaded,
      isUnread: ui.readingMarks.isUnread(storyEntryKey(tab, entry)),
      createPage: () => storyPage(ui, entry),
    })),
  }));
}

/** Reading the page is reading its evidence, so each piece is flagged as new this once. */
function storyPage(ui: UiContext, { title, subtitle, text, mark, evidence = [] }: StoryJournalEntry): HTMLElement {
  const lines = evidence.map((piece) => {
    const isNew = ui.readingMarks.isUnread(piece.key);
    ui.readingMarks.markRead(piece.key);
    return element('li', { class: `evidence${piece.mark ? ` evidence--${piece.mark.tone}` : ''}` },
      element('h4', {}, element('span', { text: piece.title }), isNew && element('span', { class: 'news-tag', text: 'New' })),
      element('p', { text: piece.text }),
      piece.mark && markLine(piece.mark));
  });
  return element('div', { class: 'page' },
    subtitle !== undefined && element('p', { class: 'page__question', text: subtitle }),
    element('h2', { class: 'page__title', text: title }),
    mark && markLine(mark),
    text !== '' && paragraphs(text),
    lines.length > 0 && element('h3', { class: 'page__heading', text: 'What this rests on' }),
    lines.length > 0 && element('ul', { class: 'evidence-list' }, ...lines));
}

const MARK_ICONS = { confirmed: 'tick', disproved: 'close', open: null } as const;

function markLine({ label, tone }: JournalMark): HTMLElement {
  const picture = MARK_ICONS[tone];
  return element('p', { class: `certainty certainty--${tone}` }, picture && icon(picture), element('span', { text: label }));
}

function entryPage(entry: JournalEntry): HTMLElement {
  return element('div', { class: 'page' },
    element('h2', { class: 'page__title', text: entry.title }),
    element('p', { class: 'page__date', text: dayAndTime(entry.minute) }), paragraphs(entry.text));
}

// ---------------------------------------------------------------------------
// Quests
// ---------------------------------------------------------------------------

function questGroups(ui: UiContext): IndexGroup[] {
  const newestFirst = [...ui.game.state.quests].reverse();
  const toEntry = (quest: QuestState): IndexEntry => ({
    key: `quest:${quest.id}`, title: quest.title, isFaded: quest.status !== 'active',
    subtitle: quest.status === 'active' ? nextStepInWords(ui.story.openSteps(quest)) : quest.status === 'completed' ? 'Done' : 'Lost',
    createPage: () => questPage(ui, quest),
  });
  const active = newestFirst.filter((quest) => quest.status === 'active');
  return [
    { heading: 'What must be done', entries: active.filter((quest) => quest.isMainStory).map(toEntry) },
    { heading: 'Your uncle\'s business', entries: active.filter((quest) => !quest.isMainStory && quest.giverSurvivorId === null).map(toEntry) },
    { heading: 'What was asked', entries: active.filter((quest) => !quest.isMainStory && quest.giverSurvivorId !== null).map(toEntry) },
    { heading: 'Behind you', entries: newestFirst.filter((quest) => quest.status !== 'active').map(toEntry) },
  ];
}

function questPage(ui: UiContext, quest: QuestState): HTMLElement {
  const { state } = ui.game;
  const giver = state.survivors.find((survivor) => survivor.id === quest.giverSurvivorId);
  const reward = quest.reward.items.map(stackInWords).join(', ');
  return element('div', { class: 'page' },
    element('h2', { class: 'page__title', text: quest.title }),
    giver && element('p', { class: 'page__date', text: `Asked by ${giver.name}` }),
    // With a long list to work through, the list is what he has come for.
    ...(isLongQuest(quest) ? [...longQuestSteps(ui, quest), paragraphs(quest.description)] : [paragraphs(quest.description), objectiveList(ui, quest, quest.objectives.filter(({ hidden }) => !hidden))]),
    quest.status === 'active' && quest.deadlineMinute !== null && element('p', { class: 'page__note', text: `Before ${dayAndTime(quest.deadlineMinute)}.` }),
    quest.status === 'active' && reward !== '' && element('p', { class: 'page__note', text: `Promised: ${reward}.` }),
    quest.status === 'failed' && element('p', { class: 'page__note', text: 'Too late, now.' }));
}

/** The nearest thing to be done, and how many others there are. */
function nextStepInWords(steps: readonly OpenStep[]): string | undefined {
  const [nearest] = steps;
  return nearest && [nearest.objective.description, andMore(steps.length - 1)].filter((part) => part !== '').join(' ');
}

/** Steps with a box to be ticked. One still to be done at some known place shows it on the map when it is tapped. */
function objectiveList(ui: UiContext, quest: QuestState, objectives: readonly QuestObjective[]): HTMLElement {
  const openSteps = ui.story.openSteps(quest);
  return element('ul', { class: 'objectives' }, ...objectives.map((objective) => {
    const { description, done, count, progress } = objective;
    const step = openSteps.find((open) => open.objective === objective);
    const content = [
      element('span', { class: 'objective__mark' }, done && icon('tick')),
      element('span', { class: 'objective__words', text: count > 1 ? `${description} (${Math.min(progress, count)} of ${count})` : description }),
    ];
    if (!step?.place) return element('li', { class: done ? 'objective is-done' : 'objective' }, ...content);
    return element('li', {}, element('button', {
      class: 'objective objective--open', attributes: { type: 'button' }, onClick: () => ui.panels.openSheet(createMapSheet(ui, step)),
    }, ...content, icon('map')));
  }));
}

/** What is to be done now, under the part of the chapter it belongs to, and everything already done folded away beneath. */
function longQuestSteps(ui: UiContext, quest: QuestState): (HTMLElement | false)[] {
  const movements = knownMovements(quest, ui.game.island);
  const now = movements.at(-1);
  const toDo = ui.story.openSteps(quest).map(({ objective }) => objective);
  const finished = movements.map(({ heading, objectives }) => ({ heading, objectives: objectives.filter(({ done }) => done) }))
    .filter(({ objectives }) => objectives.length > 0);
  const count = finished.reduce((total, { objectives }) => total + objectives.length, 0);
  return [
    toDo.length > 0 && now?.heading !== undefined && element('h3', { class: 'page__heading', text: now.heading }),
    toDo.length > 0 && element('p', { class: 'page__note', text: `${toDo.length > 1 ? 'In any order, the nearest first. ' : ''}Tap a step to see it on the map.` }),
    toDo.length > 0 && objectiveList(ui, quest, toDo),
    count > 0 && element('details', { class: 'finished-steps' },
      element('summary', { text: `${quest.status === 'active' ? 'Done so far' : 'What was done'}: ${count === 1 ? '1 step' : `${count} steps`}` }),
      ...finished.flatMap(({ heading, objectives }) => [heading !== undefined && element('h4', { text: heading }), objectiveList(ui, quest, objectives)])),
  ];
}

// ---------------------------------------------------------------------------
// People
// ---------------------------------------------------------------------------

function personEntry(ui: UiContext, survivor: SurvivorState): IndexEntry {
  const home = ui.game.island.sites[survivor.homeSiteId];
  const waiting = ui.story.waitingToSay(survivor.id);
  return {
    key: `person:${survivor.id}`, title: survivor.name, subtitle: [PROFESSION_NAMES[survivor.profession], ...waiting].join('. '), isFaded: survivor.status === 'dead',
    createPage: () => element('div', { class: 'page' },
      element('h2', { class: 'page__title', text: survivor.name }),
      element('p', { class: 'page__date', text: `${PROFESSION_NAMES[survivor.profession]}. ${survivor.traits.join(', ')}.` }),
      paragraphs(survivor.backstory),
      element('ul', { class: 'page__facts' },
        element('li', { text: STATUS_NAMES[survivor.status] }),
        survivor.status !== 'dead' && element('li', { text: trustInWords(survivor.trust) }),
        ...waiting.map((words) => element('li', { class: 'page__waiting', text: words })),
        home && ui.game.state.discoveredSites.includes(home.id) && element('li', { text: `Found at ${home.name}` }),
        survivor.weapon && element('li', { text: `Carries a ${ITEMS[survivor.weapon].name.toLowerCase()}` }))),
  };
}
