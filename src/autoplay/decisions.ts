/**
 * What to do next. Bed and bandages come first, then whatever this kind of player
 * cannot walk past, then the story. Every decision also says which part of the game
 * the time it takes belongs to.
 */
import { CHAPTER_IDS } from '../content/text/chapterText';
import { FLAGS, currentObjective, favourWaiting, sceneWaiting } from '../sim/story';
import { faceGuardian, isFacingGuardian } from './choosing';
import type { QuestState, SurvivorState } from '../sim/types';
import { AutoPlayer, wait } from './hands';
import { giveIn, meetTheNearest, pursueQuest } from './objectives';
import { barterFor, callOn, mayTakeOnFavourOf, recruitSomeone, setPeopleToWork } from './people';
import type { SegmentId } from './recorder';
import { stepInHandOf } from './rounds';
import { mayHaveMoreToSay } from './stories';
import { build, canBuildNow, explore, goToSite, lookInPassing, searchFor, searchSite, unburden } from './supplies';
import { findRest, goHome, needsRest, sleep } from './survival';

/** Someone is not asked again for a while after saying they want nothing (game minutes). */
const ASK_AGAIN_MINUTES = 5 * 60;

/** Takes one decision and carries it out. Returns false when he can think of nothing at all to do. */
export function takeNextStep(player: AutoPlayer): boolean {
  player.stuck.noteDecision();
  const story = segmentOfStory(player);
  setPeopleToWork(player);
  noteNewPieces(player);
  if (isFacingGuardian(player)) {
    player.recorder.setFocus(story, stepInHand(player));
    if (faceGuardian(player)) return true;
  }
  if (needsRest(player)) {
    player.recorder.setFocus('upkeep');
    if (findRest(player)) return true;
  }
  player.recorder.setFocus(story === 'act_one' ? story : 'upkeep');
  if (unburden(player)) return true;
  player.recorder.setFocus(story === 'act_one' ? story : 'side:exploring');
  if (lookInPassing(player)) return true;
  if (takeDetour(player, story)) return true;
  player.recorder.setFocus(story, stepInHand(player));
  if (followStory(player)) return true;
  // The way is blocked: somewhere on the island there may be what is wanted.
  player.recorder.setFocus(story === 'act_one' ? story : 'side:exploring');
  return searchFor(player) || tryTheGate(player) || turnToAnotherChapter(player) || waitForScavengers(player);
}

/** With everywhere else searched, there is still the place he has kept away from. */
function tryTheGate(player: AutoPlayer): boolean {
  if (player.knowledge.daresTheGate) return false;
  player.knowledge.daresTheGate = true;
  return searchFor(player);
}

/** What he follows cannot go on for want of something, but a piece of the seal may still be had, and other places opened by it. */
function turnToAnotherChapter(player: AutoPlayer): boolean {
  const following = questToFollow(player);
  const other = CHAPTER_IDS.flatMap((id) => activeStoryQuest(player, `chapter:${id}`) ?? [])
    .find((quest) => quest !== following && !player.chaptersSetAside.has(quest.id));
  if (!other) return false;
  player.recorder.setFocus(other.templateId as SegmentId);
  if (!pursueQuest(player, other)) player.chaptersSetAside.add(other.id);
  return true;
}

/** With another piece in hand, people have more to say. */
function noteNewPieces(player: AutoPlayer): void {
  const chaptersDone = player.state.quests.filter((quest) => quest.templateId.startsWith('chapter:') && quest.status === 'completed').length;
  if (chaptersDone === player.chaptersDone) return;
  player.chaptersDone = chaptersDone;
  player.emptyVisits.clear();
}

/** With the island picked clean, sleeps a night at the house and sees what the others have brought in. */
function waitForScavengers(player: AutoPlayer): boolean {
  const MOST_NIGHTS_WAITED = 60;
  const NIGHT_HOURS = 12;
  const { state } = player;
  if (player.lastShortage && player.state.base.established && barterFor(player, player.lastShortage)) return true;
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
  const quest = questToFollow(player);
  if (quest?.templateId === 'main:radio') return 'chapter:radio';
  if (quest?.templateId === 'main:ferry') return 'dock';
  if (stage === 'the_choice' || stage === 'ended') return isPreparingRite(player, quest) ? 'rite' : 'act_three';
  const chapter = CHAPTER_IDS.find((id) => quest?.templateId === `chapter:${id}`);
  return chapter ? `chapter:${chapter}` : 'between_chapters';
}

/** The step of a chapter he is on, as the books name it; null when he follows something else. */
function stepInHand(player: AutoPlayer): string | null {
  const quest = questToFollow(player);
  const ground = quest?.templateId === 'main:radio' ? 'radio' : /^chapter:(\w+)$/.exec(quest?.templateId ?? '')?.[1];
  const step = quest && ground ? stepInHandOf(player, quest) : null;
  return step === null ? null : `step:${ground}:${step}`;
}

