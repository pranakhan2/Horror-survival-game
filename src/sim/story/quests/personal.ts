/**
 * Everybody's own story. The first three favours a person asks belong together, and
 * the last of them brings out what they did on the night of the ceremony.
 */
import { PERSONAL_JOURNAL_TITLE, PERSONAL_STORIES, PersonalStage, TRUTH_AND_NOTICE } from '../../../content/text/personalText';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import type { QuestState, SurvivorState } from '../../types';
import { changeTrust } from '../effects';
import { FLAGS, flagFor, flagNumber, flagSet } from '../flags';
import { writeJournal } from '../journal';
import { fill, personSlots, worldSlots } from '../phrases';
import { partOf } from '../scenes/sceneSlots';
import { isNoticeSender } from '../survivors';
import { PERSONAL_STORY_TRUST } from '../tuning';
import { changeQuestLines, questLines } from './engine';

/** The part of their story someone has come to, or null once it has all been told. */
export function personalStage(ctx: SimContext, survivor: SurvivorState): PersonalStage | null {
  // Somebody with a part to play has a story already, told in scenes.
  if (partOf(ctx, survivor.id)) return null;
  return PERSONAL_STORIES[survivor.profession].stages[flagNumber(ctx.state, flagFor.personalStage(survivor.id))] ?? null;
}

/** Remembers that a favour is part of its giver's story. */
export function markPersonal(ctx: SimContext, quest: QuestState): void {
  if (quest.giverSurvivorId !== null) ctx.state.flags[flagFor.personalQuest(quest.id)] = quest.giverSurvivorId;
}

/** A favour has been done: if it belonged to someone's story, the story moves on. */
export function advancePersonalStory(ctx: SimContext, quest: QuestState): void {
  const flag = flagFor.personalQuest(quest.id);
  const survivor = findSurvivor(ctx.state, flagNumber(ctx.state, flag, -1));
  delete ctx.state.flags[flag];
  if (!survivor) return;
  const done = flagNumber(ctx.state, flagFor.personalStage(survivor.id)) + 1;
  ctx.state.flags[flagFor.personalStage(survivor.id)] = done;
  if (done === PERSONAL_STORIES[survivor.profession].stages.length) tellTheTruth(ctx, quest, survivor);
}

/** The whole of it, said along with the thanks and written down afterwards. */
function tellTheTruth(ctx: SimContext, quest: QuestState, survivor: SurvivorState): void {
  const { truth, journal } = PERSONAL_STORIES[survivor.profession];
  const slots = { ...worldSlots(ctx), ...personSlots(survivor) };
  const spoken = [questLines(ctx, quest).thanks, fill(truth, slots)];
  if (isNoticeSender(ctx, survivor) && !flagSet(ctx.state, FLAGS.noticeConfessed)) {
    ctx.state.flags[FLAGS.noticeConfessed] = true;
    spoken.push(TRUTH_AND_NOTICE);
  }
  changeQuestLines(ctx, quest, { thanks: spoken.join(' ') });
  changeTrust(survivor, PERSONAL_STORY_TRUST);
  writeJournal(ctx, 'person', fill(PERSONAL_JOURNAL_TITLE, slots), fill(journal, slots));
}
