/**
 * The four chapters of Act II. Any order will do: the story suggests one at a time,
 * and coming upon another's ground opens that one too. Each ends with a piece of the
 * seal in hand, and gives up one sign of the stone circle on the way.
 */
import { CHAPTER_TEXT, CHAPTER_IDS, ChapterId, EARLY_PIECE, NOBODY_TO_ASK, PERSON_JOURNAL, PLANK_LINES } from '../../../content/text/chapterText';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import type { QuestState } from '../../types';
import { countOwned, revealSite, takeFromPack, takeFromPackAndStash } from '../effects';
import { flagFor, flagNumber } from '../flags';
import { writeJournal } from '../journal';
import { capitalise, fill, firstName } from '../phrases';
import { isAtSite } from '../places';
import { changeQuestLines, currentObjective, currentStepId, findQuest, questTrack, settleQuest, startQuest } from '../quests/engine';
import { storyQuest } from '../quests/storyQuest';
import { learnRuneClue } from '../runes';
import { PLANK_WOOD } from '../tuning';
import { ChapterLayout, chapterLayouts, layoutOf } from './layout';
import { rouseGuardian } from './guardians';
import { chapterSlots, chapterSteps, personFor } from './steps';

/** Which sign of the ring each chapter gives up; the desk gives the first. */
export const RING_CLUE: Record<ChapterId, number> = { light: 1, chapel: 2, wreck: 3, marsh: 4 };

export type ChapterStatus = 'untouched' | 'started' | 'completed';

export const chapterTemplate = (id: ChapterId): string => `chapter:${id}`;

export function chapterQuest(ctx: SimContext, id: ChapterId): QuestState | undefined {
  return findQuest(ctx, chapterTemplate(id));
}

/** How far a chapter has got. One whose piece was taken before it was begun counts as completed. */
export function chapterStatus(ctx: SimContext, layout: ChapterLayout): ChapterStatus {
  const quest = chapterQuest(ctx, layout.id);
  if (quest) return quest.status === 'active' ? 'started' : 'completed';
  // The lamp is worth lighting whether or not there is anything left to find beside it.
  return isPieceTaken(ctx, layout) && layout.id !== 'light' ? 'completed' : 'untouched';
}

function isPieceTaken(ctx: SimContext, layout: ChapterLayout): boolean {
  return ctx.state.interactables[layout.piece.id]?.opened === true;
}

/** Begins a chapter, if it is there to be begun. */
export function startChapter(ctx: SimContext, id: ChapterId): void {
  const layout = layoutOf(ctx.island, id);
  if (!layout || ctx.state.storyteller.mainStoryStage !== 'gathering' || chapterStatus(ctx, layout) !== 'untouched') return;
  const text = CHAPTER_TEXT[id];
  const person = personFor(ctx, layout);
  const slots = { ...chapterSlots(ctx, layout), person: person ? firstName(person) : NOBODY_TO_ASK };
  startQuest(ctx, {
    ...storyQuest(chapterTemplate(id), {
      title: capitalise(fill(text.title, slots)), description: fill(text.description, slots), done: fill(text.done, slots),
      steps: chapterSteps(ctx, layout),
    }),
    begin: (context, quest) => { context.state.flags[flagFor.guardianAwaited(quest.id)] = true; },
  });
  revealSite(ctx, layout.place.id);
  revealSite(ctx, layout.pieceSite.id);
}

/** Begins the next chapter in the suggested order, unless one is already under way. */
export function suggestNextChapter(ctx: SimContext): void {
  const layouts = chapterLayouts(ctx.island);
  if (layouts.some((layout) => chapterStatus(ctx, layout) === 'started')) return;
  const next = CHAPTER_IDS.find((id) => layouts.some((layout) => layout.id === id && chapterStatus(ctx, layout) === 'untouched'));
  if (next) startChapter(ctx, next);
}

