/**
 * Dealing with the islanders: talking, winning trust, asking them home, and doing
 * them favours.
 */
import type { ItemId } from '../content/ids';
import { chebyshevDistance } from '../core/grid';
import { baseResidents, dayNumber, findSurvivor } from '../sim/queries';
import { assignJob, baseSummary, chooseDialogueOption, getDialogue } from '../sim/story';
import type { DialogueView, SurvivorProfession, SurvivorState } from '../sim/types';
import { AutoPlayer, walkTo } from './hands';
import { hearTheirStory, isHoldingBack } from './stories';
import { build, explore, searchFor } from './supplies';

/** Close enough to talk, as the interface has it: tapping a person walks up to them. */
const SPEAKING_DISTANCE = 2;
/** People shift about while he walks up to them. */
const MOST_APPROACHES = 6;
/** Trust at which someone will come to live at the house. */
const TRUST_TO_INVITE = 50;
/** Given away without a pang, best first. */
const PRESENTS: readonly ItemId[] = [
  'empty_bottle', 'matches', 'whiskey', 'fresh_fish', 'candle', 'herbs', 'duct_tape', 'kitchen_knife', 'tire_iron', 'canned_food', 'cloth', 'wire', 'flare',
  'preserves', 'tea_tin', 'lamp_oil', 'batteries', 'scrap_metal', 'salt', 'rope', 'electronics', 'painkillers', 'laudanum',
];
/** Small things given to someone who has more to say than he will say yet. */
const SMALL_PRESENTS: readonly ItemId[] = ['empty_bottle', 'matches', 'fresh_fish', 'whiskey', 'herbs', 'duct_tape', 'kitchen_knife', 'tire_iron', 'laudanum', 'tea_tin'];
/** What some will never admit to unless pressed: a topic is not raised more often than this with one person. */
const MOST_TIMES_ASKED = 3;
/** A person's own story is told in three favours. After that they ask for odds and ends without end, which nobody is obliged to go on with. */
const FAVOURS_IN_A_STORY = 3;

/** Walks up to someone. */
export function approach(player: AutoPlayer, survivorId: number): boolean {
  for (let tries = 0; tries < MOST_APPROACHES; tries++) {
    const survivor = findSurvivor(player.state, survivorId);
    if (!survivor || survivor.status === 'dead') return false;
    if (chebyshevDistance(survivor.tile, player.state.player.tile) <= SPEAKING_DISTANCE) return true;
    if (!walkTo(player, survivor.tile, SPEAKING_DISTANCE)) return false;
  }
  return false;
}

/** Walks up to someone and opens a conversation. Null when they could not be reached. */
export function greet(player: AutoPlayer, survivorId: number): DialogueView | null {
  if (!approach(player, survivorId)) return null;
  const view = getDialogue(player.ctx, survivorId);
  player.recorder.read(view.text);
  player.recorder.sample();
  return view;
}

/** Says something, and hears the answer. */
function say(player: AutoPlayer, survivorId: number, optionId: string): DialogueView | null {
  player.recorder.charge('menus', player.time.secondsPerDialogueChoice);
  const view = chooseDialogueOption(player.ctx, survivorId, optionId);
  if (view) player.recorder.read(view.text);
  player.recorder.sample();
  return view;
}

function isOpen(view: DialogueView | null, optionId: string): boolean {
  return view?.options.some((option) => option.id === optionId && option.disabledReason === undefined) ?? false;
}

/** Speaks to someone, about everything they will talk of if that is his way. Returns whether they were found. */
export function talkTo(player: AutoPlayer, survivorId: number, atLength = player.profile.talksAtLength): boolean {
  let view = greet(player, survivorId);
  if (!view) return false;
  if (atLength) view = haveItAllOut(player, survivorId, view);
  handOverWhatIsDue(player, survivorId, view);
  say(player, survivorId, 'bye');
  return true;
}

/** Everything there is to be had from someone in one visit: what they know, what they saw, and their own story. */
function haveItAllOut(player: AutoPlayer, survivorId: number, view: DialogueView): DialogueView {
  let current = raiseEveryTopic(player, survivorId, view);
  const person = findSurvivor(player.state, survivorId)!;
  if (player.profile.walkForStories === 0 || !player.state.base.established) return current;
  current = atTheBeginning(player, survivorId, current);
  if (isHoldingBack(current)) {
    const offered = say(player, survivorId, 'gifts');
    const present = SMALL_PRESENTS.find((item) => isOpen(offered, `gift:${item}`));
    current = say(player, survivorId, present ? `gift:${present}` : 'back') ?? current;
  }
  return hearTheirStory(player, person, current, (optionId) => say(player, survivorId, optionId));
}

/** Out of a list of questions and back to everything that can be said. */
function atTheBeginning(player: AutoPlayer, survivorId: number, view: DialogueView): DialogueView {
  return isOpen(view, 'back') ? say(player, survivorId, 'back') ?? view : view;
}

