/**
 * What to do next. Bed and bandages come first, then whatever this kind of player
 * cannot walk past, then the story. Every decision also says which part of the game
 * the time it takes belongs to.
 */
import { CHAPTER_IDS } from '../content/text/chapterText';
import { FLAGS, currentObjective } from '../sim/story';
import type { QuestState } from '../sim/types';
import { AutoPlayer, wait } from './hands';
import { giveIn, meetTheNearest, pursueQuest } from './objectives';
import { askForFavour, mayWantSomething, recruitSomeone, setPeopleToWork } from './people';
import type { SegmentId } from './recorder';
import { build, canBuildNow, explore, goToSite, lookInPassing, searchFor, searchSite, unburden } from './supplies';
import { findRest, goHome, needsRest, sleep } from './survival';

/** Someone is not asked again for a while after saying they want nothing (game minutes). */
const ASK_AGAIN_MINUTES = 5 * 60;

/** Takes one decision and carries it out. Returns false when he can think of nothing at all to do. */
export function takeNextStep(player: AutoPlayer): boolean {
  player.stuck.noteDecision();
  const story = segmentOfStory(player);
  setPeopleToWork(player);
  if (needsRest(player)) {
    player.recorder.setFocus('upkeep');
    if (findRest(player)) return true;
  }
  player.recorder.setFocus(story === 'act_one' ? story : 'upkeep');
  if (unburden(player)) return true;
  player.recorder.setFocus(story === 'act_one' ? story : 'side:exploring');
  if (lookInPassing(player)) return true;
  if (takeDetour(player, story)) return true;
  player.recorder.setFocus(story);
  if (followStory(player)) return true;
  // The way is blocked: somewhere on the island there may be what is wanted.
  player.recorder.setFocus(story === 'act_one' ? story : 'side:exploring');
  return searchFor(player) || waitForScavengers(player);
}

/** With the island picked clean, sleeps a night at the house and sees what the others have brought in. */
function waitForScavengers(player: AutoPlayer): boolean {
  const MOST_NIGHTS_WAITED = 60;
  const NIGHT_HOURS = 12;
  const { state } = player;
  // Nobody but a mechanic ever brings home the insides of a radio.
  const needsMechanic = player.lastShortage === 'electronics' && !state.survivors.some((s) => s.status === 'resident' && s.profession === 'mechanic');
  if (needsMechanic && state.base.established && recruitSomeone(player, 'mechanic')) return true;
  if (needsMechanic || player.nightsWaited >= MOST_NIGHTS_WAITED || !state.survivors.some((survivor) => survivor.status === 'resident' && survivor.job === 'scavenge')) return false;
  player.nightsWaited++;
  player.recorder.setWaitingFor('what the household brings in');
  const hasSlept = goHome(player) && sleep(player, NIGHT_HOURS);
  player.recorder.setWaitingFor(null);
  // The nights are counted and limited here; the detector is for being stuck, not for being patient.
  if (hasSlept) player.stuck.noteProgress('sleeping a night while others searched', player.state);
  return hasSlept;
}

/** The quest marked as leading the story. */
export function leadingQuest(player: AutoPlayer): QuestState | undefined {
  return player.state.quests.find((quest) => quest.isMainStory && quest.status === 'active');
}

function activeStoryQuest(player: AutoPlayer, templateId: string): QuestState | undefined {
  return player.state.quests.find((quest) => quest.templateId === templateId && quest.status === 'active');
}

/** The quest to follow: the leading one, or the way off the island for someone who means to take it, or the nearest open chapter. */
function questToFollow(player: AutoPlayer): QuestState | undefined {
  // Nobody leaves without having read what his uncle left on the desk.
  const hasSetOut = player.recorder.milestones.has('set_out');
  if (player.settings.ending === 'escaped' && hasSetOut) {
    const way = activeStoryQuest(player, 'main:ferry') ?? activeStoryQuest(player, 'main:radio');
    if (way) return way;
  }
  const leader = leadingQuest(player);
  if (!leader?.templateId.startsWith('chapter:')) return leader;
  const walk = (quest: QuestState): number => (quest.markerSiteId === null ? 0 : player.distanceTo(player.island.sites[quest.markerSiteId]!.centre));
  // Having begun one, he sees it through; otherwise any that has been opened will do.
  const open = CHAPTER_IDS.flatMap((id) => activeStoryQuest(player, `chapter:${id}`) ?? []);
  const current = open.find((quest) => quest.id === player.chapterInHand);
  const chosen = current ?? open.sort((a, b) => walk(a) - walk(b))[0] ?? leader;
  player.chapterInHand = chosen.id;
  return chosen;
}

function segmentOfStory(player: AutoPlayer): SegmentId {
  const stage = player.state.storyteller.mainStoryStage;
  if (stage === 'arrival' || stage === 'homecoming' || stage === 'the_study') return 'act_one';
  if (stage === 'the_choice' || stage === 'ended') return 'act_three';
  const quest = questToFollow(player);
  if (quest?.templateId === 'main:radio' || quest?.templateId === 'main:ferry') return 'side:radio';
  const chapter = CHAPTER_IDS.find((id) => quest?.templateId === `chapter:${id}`);
  return chapter ? `chapter:${chapter}` : 'between_chapters';
}