/** Looks in on the chapters: opens one whose ground the player has come upon, brings out guardians, and pays for what has been made. */
export function tendChapters(ctx: SimContext): void {
  for (const layout of chapterLayouts(ctx.island)) {
    if (isAtSite(ctx, layout.place.id) || isAtSite(ctx, layout.pieceSite.id)) startChapter(ctx, layout.id);
    const quest = chapterQuest(ctx, layout.id);
    if (quest?.status !== 'active') continue;
    settleAccounts(ctx, quest);
    rouseGuardian(ctx, layout, quest);
  }
}

/** Takes the wood when the plank is made, and the rope when it is used, once each. */
function settleAccounts(ctx: SimContext, quest: QuestState): void {
  const isDone = (id: string): boolean => {
    const index = questTrack(ctx, quest).findIndex((step) => step.id === id);
    return quest.objectives[index]?.done ?? false;
  };
  const paid = `chapterPaid:${quest.id}`;
  const say = (text: string): void => ctx.events.emit('log', { text, tone: 'good' });
  // Remembered before anything is taken, because taking it refreshes the quests and leads back here.
  if (flagNumber(ctx.state, paid) < 1 && isDone('plank')) {
    ctx.state.flags[paid] = 1;
    takeFromPackAndStash(ctx, [{ item: 'scrap_wood', quantity: Math.min(PLANK_WOOD, countOwned(ctx, 'scrap_wood')) }]);
    say(PLANK_LINES.built);
  }
  if (flagNumber(ctx.state, paid) < 2 && isDone('board')) {
    ctx.state.flags[paid] = 2;
    if (countItem(ctx.state.player.inventory, 'rope') > 0) takeFromPack(ctx, [{ item: 'rope', quantity: 1 }]);
    say(PLANK_LINES.used);
  }
}

/** What the person who belongs to a chapter has to say about it, if the player has come to ask. Written down as it is told. */
export function hearTestimony(ctx: SimContext, survivorId: number): string | null {
  const told: string[] = [];
  for (const layout of chapterLayouts(ctx.island)) {
    const quest = chapterQuest(ctx, layout.id);
    const step = quest?.status === 'active' ? currentObjective(quest) : undefined;
    if (!quest || step?.kind !== 'talk_to' || step.targetId !== survivorId) continue;
    const spoken = fill(CHAPTER_TEXT[layout.id].spoken, chapterSlots(ctx, layout));
    const name = ctx.state.survivors.find((s) => s.id === survivorId)!.name;
    writeJournal(ctx, 'lore', quest.title, fill(PERSON_JOURNAL, { name, spoken }));
    told.push(spoken);
  }
  return told.length > 0 ? told.join(' ') : null;
}

/** The place where a piece lay has been opened. If the chapter had further to go, it is brought up to date. */
export function onPieceUncovered(ctx: SimContext, interactableId: number): void {
  const layout = chapterLayouts(ctx.island).find(({ piece }) => piece.id === interactableId);
  if (!layout) return;
  // However the piece was come by, the sign belonging to the place must not be lost with it.
  learnRuneClue(ctx, RING_CLUE[layout.id]);
  const quest = chapterQuest(ctx, layout.id);
  if (quest?.status !== 'active' || currentStepId(ctx, quest) === 'piece') return;
  if (layout.id === 'light') return skipToTheLamp(ctx, quest);
  changeQuestLines(ctx, quest, { done: fill(EARLY_PIECE, chapterSlots(ctx, layout)) });
  settleQuest(ctx, quest);
}

/** With the lighthouse's piece in hand there is still the lamp to light, but nothing left to read or ask. */
function skipToTheLamp(ctx: SimContext, quest: QuestState): void {
  const unneeded = ['person', 'key', 'first_note', 'second_note', 'third_note', 'fourth_note'];
  questTrack(ctx, quest).forEach(({ id }, index) => {
    if (unneeded.includes(id)) Object.assign(quest.objectives[index]!, { hidden: false, done: true });
  });
}

/** What follows when a chapter closes. */
export function onChapterCompleted(ctx: SimContext, quest: QuestState): void {
  const id = CHAPTER_IDS.find((candidate) => chapterTemplate(candidate) === quest.templateId);
  if (!id) return;
  learnRuneClue(ctx, RING_CLUE[id]);
  suggestNextChapter(ctx);
}
