/**
 * The choices made in the chapters are not over when they are made. Once a chapter has closed they come back, on one morning
 * or another, and the one that closed it has a line in the last pages.
 */
import { AFTERWORDS, LONG_AFTERWARDS } from '../../../content/story/chapters/afterwards';
import type { ChapterVariant } from '../../../content/story/chapters/variantTypes';
import type { SimContext } from '../../context';
import { flagSet } from '../flags';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { carryOut } from '../scenes/effects';
import { hasMark } from '../scenes/marks';
import { isAbout } from '../scenes/sceneSlots';
import { asksOf, otherPersonFor } from './asked';
import { Ground, chapterLayouts, radioGround } from './layout';
import { chapterQuest } from './progress';
import { chapterSlots } from './steps';
import { tellingOf } from './telling';

/** How many of these come back on any one morning. There are other things to read. */
const MOST_IN_A_MORNING = 2;

const toldFlag = (mark: string): string => `afterword:${mark}`;

/** The marks that a telling's choices may leave, in the order in which they are made. */
export function marksLeftBy({ steps, guardian }: ChapterVariant): string[] {
  const answers = [...steps.flatMap((step) => (step.do === 'examine' ? step.answers ?? [] : [])), ...(guardian?.answers ?? [])];
  return answers.flatMap(({ effects }) => (effects ?? []).flatMap((effect) => (effect.does === 'mark' ? [effect.mark] : [])));
}

/** Lets a couple of old choices come back, on a morning, from chapters that are done with. */
export function seeWhatCameOfIt(ctx: SimContext): void {
  const closed = [...chapterLayouts(ctx.island), radioGround(ctx.island)].filter(({ id }) => chapterQuest(ctx, id)?.status === 'completed');
  const waiting = closed.flatMap((ground) => marksLeftBy(tellingOf(ctx, ground.id))
    .filter((mark) => AFTERWORDS[mark] && hasMark(ctx, mark) && !flagSet(ctx.state, toldFlag(mark)) && isStillAbout(ctx, ground, AFTERWORDS[mark].about))
    .map((mark) => ({ ground, mark })));
  for (const { ground, mark } of waiting.slice(0, MOST_IN_A_MORNING)) {
    ctx.state.flags[toldFlag(mark)] = true;
    const { title, text, effects } = AFTERWORDS[mark]!;
    writeJournal(ctx, 'event', title, fill(text, chapterSlots(ctx, ground)));
    if (effects) carryOut(ctx, effects);
  }
}

function isStillAbout(ctx: SimContext, ground: Ground, stepId: string | undefined): boolean {
  const step = asksOf(ctx, ground.id).find(({ id }) => id === stepId);
  if (!step) return stepId === undefined;
  const person = otherPersonFor(ctx, ground, step);
  return person !== undefined && isAbout(person);
}

/** What the last choice of each chapter had come to, for the end of the story. */
export function longAfterwards(ctx: SimContext): string[] {
  return chapterLayouts(ctx.island).flatMap(({ id }) => {
    const mark = marksLeftBy(tellingOf(ctx, id)).find((candidate) => LONG_AFTERWARDS[candidate] !== undefined && hasMark(ctx, candidate));
    return mark ? [LONG_AFTERWARDS[mark]!] : [];
  });
}
