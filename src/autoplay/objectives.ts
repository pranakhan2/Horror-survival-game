/**
 * Doing what a quest asks. Each kind of objective has one plain way of going about
 * it; whatever is missing is fetched first. As everywhere, one step at a time.
 */
import type { ItemId } from '../content/ids';
import { chebyshevDistance, distance } from '../core/grid';
import { baseResidents, findSurvivor, livingMonsters } from '../sim/queries';
import { FLAGS, currentObjective } from '../sim/story';
import type { QuestObjective, QuestState } from '../sim/types';
import type { DeviceSpot, Site } from '../world/types';
import { choose, faceGuardian, isFacingGuardian, readChoices, take } from './choosing';
import { lookAtCurio } from './curios';
import { AutoPlayer, openContainer, use, wait, walkTo } from './hands';
import { recruitSomeone, talkOrGiveUp, talkTo } from './people';
import { OpenStep, stepsInOrder } from './rounds';
import { build, getIntoPack, goToSite, makeOne, obtain, searchFor, searchSite } from './supplies';
import { barTheDoor, findRest, goHome, healthShare, sleep } from './survival';

/** Fit enough to meet something at the end of a chapter. */
const READY_HEALTH = 0.7;
/** The altar listens to a mind this far gone (sanity points). */
const SANITY_TO_JOIN = 25;

/** Takes one step along a quest, trying what can be done now one after another. Returns whether he could get on with any of it. */
export function pursueQuest(player: AutoPlayer, quest: QuestState): boolean {
  return stepsInOrder(player, quest).some((open) => {
    const isGettingOn = attend(player, quest, open);
    if (isGettingOn && open.id !== null) player.stepsBegun.set(quest.id, open.id);
    else player.stepsBegun.delete(quest.id);
    return isGettingOn;
  });
}

function attend(player: AutoPlayer, quest: QuestState, open: OpenStep): boolean {
  const { step } = open;
  const siteId = open.siteId ?? quest.markerSiteId;
  player.intention = `${quest.title}: ${step.description}`;
  switch (step.kind) {
    case 'reach_site': return reachSite(player, step);
    case 'talk_to': return speakTo(player, siteId, step.targetId ?? -1);
    case 'acquire_item': return acquire(player, siteId, step);
    case 'deliver_item': return deliver(player, siteId, step);
    case 'search_container': return searchIt(player, siteId, step);
    case 'use_device': return useDevice(player, open, siteId);
    case 'build_structure': return step.structure ? build(player, step.structure) : barHome(player);
    case 'recruit': return recruitSomeone(player);
    case 'kill_monsters': return hunt(player, quest, step, siteId);
    case 'survive_until': return passTimeUntil(player, step.targetId ?? 0);
  }
}

function reachSite(player: AutoPlayer, step: QuestObjective): boolean {
  const siteId = step.targetId!;
  if (step.item && !getIntoPack(player, step.item, 1)) return false;
  if (step.item && player.inPack(step.item) === 0) return true;
  if (siteId === player.island.landmarks.familyHome) return goHome(player);
  const site = player.island.sites[siteId]!;
  player.recorder.charge('menus', player.time.secondsPerDestination);
  if (!walkTo(player, site.centre, 1) && distance(site.centre, player.state.player.tile) > site.radius) return false;
  wait(player, 2);
  return true;
}

function speakTo(player: AutoPlayer, placeId: number | null, survivorId: number): boolean {
  const survivor = findSurvivor(player.state, survivorId);
  if (!survivor || survivor.status === 'dead') return false;
  // Someone lost shows himself only when the player is close; until then there is just the place to go to.
  if (survivor.status === 'missing') {
    const siteId = whereLastHeardOf(player, survivorId) ?? placeId ?? survivor.homeSiteId;
    if (!goToSite(player, siteId)) return false;
    wait(player, 2);
    return findSurvivor(player.state, survivorId)?.status !== 'missing' || wander(player, player.island.sites[siteId]!);
  }
  return talkTo(player, survivorId);
}

/** Where the journal says to look for someone who has walked out of the house, whatever else he is wanted for. */
function whereLastHeardOf(player: AutoPlayer, survivorId: number): number | null {
  const search = player.state.quests.find((quest) => quest.status === 'active' && quest.templateId === 'missing_resident' && currentObjective(quest)?.targetId === survivorId);
  return search?.markerSiteId ?? null;
}

