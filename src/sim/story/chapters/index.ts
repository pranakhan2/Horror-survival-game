/**
 * The four chapters of Act II. Any order will do: the story suggests one at a time,
 * and coming upon another's ground opens that one too. Each ends with a piece of the
 * seal in hand, and gives up one sign of the stone circle on the way.
 */
import { CHAPTER_IDS, ChapterId, EARLY_PIECE, NOBODY_LEFT_TO_ASK, PERSON_JOURNAL, PLANK_LINES } from '../../../content/text/chapterText';
import type { SimContext } from '../../context';
import { countItem } from '../../inventory';
import { findSurvivor } from '../../queries';
import type { QuestState } from '../../types';
import { showCard } from '../cards';
import { changeTrust, countOwned, revealSite, takeFromPack, takeFromPackAndStash } from '../effects';
import { flagFor, flagNumber, flagSet } from '../flags';
import { writeJournal } from '../journal';
import { capitalise, fill } from '../phrases';
import { isAtSite } from '../places';
import { changeQuestLines, currentObjective, currentStepId, questTrack, redirectStep, setStepProgress, settleQuest, startQuest } from '../quests/engine';
import { storyQuest } from '../quests/storyQuest';
import { learnRuneClue } from '../runes';
import { carryOut } from '../scenes/effects';
import { putHalvesTogether } from '../truth/splitEvidence';
import { COMPANY_TRUST, PLANK_WOOD } from '../tuning';
import { openEarnedDoors } from './doors';
import { meetGuardian } from './guardians';
import { ChapterLayout, Ground, chapterLayouts, layoutOf, radioGround } from './layout';
import { chapterQuest, chapterTemplate } from './progress';
import { chapterSlots, chapterSteps, siteOfPerson } from './steps';
import { personFor, settlePerson, tellingOf } from './telling';

export { chapterQuest, chapterTemplate } from './progress';

/** Which sign of the ring each chapter gives up; the desk gives the first. */
export const RING_CLUE: Record<ChapterId, number> = { light: 1, chapel: 2, wreck: 3, marsh: 4 };

export type ChapterStatus = 'untouched' | 'started' | 'completed';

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
  beginOnGround(ctx, layout);
}

/** Starts the quest that carries a telling, wherever it is told. */
export function beginOnGround(ctx: SimContext, ground: Ground): void {
  settlePerson(ctx, ground);
  const telling = tellingOf(ctx, ground.id);
  const slots = chapterSlots(ctx, ground);
  startQuest(ctx, {
    ...storyQuest(chapterTemplate(ground.id), {
      title: capitalise(fill(telling.title, slots)), description: fill(telling.description, slots), done: fill(telling.closed, slots),
      steps: chapterSteps(ctx, ground),
    }),
    begin: (context, quest) => { if (telling.guardian) context.state.flags[flagFor.guardianAwaited(quest.id)] = true; },
  });
  revealSite(ctx, ground.place.id);
  revealSite(ctx, ground.pieceSite.id);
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
    passOverTheLost(ctx, quest);
    keepUpWithWhoIsAsked(ctx, layout, quest);
    settleAccounts(ctx, quest);
    openEarnedDoors(ctx, layout, quest);
    noteCompany(ctx, layout);
    meetGuardian(ctx, layout, quest);
  }
  const mast = radioGround(ctx.island);
  const quest = chapterQuest(ctx, mast.id);
  if (quest?.status === 'active') {
    passOverTheLost(ctx, quest);
    keepUpWithWhoIsAsked(ctx, mast, quest);
    openEarnedDoors(ctx, mast, quest);
  }
  if (!ctx.state.combat) putHalvesTogether(ctx);
}

/** Whoever was to be asked may have left the island, or worse, since the chapter began. It goes on without them. */
function passOverTheLost(ctx: SimContext, quest: QuestState): void {
  const step = currentObjective(quest);
  const stepId = currentStepId(ctx, quest);
  if (step?.kind !== 'talk_to' || !stepId) return;
  const person = findSurvivor(ctx.state, step.targetId ?? -1);
  if (person && person.status !== 'dead' && person.tile.x >= 0) return;
  ctx.events.emit('log', { text: NOBODY_LEFT_TO_ASK, tone: 'eerie' });
  setStepProgress(ctx, quest, stepId, step.count);
}

/** Whoever is to be asked may have moved, most often to the house, since the chapter began. The journal and the map keep up. */
function keepUpWithWhoIsAsked(ctx: SimContext, ground: Ground, quest: QuestState): void {
  const step = currentObjective(quest);
  const stepId = currentStepId(ctx, quest);
  const person = step?.kind === 'talk_to' ? findSurvivor(ctx.state, step.targetId ?? -1) : undefined;
  // For somebody lost there is a search of its own, which says where to look.
  if (!step || !stepId || !person || person.status === 'missing') return;
  const siteId = siteOfPerson(ctx, person);
  if (questTrack(ctx, quest).find(({ id }) => id === stepId)?.siteId === siteId) return;
  const rewritten = chapterSteps(ctx, ground).find(({ id }) => id === stepId);
  if (rewritten) redirectStep(ctx, quest, stepId, siteId, rewritten.objective.description);
}

/** The person the chapter belongs to has something to say if the player brings them to the place. */
function noteCompany(ctx: SimContext, layout: ChapterLayout): void {
  const { company } = tellingOf(ctx, layout.id);
  const flag = `chapterCompany:${layout.id}`;
  const person = personFor(ctx, layout);
  if (!company || flagSet(ctx.state, flag) || !person || ctx.state.player.followerId !== person.id || !isAtSite(ctx, layout.place.id)) return;
  ctx.state.flags[flag] = true;
  const slots = chapterSlots(ctx, layout);
  changeTrust(person, COMPANY_TRUST);
  writeJournal(ctx, 'person', fill(company.title, slots), fill(company.text, slots));
  showCard(ctx, `company:${layout.id}`, company, slots);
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
  for (const layout of [...chapterLayouts(ctx.island), radioGround(ctx.island)]) {
    const quest = chapterQuest(ctx, layout.id);
    const step = quest?.status === 'active' ? currentObjective(quest) : undefined;
    if (!quest || step?.kind !== 'talk_to' || step.targetId !== survivorId) continue;
    const telling = tellingOf(ctx, layout.id);
    const asked = telling.steps.find(({ id }) => id === currentStepId(ctx, quest));
    const spoken = fill((asked?.do === 'ask' ? asked.spoken : undefined) ?? telling.spoken, chapterSlots(ctx, layout));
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
  if (quest?.status !== 'active') return;
  if (currentStepId(ctx, quest) === 'piece') {
    writeJournal(ctx, 'quest', quest.title, fill(tellingOf(ctx, layout.id).done, chapterSlots(ctx, layout)));
    return;
  }
  changeQuestLines(ctx, quest, { done: fill(EARLY_PIECE, chapterSlots(ctx, layout)) });
  settleQuest(ctx, quest);
}

/** What follows when a chapter closes. */
export function onChapterCompleted(ctx: SimContext, quest: QuestState): void {
  const id = CHAPTER_IDS.find((candidate) => chapterTemplate(candidate) === quest.templateId);
  if (!id) return;
  learnRuneClue(ctx, RING_CLUE[id]);
  carryOut(ctx, tellingOf(ctx, id).aftermath);
  suggestNextChapter(ctx);
}
