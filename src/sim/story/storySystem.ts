/**
 * Joins the story to the rest of the simulation: fills in its share of a new game,
 * listens for what the player does, and lets time work on everything else.
 */
import { BESTIARY } from '../../content/text/bestiaryText';
import { registerContainerBarrier } from '../containerBarriers';
import type { SimContext, SimSystem } from '../context';
import { registerInnerDoorBarrier } from '../innerDoorBarriers';
import { findMonster } from '../queries';
import { beginDay } from './base/dawn';
import { useDevice } from './devices';
import { revealStowedItems } from './effects';
import { onGameEnded } from './endings';
import { FLAGS, flagFor, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { seeWhatCameOfIt } from './chapters/afterwards';
import { pieceBarredReason } from './chapters/barriers';
import { onPieceUncovered, tendChapters } from './chapters/index';
import { onInnerDoorOpened } from './cellar';
import { sealedDoorReason } from './chapters/doors';
import { lookForEncounter } from './encounters';
import { tendFerry, onRadioSetBuilt, startRadioQuest } from './ferry';
import { endFirstFight, expectVisitorAfterDusk, isFirstFightOn, runFirstFight } from './firstFight';
import { chooseLeadingQuest } from './leadingQuest';
import { beginStory, enterFamilyHome, onFragmentAcquired, setOutFromHouse, showOpening } from './mainStory';
import { endBreach, explainTheNight, planTheNight, runDueAttack } from './nightAttack';
import { readNote } from './notes';
import { fill, worldSlots } from './phrases';
import { isPlayerAtBase } from './places';
import { onQuestAdvanced, onQuestCompleted, onQuestFailed } from './quests/consequences';
import { checkDeadlines, failQuestsNeeding, noteKill, refreshAllQuests } from './quests/engine';
import { startStonesQuest } from './runes';
import { checkFragments, countPagesForSeal, meetTheApproach } from './seal';
import { directStory, onPlayerCollapsed } from './storyteller';
import { moveSurvivors } from './survivorMovement';
import { onSurvivorDied, populateSurvivors, revealMissingNearPlayer } from './survivors';
import { raiseTension } from './tension';
import { putPagesAway, takeUpPages } from './trueLine';
import { dealStory } from './truth/deal';
import { TENSION } from './tuning';

/** People, conversations, quests, the main story, the base and the storyteller. */
export const storySystem: SimSystem = {
  populate(ctx) {
    populateSurvivors(ctx);
    dealStory(ctx);
    beginStory(ctx);
  },
  attach(ctx) {
    registerContainerBarrier(pieceBarredReason);
    registerInnerDoorBarrier(sealedDoorReason);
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
  lookAround(ctx);
  checkDeadlines(ctx);
  tendFerry(ctx, minutes);
  runDueAttack(ctx);
  endBreach(ctx, false);
  runFirstFight(ctx);
  // The lesson is not to be interrupted.
  if (isFirstFightOn(ctx)) return;
  lookForEncounter(ctx);
  directStory(ctx, minutes);
}

/** Takes stock of where the player is and what he has: steps are finished, and whatever was waiting for him comes out. */
function lookAround(ctx: SimContext): void {
  refreshAllQuests(ctx);
  tendChapters(ctx);
  meetTheApproach(ctx);
}

function listenToTravels(ctx: SimContext): void {
  const { events, state, island } = ctx;
  events.on('playerArrived', () => {
    revealMissingNearPlayer(ctx);
    lookAround(ctx);
  });
  events.on('siteDiscovered', ({ siteId }) => {
    if (siteId === island.landmarks.standingStones && state.base.established) startStonesQuest(ctx);
    if (siteId === island.landmarks.radioTower) startRadioQuest(ctx);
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
  events.on('itemAcquired', ({ item, quantity, from }) => {
    if (item === 'ritual_fragment') {
      onFragmentAcquired(ctx);
      startRadioQuest(ctx);
    }
    if (item === 'journal_page') takeUpPages(ctx, quantity, from);
    if (item === 'journal_page') countPagesForSeal(ctx);
    lookAround(ctx);
  });
  events.on('itemLost', ({ item, quantity, to }) => {
    if (item === 'journal_page') putPagesAway(ctx, quantity, to);
    refreshAllQuests(ctx);
  });
  events.on('containerOpened', ({ interactableId }) => {
    revealStowedItems(ctx, interactableId);
    onPieceUncovered(ctx, interactableId);
    lookAround(ctx);
  });
  events.on('interactableUsed', ({ interactableId }) => {
    const used = island.interactables[interactableId];
    if (used?.type === 'note') readNote(ctx, used);
    if (used?.type === 'device') useDevice(ctx, used);
    lookAround(ctx);
  });
  events.on('innerDoorOpened', ({ innerDoorId }) => onInnerDoorOpened(ctx, innerDoorId));
  events.on('deviceActivated', () => lookAround(ctx));
  events.on('barricadeBuilt', () => refreshAllQuests(ctx));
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
  events.on('playerCollapsed', ({ cause }) => {
    onPlayerCollapsed(ctx, cause);
    endFirstFight(ctx);
  });
}

function listenToQuestsAndHousehold(ctx: SimContext): void {
  const { events } = ctx;
  events.on('questStarted', () => chooseLeadingQuest(ctx));
  events.on('questAdvanced', ({ questId }) => onQuestAdvanced(ctx, questId));
  events.on('questCompleted', ({ questId }) => {
    onQuestCompleted(ctx, questId);
    checkFragments(ctx);
    chooseLeadingQuest(ctx);
  });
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
    endFirstFight(ctx);
    beginDay(ctx, day);
    seeWhatCameOfIt(ctx);
    explainTheNight(ctx);
    setOutFromHouse(ctx);
    checkFragments(ctx);
    refreshAllQuests(ctx);
  });
  events.on('nightFell', ({ day }) => {
    planTheNight(ctx, day);
    if (isPlayerAtBase(ctx)) expectVisitorAfterDusk(ctx);
  });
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