function acquire(player: AutoPlayer, siteId: number | null, step: QuestObjective): boolean {
  const { item, count } = step;
  if (!item) return false;
  // Quests count what is at the house too, so there is nothing to fetch.
  return obtain(player, item, count, siteId);
}

function deliver(player: AutoPlayer, siteId: number | null, step: QuestObjective): boolean {
  if (!step.item || !getIntoPack(player, step.item, step.count, siteId)) return false;
  return player.inPack(step.item) < step.count || talkTo(player, step.targetId!);
}

/** A paper to read, a box to open, or, with nothing named, a place to go through until the page turns up. */
function searchIt(player: AutoPlayer, siteId: number | null, step: QuestObjective): boolean {
  if (step.targetId === undefined) {
    player.recorder.setWaitingFor("the uncle's pages");
    const found = searchFor(player, siteId);
    player.recorder.setWaitingFor(null);
    return found;
  }
  const thing = player.island.interactables[step.targetId]!;
  if (!player.recorder.sitesVisited.has(thing.siteId) && !goToSite(player, thing.siteId)) return false;
  if (thing.type !== 'container') return use(player, thing.id);
  if (player.knowledge.canOpen(thing)) return openContainer(player, thing);
  if (thing.lock?.type === 'code') return searchFor(player, thing.siteId);
  return getAWayIn(player, thing.lock?.type === 'key' ? thing.lock.item : null, thing.buildingId, thing.siteId);
}

/** Finds a key, or picks, or a crowbar. */
function getAWayIn(player: AutoPlayer, key: ItemId | null, buildingId: number | null, siteId: number | null): boolean {
  const doorKey = buildingId === null || player.knowledge.isBuildingOpenTo(buildingId) ? null : player.island.buildings[buildingId]!.keyItem;
  const wanted = doorKey ?? key;
  if (wanted && player.inStash(wanted) > 0) return getIntoPack(player, wanted, 1);
  if (!key && (player.inStash('lockpick_set') > 0 || makeOne(player, 'lockpick_set'))) return getIntoPack(player, 'lockpick_set', 1);
  if (!key && player.inStash('crowbar') > 0) return getIntoPack(player, 'crowbar', 1);
  player.recorder.setWaitingFor(wanted ? `the ${wanted.replace(/_/g, ' ')}` : 'a way through a lock');
  const found = searchFor(player, siteId);
  player.recorder.setWaitingFor(null);
  return found;
}

// ---------------------------------------------------------------------------
// Devices
// ---------------------------------------------------------------------------

function useDevice(player: AutoPlayer, { id, step }: OpenStep, siteId: number | null): boolean {
  if (step.targetId === undefined) return doUncounted(player, id);
  const device = player.island.interactables[step.targetId];
  if (device?.type !== 'device') return false;
  if (device.buildingId !== null && !player.knowledge.isBuildingOpenTo(device.buildingId)) {
    return getAWayIn(player, null, device.buildingId, siteId === device.siteId ? null : siteId);
  }
  switch (device.kind) {
    case 'generator': return startGenerator(player, device);
    case 'radio_transmitter': return bringAndUse(player, device, [['radio_part', 1]]);
    case 'rune_stone': return touchTheRing(player);
    case 'shrine': return cleanse(player, device);
    case 'ritual_altar': return standAtAltar(player, device);
    case 'ferry_ramp': return boardFerry(player, device);
    case 'curio': return lookAtCurio(player, device);
    default: return use(player, device.id);
  }
}

/** Things to do that are not a matter of using any one device: the journal says what, in words. */
function doUncounted(player: AutoPlayer, stepId: string | null): boolean {
  switch (stepId) {
    case 'enter': return goHome(player);
    case 'open': return openLockedRoom(player);
    case 'hold': return keepTheDock(player);
    default: return sitAtDesk(player);
  }
}