function followStory(player: AutoPlayer): boolean {
  if (player.settings.ending === 'joined_the_fog' && player.state.flags[FLAGS.sealAssembled] === true) {
    const altar = player.island.interactables.find((thing) => thing.type === 'device' && thing.kind === 'ritual_altar');
    if (altar?.type === 'device') return giveIn(player, altar);
  }
  const quest = questToFollow(player);
  if (!quest) {
    wait(player, 5);
    return true;
  }
  return pursueQuest(player, quest);
}

// ---------------------------------------------------------------------------
// What lies off the straight road
// ---------------------------------------------------------------------------

/** Anything this player does besides the story. Returns whether he did something. */
function takeDetour(player: AutoPlayer, story: SegmentId): boolean {
  const { profile, recorder, state } = player;
  if (story !== 'act_one') recorder.setFocus('side:people');
  if (meetTheNearest(player)) return true;
  if (profile.searchesPlaces) {
    if (story !== 'act_one') recorder.setFocus('side:exploring');
    const here = [...recorder.sitesVisited].find((id) => isStandingIn(player, id));
    if (here !== undefined && searchSite(player, here)) return true;
  }
  if (!state.base.established || story === 'act_one') return false;
  recorder.setFocus('side:building');
  if (buildComforts(player)) return true;
  recorder.setFocus('side:people');
  if (doFavours(player)) return true;
  return profile.leavesNothingUndone && finishTheIsland(player, story);
}

function isStandingIn(player: AutoPlayer, siteId: number): boolean {
  const site = player.island.sites[siteId]!;
  const MARGIN = 4;
  return player.distanceTo(site.centre) <= site.radius + MARGIN;
}

function buildComforts(player: AutoPlayer): boolean {
  const ready = player.profile.comforts.find((kind) => canBuildNow(player, kind));
  return ready !== undefined && build(player, ready);
}

function doFavours(player: AutoPlayer): boolean {
  const { profile, state } = player;
  if (profile.mostFavours === 0) return false;
  const walkTo = (siteId: number | null): number => (siteId === null ? 0 : player.distanceTo(player.island.sites[siteId]!.centre));
  const favour = state.quests
    .filter((quest) => quest.status === 'active' && !quest.templateId.startsWith('main:') && !quest.templateId.startsWith('chapter:'))
    .filter((quest) => currentObjective(quest) !== undefined && !player.favoursGivenUp.has(quest.id))
    .sort((a, b) => Number(b.templateId === 'missing_resident') - Number(a.templateId === 'missing_resident') || walkTo(a.markerSiteId) - walkTo(b.markerSiteId))[0];
  // Someone of his own household is looked for however far off they are.
  if (favour && (favour.templateId === 'missing_resident' || walkTo(favour.markerSiteId) <= profile.walkForFavours)) {
    if (!pursueQuest(player, favour)) player.favoursGivenUp.add(favour.id);
    return true;
  }
  return askAround(player);
}

function askAround(player: AutoPlayer): boolean {
  const { clockMinutes, survivors } = player.state;
  const person = survivors
    .filter((s) => mayWantSomething(player, s) && player.knowledge.isWhereaboutsKnown(s) && player.knowledge.canReach(`person:${s.id}`))
    .filter((s) => clockMinutes >= (player.askAgainAt.get(s.id) ?? 0) && player.distanceTo(s.tile) <= player.profile.walkForFavours)
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  if (!person) return false;
  player.askAgainAt.set(person.id, clockMinutes + ASK_AGAIN_MINUTES);
  askForFavour(player, person.id);
  return true;
}

/** For someone who will not leave until he has seen it all: between chapters what is near, and before the end everything. */
function finishTheIsland(player: AutoPlayer, story: SegmentId): boolean {
  const { knowledge, recorder, state } = player;
  const NEAR = 60;
  const isLastChance = story === 'act_three';
  recorder.setFocus('side:exploring');
  const site = knowledge.placesToVisit().sort((a, b) => player.distanceTo(a.centre) - player.distanceTo(b.centre))[0];
  if (site && (isLastChance || player.distanceTo(site.centre) <= NEAR)) return goToSite(player, site.id) || true;
  if (!isLastChance) return false;
  if (state.discoveredSites.length < player.island.sites.length && explore(player)) return true;
  if (knowledge.containersToSearch().length > 0 || knowledge.buildingsToEnter().length > 0) return searchFor(player);
  recorder.setFocus('side:building');
  const missing = player.profile.comforts.find((kind) => !state.base.structures.some((structure) => structure.kind === kind));
  if (missing && build(player, missing)) return true;
  recorder.setFocus('side:radio');
  const radio = activeStoryQuest(player, 'main:radio') ?? activeStoryQuest(player, 'main:grave');
  return radio !== undefined && pursueQuest(player, radio);
}
