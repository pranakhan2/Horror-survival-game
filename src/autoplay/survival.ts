/**
 * Staying alive between fights: eating, bandaging, keeping a light, choosing perks,
 * minding what is in the pack, and finding somewhere to sleep.
 */
import type { ItemStack } from '../content/defs';
import type { ItemId } from '../content/ids';
import { ITEMS } from '../content/items';
import { STRUCTURES } from '../content/structures';
import { distance, rectCentre } from '../core/grid';
import {
  availablePerks, barDoor, choosePerk, dropItem, engageMonster, equipLight, equipWeapon, fortificationOptions, isPlayerHome, isShelterSecure, moveToStash,
  takeFromStash, toggleLight, useItem,
} from '../sim/gameplay';
import { difficultyOf } from '../sim/difficulty';
import { baseResidents, buildingAtTile, dayNumber, isNight, livingMonsters, minuteOfDay } from '../sim/queries';
import { rest } from '../sim/story';
import { DAWN_MINUTE, DUSK_MINUTE } from '../sim/types';
import type { Building } from '../world/types';
import { bestWeapon } from './combatPolicy';
import { AutoPlayer, wait, walkTo } from './hands';
import { PERK_PRIORITY } from './profiles';

/** Shares of full health and sanity at which something is done about it. */
const EAT_BELOW_HEALTH = 0.75;
/** Someone who cannot afford to fall mends sooner. */
const CAREFUL_EXTRA = 0.25;
const BANDAGE_BELOW_HEALTH = 0.5;
const CALM_BELOW_SANITY = 0.55;
const REST_BELOW_HEALTH = 0.4;
const REST_BELOW_SANITY = 0.35;
/** Rest taken by day aims to mend this much. */
const RESTED_SHARE = 0.8;

/** Bedtime: an hour and a half after dusk, so that a walk home may be finished. */
const BEDTIME_MINUTE = DUSK_MINUTE + 90;
/** Home is worth going back to for the night from this far (tiles); beyond it any sound building will do. */
const WALK_HOME_TO_SLEEP = 110;
const POSTPONE_REST_MINUTES = 90;

const FOOD: readonly ItemId[] = ['fresh_fish', 'canned_food', 'preserves'];
const DRESSINGS: readonly ItemId[] = ['herbal_poultice', 'bandage', 'painkillers', 'first_aid_kit', 'medicine'];
const COMFORTS: readonly ItemId[] = ['family_photo', 'preserves', 'tea_tin', 'whiskey', 'laudanum'];

/** How many of each thing are worth carrying. Anything not listed is left at the house. */
const CARRIED: Partial<Record<ItemId, number>> = {
  bandage: 6, first_aid_kit: 2, painkillers: 4, herbal_poultice: 4, medicine: 1, canned_food: 6, preserves: 4, fresh_fish: 2,
  whiskey: 1, tea_tin: 2, laudanum: 1, family_photo: 1, batteries: 4, molotov: 3, salt_ward: 3, lockpick_set: 1,
  revolver_rounds: 24, rifle_rounds: 20, shotgun_shells: 20, scrap_wood: 8, nails: 8,
  // Parts for the machines, and what the wreck is boarded with: one of each, wherever the story may lead.
  fuse: 1, fuel_can: 1, radio_part: 1, rope: 1,
};

/** More than this of a thing, in the pack and at the house together, is thrown away: the stash has only so many shelves. */
const WORTH_KEEPING: Partial<Record<ItemId, number>> = {
  matches: 2, empty_bottle: 3, candle: 8, cloth: 15, nails: 80, scrap_metal: 30, scrap_wood: 60, salt: 20, whiskey: 3, duct_tape: 2, flare: 0, flare_gun: 0,
  tire_iron: 0, kitchen_knife: 0, boat_hook: 0, hatchet: 0, fire_axe: 0, crowbar: 1, flashlight: 1, oil_lantern: 1, torch: 0, toolbox: 1, lockpick_set: 1,
  batteries: 6, lamp_oil: 8, canned_food: 12, preserves: 8, fresh_fish: 4, herbs: 10, wire: 14, electronics: 8, tea_tin: 4, rope: 4, bandage: 12, painkillers: 4,
  fuse: 3, fuel_can: 3, laudanum: 3, medicine: 3, first_aid_kit: 4, molotov: 4, salt_ward: 8,
};

/** Turned up so often that he ends with more than he can use. */
const HOARDED: readonly ItemId[] = ['laudanum', 'medicine', 'first_aid_kit', 'molotov'];