function raiseEveryTopic(player: AutoPlayer, survivorId: number, view: DialogueView): DialogueView {
  const timesAsked = new Map<string, number>();
  let current = view;
  for (;;) {
    const next = current.options.find((option) => {
      if (!option.id.startsWith('ask:') || option.disabledReason !== undefined) return false;
      const isRepeatable = ['ask:cult', 'ask:island', 'ask:testimony'].includes(option.id);
      const key = `${survivorId}:${option.id}`;
      return isRepeatable && (player.profile.leavesNothingUndone || option.id === 'ask:testimony') ? (timesAsked.get(option.id) ?? 0) < MOST_TIMES_ASKED : !player.topicsRaised.has(key);
    });
    if (!next) return current;
    timesAsked.set(next.id, (timesAsked.get(next.id) ?? 0) + 1);
    player.topicsRaised.add(`${survivorId}:${next.id}`);
    const answer = say(player, survivorId, next.id);
    if (!answer) return current;
    current = answer;
  }
}

function handOverWhatIsDue(player: AutoPlayer, survivorId: number, view: DialogueView): void {
  let current: DialogueView | null = atTheBeginning(player, survivorId, view);
  for (let handed = 0; handed < 5 && current; handed++) {
    const due: string | undefined = current.options.find((option) =>
      (option.id.startsWith('deliver:') || option.id === 'cure') && option.disabledReason === undefined)?.id;
    if (!due) return;
    current = say(player, survivorId, due);
  }
}

/** Calls on someone: hears whatever they have to say, asks what they need, and promises to do it if `mayPromise`. Returns whether there was a favour in it. */
export function callOn(player: AutoPlayer, survivorId: number, mayPromise: boolean): boolean {
  let view = greet(player, survivorId);
  if (!view) {
    player.knowledge.giveUpOn(`person:${survivorId}`);
    return false;
  }
  if (player.profile.talksAtLength) view = atTheBeginning(player, survivorId, haveItAllOut(player, survivorId, view));
  if (!mayPromise || !isOpen(view, 'need')) {
    handOverWhatIsDue(player, survivorId, view);
    say(player, survivorId, 'bye');
    return false;
  }
  const offer = say(player, survivorId, 'need');
  const isOffered = isOpen(offer, 'accept');
  if (isOffered) say(player, survivorId, 'accept');
  say(player, survivorId, 'bye');
  return isOffered;
}

/** Whether he has a hand free for a favour, and has not yet had all that this person will ask. */
export function mayTakeOnFavourOf(player: AutoPlayer, survivor: SurvivorState): boolean {
  const { state } = player;
  if (!state.base.established || survivor.status === 'stranger') return false;
  const favours = state.quests.filter((quest) => quest.status === 'active' && quest.giverSurvivorId !== null);
  const askedBefore = state.quests.filter((quest) => quest.giverSurvivorId === survivor.id).length;
  return askedBefore < FAVOURS_IN_A_STORY && favours.length < player.profile.mostFavours && !favours.some((quest) => quest.giverSurvivorId === survivor.id);
}

/** Finds work for anyone at the house who has none: sends them out to scavenge. Costs a moment in the house panel. */
export function setPeopleToWork(player: AutoPlayer): void {
  for (const resident of baseResidents(player.state)) {
    if (resident.job === 'idle' && assignJob(player.ctx, resident.id, 'scavenge').ok) player.chargeMenu(player.time.secondsPerInventoryAction);
  }
}

// ---------------------------------------------------------------------------
// Barter
// ---------------------------------------------------------------------------

/** Days on which someone was asked for a thing and had none, before he stops asking them for it. */
const DAYS_ASKED_IN_VAIN = 4;

/** Asks the nearest person he has not asked today whether they will part with something he cannot find. Returns whether there was anyone left to ask. */
export function barterFor(player: AutoPlayer, item: ItemId): boolean {
  const today = dayNumber(player.state);
  const askedKey = (survivor: SurvivorState): string => `${survivor.id}:${item}`;
  const person = player.state.survivors
    .filter((s) => s.status !== 'stranger' && player.knowledge.isWhereaboutsKnown(s) && player.knowledge.canReach(`person:${s.id}`))
    .filter((s) => {
      const asked = player.askedForGoods.get(askedKey(s));
      return !asked || (asked.day < today && asked.inVain < DAYS_ASKED_IN_VAIN);
    })
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  if (!person) return false;
  player.intention = `asking about for ${item.replace(/_/g, ' ')}`;
  const inVainBefore = player.askedForGoods.get(askedKey(person))?.inVain ?? 0;
  const view = greet(player, person.id);
  const offers = view && say(player, person.id, 'trades');
  const isAgreed = isOpen(offers, `trade:${item}`) && say(player, person.id, `trade:${item}`) !== null;
  if (view) say(player, person.id, 'bye');
  player.askedForGoods.set(askedKey(person), { day: today, inVain: isAgreed ? 0 : inVainBefore + 1 });
  return true;
}

