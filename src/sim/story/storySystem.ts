/**
 * Joins the story to the rest of the simulation: fills in its share of a new game,
 * listens for what the player does, and lets time work on everything else.
 */
import { BESTIARY } from '../../content/text/bestiaryText';
import type { SimContext, SimSystem } from '../context';
import { findMonster } from '../queries';
import { beginDay } from './base/dawn';
import { useDevice } from './devices';
import { revealStowedItems } from './effects';
import { onGameEnded } from './endings';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import {
  beginStory, checkFerry, checkFragments, enterFamilyHome, onFragmentAcquired, onRadioSetBuilt, setOutFromHouse, showOpening,
} from './mainStory';
import { endBreach, planTheNight, runDueAttack } from './nightAttack';
import { readNote, readUnclePage } from './notes';
import { fill, worldSlots } from './phrases';
import { onQuestAdvanced, onQuestCompleted, onQuestFailed } from './quests/consequences';
import { checkDeadlines, failQuestsNeeding, noteKill, refreshAllQuests } from './quests/engine';
import { startStonesQuest } from './runes';
import { directStory, onPlayerCollapsed } from './storyteller';
import { moveSurvivors } from './survivorMovement';
import { onSurvivorDied, populateSurvivors, revealMissingNearPlayer } from './survivors';
import { raiseTension } from './tension';
import { TENSION } from './tuning';

/** People, conversations, quests, the main story, the base and the storyteller. */
export const storySystem: SimSystem = {
  populate(ctx) {
    populateSurvivors(ctx);
    beginStory(ctx);
  },
  attach(ctx) {
    listenToTravels(ctx);
    listenToHandling(ctx);
    listenToViolence(ctx);
    listenToQuestsAndHousehold(ctx);
    listenToTime(ctx);
  },
  update(ctx, seconds) {
    if (ctx.state.combat || ctx.state.ending) return;
    showOpening(ctx);
    moveSurvivors(ctx, seconds);
    letTimePass(ctx);
  },
};

/** Things that happen by the clock, looked at once each game minute. */
function letTimePass(ctx: SimContext): void {
  const now = Math.floor(ctx.state.clockMinutes);
  const minutes = now - flagNumber(ctx.state, FLAGS.lastTickMinute, now - 1);
  if (minutes <= 0) return;
  ctx.state.flags[FLAGS.lastTickMinute] = now;
  refreshAllQuests(ctx);
  checkDeadlines(ctx);
  checkFerry(ctx);
  runDueAttack(ctx);
  endBreach(ctx, false);
  directStory(ctx, minutes);
}

function listenToTravels(ctx: SimContext): void {
  const { events, state, island } = ctx;
  events.on('playerArrived', () => {
    revealMissingNearPlayer(ctx);
    refreshAllQuests(ctx);
  });
  events.on('siteDiscovered', ({ siteId }) => {
    if (siteId === island.landmarks.standingStones && state.base.established) startStonesQuest(ctx);
  });
  events.on('buildingEntered', ({ buildingId }) => {
    if (buildingId !== island.familyHomeBuildingId) return;
    refreshAllQuests(ctx);
    enterFamilyHome(ctx);
  });
  events.on('buildingLeft', ({ buildingId }) => {
    if (buildingId === island.familyHomeBuildingId) setOutFromHouse(ctx);
  });
}

/** Things picked up, opened and used. */
function listenToHandling(ctx: SimContext): void {
  const { events, island } = ctx;
  events.on('itemAcquired', ({ item, quantity }) => {
    if (item === 'ritual_fragment') onFragmentAcquired(ctx);
    if (item === 'journal_page') for (let i = 0; i < quantity; i++) readUnclePage(ctx);
    refreshAllQuests(ctx);
  });
  events.on('itemLost', () => refreshAllQuests(ctx));
  events.on('containerOpened', ({ interactableId }) => {
    revealStowedItems(ctx, interactableId);
    refreshAllQuests(ctx);
  });
  events.on('interactableUsed', ({ interactableId }) => {
    const used = island.interactables[interactableId];
    if (used?.type === 'note') readNote(ctx, used);
    if (used?.type === 'device') useDevice(ctx, used);
  });
  events.on('deviceActivated', () => refreshAllQuests(ctx));
}

function listenToViolence(ctx: SimContext): void {
  const { events } = ctx;
  events.on('monsterNoticedPlayer', ({ monsterId }) => {
    raiseTension(ctx, TENSION.noticedByMonster);
    describeOnFirstSight(ctx, monsterId);
  });
  events.on('combatStarted', ({ enemies }) => {
    raiseTension(ctx, TENSION.combatStarted);
    for (const monsterId of enemies) describeOnFirstSight(ctx, monsterId);
  });
  // Lost sanity is noticed separately, by the storyteller, wherever it goes.
  events.on('attackResolved', ({ target, damage }) => {
    if (target.type === 'player') raiseTension(ctx, damage * TENSION.perPointOfDamage);
  });
  events.on('monsterKilled', ({ kind, siteId }) => {
    noteKill(ctx, kind, siteId);
    refreshAllQuests(ctx);
    endBreach(ctx, false);
  });
  events.on('survivorDied', ({ survivorId }) => {
    onSurvivorDied(ctx, survivorId);
    failQuestsNeeding(ctx, survivorId);
  });
  events.on('playerCollapsed', ({ cause }) => onPlayerCollapsed(ctx, cause));
}

function listenToQuestsAndHousehold(ctx: SimContext): void {
  const { events } = ctx;
  events.on('questAdvanced', ({ questId }) => onQuestAdvanced(ctx, questId));
  events.on('questCompleted', ({ questId }) => onQuestCompleted(ctx, questId));
  events.on('questFailed', ({ questId }) => onQuestFailed(ctx, questId));
  events.on('structureBuilt', ({ kind }) => {
    if (kind === 'radio_set') onRadioSetBuilt(ctx);
    refreshAllQuests(ctx);
  });
  events.on('survivorJoined', () => refreshAllQuests(ctx));
}

function listenToTime(ctx: SimContext): void {
  const { events } = ctx;
  events.on('dayBegan', ({ day }) => {
    endBreach(ctx, true);
    beginDay(ctx, day);
    setOutFromHouse(ctx);
    checkFragments(ctx);
    refreshAllQuests(ctx);
  });
  events.on('nightFell', ({ day }) => planTheNight(ctx, day));
  events.on('gameEnded', () => onGameEnded(ctx));
}

/** The first real one of each kind gets a page to itself. */
function describeOnFirstSight(ctx: SimContext, monsterId: number): void {
  const monster = findMonster(ctx.state, monsterId);
  if (!monster || monster.isHallucination) return;
  const flag = flagFor.bestiary(monster.kind);
  if (flagSet(ctx.state, flag)) return;
  ctx.state.flags[flag] = true;
  const page = BESTIARY[monster.kind];
  writeJournal(ctx, 'bestiary', page.title, fill(page.text, worldSlots(ctx)));
}