/** Worth so little that they are left behind first when the pack is full, least useful first. */
const CHEAPEST_FIRST: readonly ItemId[] = [
  'tire_iron', 'kitchen_knife', 'empty_bottle', 'torch', 'matches', 'fresh_fish', 'duct_tape', 'flare_gun', 'flare', 'oil_lantern', 'boat_hook',
  'hatchet', 'crowbar', 'flashlight', 'whiskey', 'tea_tin', 'painkillers', 'batteries', 'herbs', 'cloth', 'candle', 'canned_food', 'preserves', 'toolbox',
  'fire_axe', 'scrap_metal', 'rope', 'salt', 'lamp_oil', 'wire', 'electronics', 'nails', 'scrap_wood',
];

/** Things done on the move, without going anywhere for them. */
export function lookAfterSelf(player: AutoPlayer): void {
  if (player.state.combat || player.state.ending) return;
  choosePerks(player);
  tendWounds(player);
  steadyNerves(player);
  mindTheLight(player);
  const weapon = bestWeapon(player);
  if (weapon !== player.state.player.equippedWeapon && equipWeapon(player.ctx, weapon).ok) player.chargeMenu(player.time.secondsPerInventoryAction);
}

function choosePerks(player: AutoPlayer): void {
  while (player.state.player.unspentPerkPoints > 0) {
    const open = new Set(availablePerks(player.ctx).filter((option) => option.canChoose).map((option) => option.perk.id));
    const wanted = PERK_PRIORITY.find((id) => open.has(id));
    if (!wanted || !player.attempt('choose a perk', choosePerk(player.ctx, wanted))) return;
    player.chargeMenu(player.time.secondsPerPerk);
    player.knowledge.reconsider();
  }
}

export function healthShare(player: AutoPlayer): number {
  return player.state.player.health / player.state.player.maxHealth;
}

export function sanityShare(player: AutoPlayer): number {
  return player.state.player.sanity / player.state.player.maxSanity;
}

function tendWounds(player: AutoPlayer): void {
  const isSafeToSleepItOff = isPlayerHome(player.ctx) && isNight(player.state);
  if (isSafeToSleepItOff) return;
  while (healthShare(player) < EAT_BELOW_HEALTH && consumeFirst(player, FOOD));
  while (healthShare(player) < BANDAGE_BELOW_HEALTH + extraCare(player) && consumeFirst(player, DRESSINGS));
}

function steadyNerves(player: AutoPlayer): void {
  // Whoever means to give himself to the sea does not fight it.
  const meansToGiveIn = player.settings.ending === 'joined_the_fog' && player.recorder.milestones.has('seal_assembled');
  while (!meansToGiveIn && sanityShare(player) < CALM_BELOW_SANITY && consumeFirst(player, COMFORTS));
}

/** Uses the first of these that he has and that will do any good. */
function consumeFirst(player: AutoPlayer, items: readonly ItemId[]): boolean {
  for (const item of items) {
    if (player.inPack(item) === 0 || !useItem(player.ctx, item).ok) continue;
    player.chargeMenu(player.time.secondsPerInventoryAction);
    return true;
  }
  return false;
}

/** A light out of doors after dark, and none when it would be wasted. */
function mindTheLight(player: AutoPlayer): void {
  const { state, ctx } = player;
  const isWanted = player.lightWish ?? (isNight(state) && buildingAtTile(player.island, state.player.tile) < 0);
  if (state.player.lightOn === isWanted) return;
  if (!isWanted) {
    toggleLight(ctx);
    return;
  }
  const lights = (['flashlight', 'oil_lantern', 'torch'] as const).filter((light) => player.inPack(light) > 0);
  for (const light of lights) if (equipLight(ctx, light).ok && (state.player.lightOn || toggleLight(ctx).ok)) return;
}

/** Lights a lamp, or puts it out, and leaves it so until he has no more need of it. */
export function setLight(player: AutoPlayer, isOn: boolean): void {
  player.lightWish = isOn;
  mindTheLight(player);
}

// ---------------------------------------------------------------------------
// The pack and the stash
// ---------------------------------------------------------------------------

function isKeptAlways(player: AutoPlayer, item: ItemId): boolean {
  const { category } = ITEMS[item];
  const { equippedWeapon, equippedLight } = player.state.player;
  // Pages are never put away: see "suspected bugs" in the report on taking them out again.
  return category === 'key' || item === 'journal_page' || item === 'keepsake' || item === 'sealed_letter' || item === equippedWeapon || item === equippedLight
    || (category === 'weapon' && item === bestWeapon(player));
}