/** The room his uncle kept locked: its door is tried by walking through it, with the key in the pack. */
function openLockedRoom(player: AutoPlayer): boolean {
  const { island } = player;
  const door = island.innerDoors.find((candidate) => candidate.buildingId === island.familyHomeBuildingId && candidate.keyItem !== null);
  if (!door || !getIntoPack(player, door.keyItem!, 1)) return false;
  return player.inPack(door.keyItem!) === 0 || goHome(player) && walkTo(player, door.tile);
}

/** Stands by the landing until the boat will come in, and meets whatever comes first. */
function keepTheDock(player: AutoPlayer): boolean {
  const { state, island } = player;
  if (healthShare(player) < READY_HEALTH && state.clockMinutes >= player.restPostponedUntil) return findRest(player) || true;
  const dock = island.sites[island.landmarks.ferryDock]!;
  if (player.distanceTo(dock.centre) > dock.radius / 2 && !walkTo(player, dock.centre, 2)) return false;
  player.fightingFor = 'dock';
  wait(player, 10);
  player.fightingFor = null;
  return true;
}

/** Fetches what a device needs, one thing at a time, and then uses it. */
function bringAndUse(player: AutoPlayer, device: DeviceSpot, needed: readonly (readonly [ItemId, number])[]): boolean {
  for (const [item, count] of needed) {
    if (player.inPack(item) < count) return getIntoPack(player, item, count);
  }
  return use(player, device.id);
}

function startGenerator(player: AutoPlayer, generator: DeviceSpot): boolean {
  const fitted = player.state.interactables[generator.id]?.fitted ?? [];
  const parts = (['fuel_can', 'fuse'] as const).filter((part) => !fitted.includes(part)).map((part) => [part, 1] as const);
  return bringAndUse(player, generator, parts);
}

/** The order is written out in the journal once every sign of it has been learned. */
function touchTheRing(player: AutoPlayer): boolean {
  const { state, island } = player;
  if (state.flags[FLAGS.runeOrderKnown] !== true) return false;
  const glyph = island.runeOrder[state.runeSequence.length];
  const stone = island.interactables.find((thing) => thing.type === 'device' && thing.kind === 'rune_stone' && thing.glyph === glyph);
  return stone !== undefined && use(player, stone.id);
}

function cleanse(player: AutoPlayer, shrine: DeviceSpot): boolean {
  const hasMakings = player.inPack('salt') > 0 && player.inPack('candle') > 0;
  if (player.inPack('salt_ward') === 0 && !hasMakings) return getIntoPack(player, 'salt_ward', 1);
  return use(player, shrine.id) && choose(player, 'cleanse_shrine');
}

/** Sits down at the desk: to look through it again, or for whichever part of the last work can be done now. */
function sitAtDesk(player: AutoPlayer): boolean {
  const desk = player.island.interactables.find((thing) => thing.type === 'device' && thing.kind === 'uncle_desk')!;
  if (!use(player, desk.id)) return false;
  player.advance();
  const next = readChoices(player).find(({ id }) => id === 'prepare_rite' || id === 'assemble_seal');
  return next === undefined || take(player, next.id);
}

function standAtAltar(player: AutoPlayer, altar: DeviceSpot): boolean {
  if (player.settings.ending === 'joined_the_fog') return giveIn(player, altar);
  const { final } = player.settings;
  // A ward holds off what stands there. Fighting it would be the other way, and so would telling it its own name.
  if (final !== 'name_it' && player.inPack('salt_ward') === 0) return getIntoPack(player, 'salt_ward', 1);
  if (!use(player, altar.id)) return false;
  const offered = readChoices(player).map(({ id }) => id);
  player.finalWaysOffered = [...new Set([...player.finalWaysOffered, ...offered])];
  // While it stands there and he knows its name, the harder ways of shutting the gate wait until he has said it.
  const isInTheWay = final !== 'plain' && offered.includes('name_it');
  if (isInTheWay) return finishWith(player, 'name_it');
  if (offered.includes(`gate:${final}`)) return finishWith(player, `gate:${final}`);
  if (offered.includes('perform_ritual')) return finishWith(player, 'perform_ritual');
  // He came to tell it its name and could not: he will need the ward after all.
  return getIntoPack(player, 'salt_ward', 1);
}