/** Gathering what the rite wants, making it ready, and joining the pieces. */
function isPreparingRite(player: AutoPlayer, quest: QuestState | undefined): boolean {
  const step = quest?.templateId === 'main:seal' ? stepInHandOf(player, quest) : null;
  return step !== null && (step.startsWith('need_') || step === 'rite' || step === 'join');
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
  // Nothing calls him away from the landing while the boat is standing off.
  const quest = questToFollow(player);
  if (story === 'dock' && quest && stepInHandOf(player, quest) === 'hold') return false;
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

/** Smaller parts of the main story that nobody is made to follow. */
const ASIDES: readonly string[] = ['main:cellar', 'main:grave'];

/** Whether a quest is something to be done on the side, by someone who does such things. */
function isOnTheSide(quest: QuestState): boolean {
  if (ASIDES.includes(quest.templateId)) return !quest.isMainStory;
  return !quest.templateId.startsWith('main:') && !quest.templateId.startsWith('chapter:');
}

/** How far this kind of player would go out of his way for it (tiles). */
function worthWalking({ profile }: AutoPlayer, quest: QuestState): number {
  if (quest.templateId === 'missing_resident') return Infinity;
  return ASIDES.includes(quest.templateId) || quest.templateId.startsWith('errand:') ? profile.walkForStories : profile.walkForFavours;
}

function focusOn(player: AutoPlayer, quest: QuestState): void {
  if (ASIDES.includes(quest.templateId)) player.recorder.setFocus('between_chapters');
  else if (quest.templateId.startsWith('errand:')) player.recorder.setFocus('side:stories', `person:${quest.giverSurvivorId}`);
  else player.recorder.setFocus('side:people');
}

function lacksWhatIsAsked(player: AutoPlayer, quest: QuestState): boolean {
  const step = currentObjective(quest);
  return step?.item !== undefined && player.owned(step.item) < step.count;
}

/** Whether he has looked long enough for what a favour wants, and will take it up again if the thing turns up. */
function isOnlyWatchingFor(player: AutoPlayer, quest: QuestState): boolean {
  return lacksWhatIsAsked(player, quest) && (player.favourSearches.get(quest.id) ?? 0) >= player.profile.patienceForFavours * 60;
}

function doFavours(player: AutoPlayer): boolean {
  const { profile, state } = player;
  if (profile.mostFavours === 0) return false;
  const walkTo = (siteId: number | null): number => (siteId === null ? 0 : player.distanceTo(player.island.sites[siteId]!.centre));
  // Someone of his own household is looked for however far off they are, and before anything else.
  const favour = state.quests
    .filter((quest) => quest.status === 'active' && isOnTheSide(quest))
    .filter((quest) => currentObjective(quest) !== undefined && !player.favoursGivenUp.has(quest.id) && !isOnlyWatchingFor(player, quest) && walkTo(quest.markerSiteId) <= worthWalking(player, quest))
    .sort((a, b) => Number(b.templateId === 'missing_resident') - Number(a.templateId === 'missing_resident') || walkTo(a.markerSiteId) - walkTo(b.markerSiteId))[0];
  if (favour) {
    focusOn(player, favour);
    const before = player.recorder.estimatedSeconds;
    const isLacking = lacksWhatIsAsked(player, favour);
    if (!pursueQuest(player, favour)) player.favoursGivenUp.add(favour.id);
    if (isLacking) player.favourSearches.set(favour.id, (player.favourSearches.get(favour.id) ?? 0) + player.recorder.estimatedSeconds - before);
    return true;
  }
  return askAround(player);
}

/** Whether someone is worth calling on for the sake of a favour. The interface says over their heads when they have one to ask. */
function hasFavourToAsk(player: AutoPlayer, person: SurvivorState): boolean {
  if (!mayTakeOnFavourOf(player, person)) return false;
  return player.settings.calls === 'on_the_chance' || favourWaiting(player.ctx, person.id);
}

/** Whether someone is worth calling on for the sake of their own story. The interface says over their heads when they will tell him more. */
function hasMoreToTell(player: AutoPlayer, person: SurvivorState): boolean {
  return mayHaveMoreToSay(player, person) && (player.settings.calls === 'on_the_chance' || sceneWaiting(player.ctx, person.id)?.isTrusted === true);
}

/** Calls on the nearest person who wants something done, or has more of their own story to tell. */
function askAround(player: AutoPlayer): boolean {
  const { clockMinutes, survivors } = player.state;
  const { walkForFavours, walkForStories } = player.profile;
  const person = survivors
    .filter((s) => player.knowledge.isWhereaboutsKnown(s) && player.knowledge.canReach(`person:${s.id}`) && clockMinutes >= (player.askAgainAt.get(s.id) ?? 0))
    .filter((s) => (hasFavourToAsk(player, s) && player.distanceTo(s.tile) <= walkForFavours) || (hasMoreToTell(player, s) && player.distanceTo(s.tile) <= walkForStories))
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  if (!person) return false;
  player.askAgainAt.set(person.id, clockMinutes + ASK_AGAIN_MINUTES);
  player.recorder.setFocus(mayTakeOnFavourOf(player, person) ? 'side:people' : 'side:stories', `person:${person.id}`);
  const before = whatHeHasHeard(player);
  const secondsBefore = player.recorder.estimatedSeconds;
  callOn(player, person.id, mayTakeOnFavourOf(player, person));
  player.calls.made++;
  if (whatHeHasHeard(player) === before) {
    player.calls.empty++;
    player.calls.emptySeconds += player.recorder.estimatedSeconds - secondsBefore;
  }
  return true;
}

/** Changes with anything a call can bring but small talk: a favour, a thing handed over, a topic, a page of the journal, a scene. */
function whatHeHasHeard({ state, topicsRaised }: AutoPlayer): string {
  const settled = state.quests.filter(({ status }) => status !== 'active').length;
  const scenes = Object.entries(state.flags).filter(([flag]) => flag.startsWith('roleScene:')).map(([, played]) => played);
  return [state.quests.length, settled, state.journal.length, topicsRaised.size, ...scenes].join();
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
  recorder.setFocus('chapter:radio');
  const mast = activeStoryQuest(player, 'main:radio');
  return mast !== undefined && pursueQuest(player, mast);
}