/** How many of an item he means to carry away from the house. */
function carriedAllowance(player: AutoPlayer, item: ItemId): number {
  if (isKeptAlways(player, item)) return Infinity;
  if (item === 'crowbar') return player.inPack('lockpick_set') + player.inStash('lockpick_set') > 0 || player.state.player.perks.includes('locksmith') ? 0 : 1;
  if (item === 'lamp_oil') return player.state.player.equippedLight === 'oil_lantern' ? 3 : 0;
  // Whoever lives at the house eats from the stash, and leaves if there is nothing in it.
  const FOOD_KEPT_BACK = 1;
  if ((item === 'canned_food' || item === 'preserves') && baseResidents(player.state).length > 0) return FOOD_KEPT_BACK;
  return CARRIED[item] ?? 0;
}

/** Throws out the least useful thing on the shelves, so that something better can go there. */
function clearAShelf(player: AutoPlayer, better: ItemId): boolean {
  const { stash } = player.state.base;
  const worst = CHEAPEST_FIRST.find((item) => stash.some((stack) => stack.item === item));
  if (!worst || usefulness(worst) >= usefulness(better)) return false;
  const quantity = player.inStash(worst) % ITEMS[worst].stackSize || ITEMS[worst].stackSize;
  if (!takeFromStash(player.ctx, worst, quantity).ok) return false;
  player.chargeMenu(2 * player.time.secondsPerInventoryAction);
  return dropItem(player.ctx, worst, quantity).ok;
}

/** Puts away at the house whatever is not worth carrying. `except` is about to be used. */
export function putThingsAway(player: AutoPlayer, except: readonly ItemId[] = []): void {
  if (!isPlayerHome(player.ctx) || player.state.combat) return;
  for (const item of new Set(player.state.player.inventory.map((stack) => stack.item))) {
    if (except.includes(item)) continue;
    throwAwayExcess(player, item);
    const surplus = player.inPack(item) - carriedAllowance(player, item);
    if (surplus <= 0) continue;
    player.chargeMenu(player.time.secondsPerInventoryAction);
    if (!moveToStash(player.ctx, item, surplus).ok && clearAShelf(player, item)) moveToStash(player.ctx, item, surplus);
  }
}

function throwAwayExcess(player: AutoPlayer, item: ItemId): void {
  if (isKeptAlways(player, item) && player.inPack(item) <= 1) return;
  // One good weapon is enough for one pair of hands.
  const worthKeeping = WORTH_KEEPING[item] ?? (ITEMS[item].category === 'weapon' ? 0 : Infinity);
  const kept = Math.max(worthKeeping, item === bestWeapon(player) ? 1 : 0, item === player.state.player.equippedWeapon || item === player.state.player.equippedLight ? 1 : 0);
  const excess = Math.min(player.inPack(item), player.owned(item) - kept);
  if (excess > 0 && dropItem(player.ctx, item, excess).ok) player.chargeMenu(player.time.secondsPerInventoryAction);
}

/** Throws the least useful things out of the pack until some slots are free. Returns whether that was managed. */
export function lightenPack(player: AutoPlayer, slotsWanted: number): boolean {
  while (player.freeSlots < slotsWanted) {
    const worst = leastUsefulInPack(player);
    if (worst === undefined || !dropItem(player.ctx, worst, lastStackOf(player, worst)).ok) return false;
    player.chargeMenu(player.time.secondsPerInventoryAction);
  }
  return true;
}

function leastUsefulInPack(player: AutoPlayer): ItemId | undefined {
  // A second gun, or more laudanum than anybody should have, goes before anything he could build with.
  const rank = (item: ItemId): number => {
    const isSpareGun = ITEMS[item].category === 'weapon' && CARRIED[item] === undefined && !CHEAPEST_FIRST.includes(item);
    const isTooMuch = HOARDED.includes(item) && player.inPack(item) > CARRIED[item]!;
    return isSpareGun || isTooMuch ? -1 : worthCarrying(player, item);
  };
  return [...new Set(player.state.player.inventory.map((stack) => stack.item))]
    .filter((item) => !isKeptAlways(player, item) && !isPromised(player, item) && !['key', 'story'].includes(ITEMS[item].category))
    .sort((a, b) => rank(a) - rank(b))[0];
}

/** Materials that lie about in so few places that whoever has seen what is built of them holds on to them. */
const SCARCE_MATERIALS: readonly ItemId[] = ['electronics', 'wire'];