// ---------------------------------------------------------------------------
// Asking people home
// ---------------------------------------------------------------------------

function isAtHouse(player: AutoPlayer, survivor: SurvivorState): boolean {
  return baseSummary(player.ctx).residents.some((resident) => resident.survivor.id === survivor.id);
}

/** Takes one step towards one more person living at the house. */
export function recruitSomeone(player: AutoPlayer, preferred: SurvivorProfession | null = null): boolean {
  const { beds } = baseSummary(player.ctx);
  player.intention = 'finding someone to live at the house';
  if (!player.state.base.structures.some((structure) => structure.kind === 'campfire')) return build(player, 'campfire');
  if (beds.used >= beds.total) return build(player, 'bunks');
  const candidates = player.state.survivors
    .filter((survivor) => player.knowledge.isWhereaboutsKnown(survivor) && !isAtHouse(player, survivor) && player.knowledge.canReach(`person:${survivor.id}`))
    .filter((survivor) => preferred === null || survivor.status === 'stranger' || survivor.profession === preferred)
    .sort((a, b) => Number(b.profession === preferred) - Number(a.profession === preferred) || b.trust - a.trust || player.distanceTo(a.tile) - player.distanceTo(b.tile));
  const best = candidates[0];
  if (!best) {
    player.recorder.setWaitingFor('somebody to ask home');
    const found = searchForPeople(player);
    player.recorder.setWaitingFor(null);
    return found;
  }
  if (best.status === 'stranger') return talkOrGiveUp(player, best.id, true);
  if (best.trust < TRUST_TO_INVITE) return winTrust(player, best);
  return invite(player, best.id);
}

function searchForPeople(player: AutoPlayer): boolean {
  const [site] = player.knowledge.placesToVisit().sort((a, b) => player.distanceTo(a.centre) - player.distanceTo(b.centre));
  if (site) {
    if (walkTo(player, site.centre, Math.max(2, Math.floor(site.radius / 2)))) return true;
    player.knowledge.giveUpOn(`site:${site.id}`);
    return true;
  }
  return explore(player);
}

export function talkOrGiveUp(player: AutoPlayer, survivorId: number, atLength = player.profile.talksAtLength): boolean {
  if (!talkTo(player, survivorId, atLength)) player.knowledge.giveUpOn(`person:${survivorId}`);
  return true;
}

function invite(player: AutoPlayer, survivorId: number): boolean {
  const view = greet(player, survivorId);
  if (!view || !isOpen(view, 'invite')) {
    const reason = view?.options.find((option) => option.id === 'invite')?.disabledReason ?? 'could not be reached';
    player.stuck.noteRefusal('invite', reason);
    player.knowledge.giveUpOn(`person:${survivorId}`);
    return true;
  }
  say(player, survivorId, 'invite');
  say(player, survivorId, 'bye');
  return true;
}

/** Talk first; then presents, for as long as there is anything to give. */
function winTrust(player: AutoPlayer, survivor: SurvivorState): boolean {
  const before = survivor.trust;
  if (hasSaidEverythingTo(player, survivor.id) && !hasPresentsEnough(player, survivor)) return lookForPresents(player);
  let view = greet(player, survivor.id);
  if (!view) {
    player.knowledge.giveUpOn(`person:${survivor.id}`);
    return true;
  }
  view = raiseEveryTopic(player, survivor.id, view);
  handOverWhatIsDue(player, survivor.id, view);
  while (survivor.trust < TRUST_TO_INVITE) {
    const offered = say(player, survivor.id, 'gifts');
    const present = PRESENTS.find((item) => isOpen(offered, `gift:${item}`));
    if (!present || !say(player, survivor.id, `gift:${present}`)) break;
  }
  if (survivor.trust >= TRUST_TO_INVITE) return invite(player, survivor.id);
  say(player, survivor.id, 'bye');
  return survivor.trust > before || lookForPresents(player);
}

function hasSaidEverythingTo(player: AutoPlayer, survivorId: number): boolean {
  return [...player.topicsRaised].some((key) => key.startsWith(`${survivorId}:`));
}

/** Whether what he carries would, given away piece by piece, be enough to win someone over. */
function hasPresentsEnough(player: AutoPlayer, survivor: SurvivorState): boolean {
  const TRUST_FOR_ANY_PRESENT = 6;
  const { equippedWeapon, equippedLight } = player.state.player;
  const presents = PRESENTS.filter((item) => item !== equippedWeapon && item !== equippedLight).reduce((sum, item) => sum + player.inPack(item), 0);
  return survivor.trust + presents * TRUST_FOR_ANY_PRESENT >= TRUST_TO_INVITE;
}

function lookForPresents(player: AutoPlayer): boolean {
  player.recorder.setWaitingFor('trust, and something to give');
  const found = searchFor(player);
  player.recorder.setWaitingFor(null);
  return found;
}
