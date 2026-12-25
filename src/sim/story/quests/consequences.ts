/** What particular quests set in motion as they advance, succeed or fail. */
import { LIGHT_IN_WINDOW_SCARE } from '../../../content/text/questText';
import type { SimContext } from '../../context';
import { findSurvivor } from '../../queries';
import { spawnMonster } from '../../gameplay/monsters';
import type { QuestState } from '../../types';
import { announce, changeSanity } from '../effects';
import { onChapterCompleted } from '../chapters/index';
import { callMainland, startRadioQuest } from '../ferry';
import { startCellarQuest } from '../cellar';
import { cureIllness, patientOf, settleUntreatedIllness } from '../illness';
import { writeJournal } from '../journal';
import { startStudyQuest } from '../mainStory';
import { fill, siteName, worldSlots } from '../phrases';
import { pointToNextPage } from '../trueLine';
import { advancePersonalStory } from './personal';
import { boardWindows, houseOf } from './templates';
import { randomTileAround, siteById } from '../places';
import { onErrandCompleted } from '../scenes/roleScenes';
import { NOWHERE, joinHousehold, leaveHousehold } from '../survivors';
import { raiseTension } from '../tension';
import { SANITY, TENSION } from '../tuning';

function questWithId(ctx: SimContext, questId: number): QuestState | undefined {
  return ctx.state.quests.find((quest) => quest.id === questId);
}

export function onQuestAdvanced(ctx: SimContext, questId: number): void {
  const quest = questWithId(ctx, questId);
  if (quest?.templateId === 'light_in_window' && quest.objectives[0]!.done) scareAtTheWindow(ctx, quest);
}

/** The player has gone to see who is keeping the light. */
function scareAtTheWindow(ctx: SimContext, quest: QuestState): void {
  const beat = `light_in_window:${quest.id}`;
  const { history } = ctx.state.storyteller;
  if (history.includes(beat)) return;
  history.push(beat);
  const site = siteById(ctx, quest.objectives[0]!.targetId!);
  const text = fill(LIGHT_IN_WINDOW_SCARE.text, { ...worldSlots(ctx), site: siteName(site) });
  const behind = randomTileAround(ctx, ctx.rng, ctx.state.player.tile, { min: 5, max: 9 });
  if (behind) spawnMonster(ctx, 'whisperer', behind, { hallucination: true });
  changeSanity(ctx, SANITY.lightInWindow);
  raiseTension(ctx, TENSION.frighteningIncident);
  writeJournal(ctx, 'event', LIGHT_IN_WINDOW_SCARE.title, text);
  announce(ctx, 'light_in_window', LIGHT_IN_WINDOW_SCARE.title, text);
}

export function onQuestCompleted(ctx: SimContext, questId: number): void {
  const quest = questWithId(ctx, questId);
  if (!quest) return;
  if (quest.templateId === 'fetch_medicine') {
    const patient = findSurvivor(ctx.state, patientOf(quest));
    if (patient) cureIllness(ctx, patient);
  }
  if (quest.templateId === 'missing_resident') {
    const found = findSurvivor(ctx.state, quest.objectives[0]!.targetId!);
    if (found) joinHousehold(ctx, found);
  }
  if (quest.templateId === 'boards_for_windows') {
    const giver = findSurvivor(ctx.state, quest.giverSurvivorId ?? -1);
    const house = giver && houseOf(ctx, giver);
    if (house) boardWindows(ctx, house.id);
  }
  if (quest.templateId === 'escort') settleAtDestination(ctx, quest);
  if (quest.templateId === 'main:settle') startStudyQuest(ctx);
  if (quest.templateId.startsWith('chapter:')) {
    onChapterCompleted(ctx, quest);
    startCellarQuest(ctx);
    startRadioQuest(ctx);
    pointToNextPage(ctx);
  }
  if (quest.templateId === 'main:radio') callMainland(ctx);
  onErrandCompleted(ctx, quest);
  advancePersonalStory(ctx, quest);
}

/** Someone who has been walked where they wanted to go stops there. */
function settleAtDestination(ctx: SimContext, quest: QuestState): void {
  const person = findSurvivor(ctx.state, quest.giverSurvivorId ?? -1);
  if (!person || person.status !== 'follower') return;
  person.status = 'met';
  person.path = [];
  person.progress = 0;
  person.homeSiteId = quest.markerSiteId ?? person.homeSiteId;
  ctx.state.player.followerId = null;
}

export function onQuestFailed(ctx: SimContext, questId: number): void {
  const quest = questWithId(ctx, questId);
  if (!quest) return;
  if (quest.templateId === 'fetch_medicine') {
    const patient = findSurvivor(ctx.state, patientOf(quest));
    if (patient && patient.status !== 'dead') settleUntreatedIllness(ctx, patient);
  }
  if (quest.templateId === 'missing_resident') {
    const lost = findSurvivor(ctx.state, quest.objectives[0]!.targetId!);
    // Someone who has been seen but not spoken to has not been found, either.
    if (lost && lost.status !== 'dead') {
      leaveHousehold(ctx, lost, 'walked out into the fog');
      lost.tile = { ...NOWHERE };
    }
  }
}