/** Whether something that can be built at the house, and has not been, takes all he has of a scarce thing. The house panel lists what each thing takes. */
function isWantedForBuilding(player: AutoPlayer, item: ItemId): boolean {
  if (!SCARCE_MATERIALS.includes(item)) return false;
  const { structures } = player.state.base;
  return Object.values(STRUCTURES).some(({ kind, cost }) => !structures.some((built) => built.kind === kind)
    && cost.some((stack) => stack.item === item && player.owned(item) <= stack.quantity));
}

/** Whether it is what he is looking for, or the journal has it down to be brought to somebody: he will not throw it out on the way. */
function isPromised(player: AutoPlayer, item: ItemId): boolean {
  return item === player.lastShortage
    || player.state.quests.some((quest) => quest.status === 'active' && quest.objectives.some((step) => !step.hidden && !step.done && step.item === item));
}

function lastStackOf(player: AutoPlayer, item: ItemId): number {
  return player.inPack(item) % ITEMS[item].stackSize || ITEMS[item].stackSize;
}

/** Leaves the least useful thing behind to take something better. Returns whether there is now more room. */
export function makeRoomInPack(player: AutoPlayer, wanted: readonly ItemStack[]): boolean {
  const best = Math.max(...wanted.map((stack) => worthCarrying(player, stack.item)), -1);
  const worst = leastUsefulInPack(player);
  if (worst === undefined || worthCarrying(player, worst) >= best) return false;
  if (!dropItem(player.ctx, worst, lastStackOf(player, worst)).ok) return false;
  player.chargeMenu(player.time.secondsPerInventoryAction);
  return true;
}

/** The same as its usefulness, but that he does not part with the makings of something he could build. */
function worthCarrying(player: AutoPlayer, item: ItemId): number {
  return isWantedForBuilding(player, item) ? CHEAPEST_FIRST.length : usefulness(item);
}

/** The dearer an item, the later it is left behind; things for the story come before everything. */
function usefulness(item: ItemId): number {
  if (ITEMS[item].category === 'key' || ITEMS[item].category === 'story') return 1000;
  const place = CHEAPEST_FIRST.indexOf(item);
  return place < 0 ? CHEAPEST_FIRST.length : place;
}

// ---------------------------------------------------------------------------
// Sleep
// ---------------------------------------------------------------------------

/** Whether he has reason to lie down: badly hurt, badly frightened, or it is bedtime. */
export function needsRest(player: AutoPlayer): boolean {
  const { state } = player;
  if (!state.base.established || state.clockMinutes < player.restPostponedUntil) return false;
  if (healthShare(player) < REST_BELOW_HEALTH + extraCare(player)) return true;
  const meansToGiveIn = player.settings.ending === 'joined_the_fog' && player.recorder.milestones.has('seal_assembled');
  if (!meansToGiveIn && sanityShare(player) < REST_BELOW_SANITY) return true;
  const minute = minuteOfDay(state);
  return player.profile.sleepsAtNight && (minute >= BEDTIME_MINUTE || minute < DAWN_MINUTE - 60);
}

/** Finds a bed, or a floor behind a barred door, and sleeps until morning or until mended. Returns whether any sleep was had. */
export function findRest(player: AutoPlayer): boolean {
  player.intention = 'finding somewhere to sleep';
  const slept = goToShelter(player) && sleep(player, hoursOfRestWanted(player));
  if (!slept) player.restPostponedUntil = player.state.clockMinutes + POSTPONE_REST_MINUTES;
  return slept;
}

/** Sleeps through to a later minute, and does not go to bed again for the rest of that night. Returns whether any sleep was had. */
export function sleepUntil(player: AutoPlayer, minute: number): boolean {
  const NIGHT_MINUTES = 10 * 60;
  if (!goToShelter(player)) return false;
  const hours = Math.floor((minute - player.state.clockMinutes) / 60);
  if (hours < 1 || !sleep(player, Math.min(12, hours))) return false;
  player.restPostponedUntil = minute + NIGHT_MINUTES;
  return true;
}

function hoursOfRestWanted(player: AutoPlayer): number {
  const minute = minuteOfDay(player.state);
  const isLate = minute >= DUSK_MINUTE || minute < DAWN_MINUTE;
  if (isLate && player.profile.sleepsAtNight) return Math.max(1, Math.ceil(((DAWN_MINUTE - minute + 1440) % 1440) / 60));
  // Three health and two or more sanity mend in an hour: the ordinary rates of the house.
  const { health, maxHealth, sanity, maxSanity } = player.state.player;
  const hours = Math.max((RESTED_SHARE * maxHealth - health) / 3, (RESTED_SHARE * maxSanity - sanity) / 3);
  return Math.min(12, Math.max(1, Math.ceil(hours)));
}