/** Takes one of the ways at the altar, and notes it first: the game may end on it. */
function finishWith(player: AutoPlayer, choiceId: string): boolean {
  player.finalWaysTaken.push(choiceId);
  return choose(player, choiceId);
}

/** Waits by the altar for his mind to go, and then finishes the hymn. */
export function giveIn(player: AutoPlayer, altar: DeviceSpot): boolean {
  if (chebyshevDistance(player.state.player.tile, altar.tile) > 2 && !use(player, altar.id)) return false;
  if (player.state.player.sanity > SANITY_TO_JOIN) {
    player.intention = 'waiting at the altar for his mind to go';
    wait(player, 10);
    return true;
  }
  return use(player, altar.id) && choose(player, 'accept_fog');
}

function boardFerry(player: AutoPlayer, ramp: DeviceSpot): boolean {
  if (!use(player, ramp.id)) return false;
  // Only someone who means to leave goes aboard; for anyone else it is enough to have seen her.
  if (player.settings.ending !== 'escaped') return true;
  return choose(player, baseResidents(player.state).length > 0 ? 'leave_with_residents' : 'leave_alone');
}

// ---------------------------------------------------------------------------
// The house, the hunt, and the clock
// ---------------------------------------------------------------------------

function barHome(player: AutoPlayer): boolean {
  if (player.owned('scrap_wood') < 4) return obtain(player, 'scrap_wood', 4);
  if (player.owned('nails') < 4) return obtain(player, 'nails', 4);
  return goHome(player) && barTheDoor(player);
}

/** Goes where they are and stays until they are dealt with, or until what waits there has been answered. */
function hunt(player: AutoPlayer, quest: QuestState, step: QuestObjective, placeId: number | null): boolean {
  if (isFacingGuardian(player)) return faceGuardian(player);
  const isGuardian = quest.templateId.startsWith('chapter:');
  player.fightingFor = isGuardian ? quest.templateId.replace('chapter:', 'guardian:') : null;
  const isGettingOn = huntOn(player, step, placeId);
  player.fightingFor = null;
  return isGettingOn;
}

function huntOn(player: AutoPlayer, step: QuestObjective, placeId: number | null): boolean {
  if (healthShare(player) < READY_HEALTH && player.state.clockMinutes >= player.restPostponedUntil) return findRest(player) || true;
  const siteId = step.targetId ?? placeId;
  if (siteId === null) return false;
  const site = player.island.sites[siteId]!;
  if (player.distanceTo(site.centre) > site.radius && !walkTo(player, site.centre, Math.max(1, Math.floor(site.radius / 2)))) return false;
  wait(player, 3);
  if (isFacingGuardian(player)) return true;
  const quarry = livingMonsters(player.state)
    .filter((monster) => !monster.isHallucination && monster.siteId === siteId && (step.monsterKind === undefined || monster.kind === step.monsterKind))
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  // KNOWS MORE: he goes straight to whatever is left of them, where a person would search the place.
  if (quarry) walkTo(player, quarry.tile, 1);
  else wait(player, 5);
  return true;
}

/** Walks about a place, looking. */
function wander(player: AutoPlayer, site: Site): boolean {
  const reach = Math.max(3, Math.floor(site.radius));
  const tile = { x: site.centre.x + player.rng.int(-reach, reach), y: site.centre.y + player.rng.int(-reach, reach) };
  walkTo(player, tile, 2);
  return true;
}

function passTimeUntil(player: AutoPlayer, minute: number): boolean {
  if (searchSite(player, player.island.landmarks.familyHome)) return true;
  if (!goHome(player)) return false;
  const hours = Math.min(12, Math.max(1, Math.ceil((minute - player.state.clockMinutes) / 60)));
  if (!sleep(player, hours)) wait(player, 60);
  return true;
}

/** Speaks to whoever lies nearest and is still a stranger. */
export function meetTheNearest(player: AutoPlayer): boolean {
  const stranger = player.state.survivors
    .filter((survivor) => survivor.status === 'stranger' && player.knowledge.isWhereaboutsKnown(survivor) && player.knowledge.canReach(`person:${survivor.id}`))
    .filter((survivor) => player.distanceTo(survivor.tile) <= player.profile.walkToMeet)
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  return stranger !== undefined && talkOrGiveUp(player, stranger.id);
}