/** Sleeps where he is. Something outside is waited out, or met. */
export function sleep(player: AutoPlayer, hours: number): boolean {
  const MOST_TRIES = 5;
  for (let tries = 0; tries < MOST_TRIES; tries++) {
    const collapsesBefore = player.recorder.tally().collapses;
    const result = rest(player.ctx, hours);
    player.recorder.sample();
    if (result.ok) {
      player.chargeMenu(player.time.secondsPerRest);
      player.tick();
      if (!result.interrupted) return true;
      hours = Math.max(1, hours - Math.floor(result.hoursRested));
      wait(player, 20);
      if (player.recorder.tally().collapses > collapsesBefore) return true;
      continue;
    }
    player.stuck.noteRefusal('sleep', result.reason);
    faceWhatIsOutside(player);
  }
  return false;
}

/** Goes out to whatever is keeping him awake, if he is fit to; otherwise gives it time to wander off. */
function faceWhatIsOutside(player: AutoPlayer): void {
  const NEAR = 11;
  const prowler = livingMonsters(player.state)
    .filter((monster) => !monster.isHallucination && distance(monster.tile, player.state.player.tile) <= NEAR)
    .sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
  if (prowler && healthShare(player) > REST_BELOW_HEALTH && prowler.kind !== 'tide_horror' && prowler.kind !== 'unraveled') {
    const fights = player.fightsSoFar;
    walkTo(player, prowler.tile, 1);
    // Something shut in the house with him takes no notice of him there, so that he has to begin it.
    if (player.fightsSoFar === fights && engageMonster(player.ctx, prowler.id).ok) player.tick();
  } else wait(player, 25);
  const home = player.island.familyHomeBuildingId;
  if (player.state.base.established && player.recorder.currentFocus !== 'act_three') walkTo(player, floorOf(player.island.buildings[home]!), 1);
}

function floorOf(building: Building) {
  return rectCentre(building.footprint);
}

/** Goes home if it is near enough, and otherwise into the nearest sound building he can bar. Returns whether he can sleep there. */
export function goToShelter(player: AutoPlayer): boolean {
  const home = player.island.buildings[player.island.familyHomeBuildingId]!;
  if (isPlayerHome(player.ctx)) return settleIn(player);
  const canBarElsewhere = player.inPack('scrap_wood') >= 4 && player.inPack('nails') >= 4;
  if (canBarElsewhere && player.distanceTo(home.door) > WALK_HOME_TO_SLEEP) {
    const shelter = nearestShelter(player);
    if (shelter && walkTo(player, floorOf(shelter), 2) && barTheDoor(player)) return true;
  }
  return goHome(player) && settleIn(player);
}

function nearestShelter(player: AutoPlayer): Building | null {
  const LONGEST_WALK = 40;
  return player.island.buildings
    .filter((building) => !building.ruined && player.recorder.buildingsEntered.has(building.id) && player.distanceTo(building.door) <= LONGEST_WALK)
    .sort((a, b) => player.distanceTo(a.door) - player.distanceTo(b.door))[0] ?? null;
}

/** Walks home and indoors. */
export function goHome(player: AutoPlayer): boolean {
  if (isPlayerHome(player.ctx)) return true;
  const home = player.island.buildings[player.island.familyHomeBuildingId]!;
  return walkTo(player, floorOf(home), 1) && isPlayerHome(player.ctx);
}

/** Puts things away, and bars the door on nights when something may come. */
function settleIn(player: AutoPlayer): boolean {
  putThingsAway(player);
  const NIGHTS_LEFT_IN_PEACE = 2;
  const mayBeAttacked = dayNumber(player.state) > NIGHTS_LEFT_IN_PEACE && isNight(player.state);
  if (player.profile.sleepsAtNight && mayBeAttacked && !isShelterSecure(player.ctx)) barTheDoor(player);
  return true;
}

/** Bars the door of wherever he is, if he has the makings. Returns whether it is barred now. */
export function barTheDoor(player: AutoPlayer): boolean {
  if (isShelterSecure(player.ctx)) return true;
  const options = fortificationOptions(player.ctx);
  if (!options?.canBarDoor.ok) return false;
  if (!player.attempt('bar the door', barDoor(player.ctx))) return false;
  player.chargeMenu(player.time.secondsPerFortification);
  return true;
}

function extraCare(player: AutoPlayer): number {
  return difficultyOf(player.state).collapse === 'final' ? CAREFUL_EXTRA : 0;
}
