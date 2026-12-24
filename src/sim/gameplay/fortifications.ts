/**
 * Making a shelter of any sound building: barring the door, boarding the windows,
 * and what the things outside do about it.
 */
import { GridPoint, distance, rectContains, sameTile } from '../../core/grid';
import type { ItemStack } from '../../content/defs';
import { ITEMS } from '../../content/items';
import type { ItemId } from '../../content/ids';
import type { Building } from '../../world/types';
import type { SimContext } from '../context';
import { buildingAtTile, findSurvivor, isDoorBarred, livingMonsters, occupantOf } from '../queries';
import { countItem, removeItem } from '../inventory';
import type { BuildingFortification } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { passGameTime } from './clock';
import { isPlayerHome } from './homeBase';
import {
  BARRICADE_BROKEN_LINE, BAR_DOOR_LINE, BATTERING_LINES, BOARD_WINDOWS_LINE, MEND_DOOR_LINE, REMOVE_BOARDS_LINE, UNBAR_DOOR_LINE,
} from './narration';
import { makeNoise } from './noise';
import { scaledDamageTaken } from './playerCondition';
import { givePlayerItem, takePlayerItem } from './playerItems';
import { hasPerk, maxDoorStrength, woodCostMultiplier } from './talents';
import {
  BARRICADE_WOOD_RECOVERED, BAR_DOOR_MINUTES, BOARD_WINDOWS_MINUTES, DOOR_BARRICADE_COST, HAMMERING_NOISE, REMOVE_BOARDS_MINUTES,
  UNBAR_DOOR_MINUTES, WINDOW_BOARDS_COST,
} from './tuning';

/** What can be done to the building the player is standing in. */
export interface FortificationOptions {
  buildingId: number;
  /** 0 when the door is not barred. */
  doorStrength: number;
  /** What the door will hold once barred or mended. */
  maxDoorStrength: number;
  windowsBoarded: boolean;
  /** To bar the door, or to mend its barricade when damaged. Empty when it is whole. */
  doorCost: ItemStack[];
  windowsCost: ItemStack[];
  canBarDoor: ActionResult;
  canBoardWindows: ActionResult;
}

/** The fortification panel for the building the player is inside, or null when there is none. */
export function fortificationOptions(context: SimContext): FortificationOptions | null {
  const building = shelterAroundPlayer(context);
  if (!building) return null;
  const { doorStrength, windowsBoarded } = fortificationOf(context, building.id);
  const doorCost = costOfDoor(context, doorStrength);
  const windowsCost = windowsBoarded ? [] : withWoodDiscount(context, WINDOW_BOARDS_COST);
  return {
    buildingId: building.id,
    doorStrength,
    maxDoorStrength: maxDoorStrength(context.state),
    windowsBoarded,
    doorCost,
    windowsCost,
    canBarDoor: whetherDoorCanBeBarred(context, building, doorStrength, doorCost),
    canBoardWindows: windowsBoarded ? refuse('The windows are boarded already.') : whetherWorkCanStart(context, windowsCost),
  };
}

/** Nails the door shut from inside, or mends a barricade that has been battered. */
export function barDoor(context: SimContext): ActionResult {
  const options = fortificationOptions(context);
  if (!options) return refuse('There is nothing here to bar.');
  if (!options.canBarDoor.ok) return options.canBarDoor;
  const isRepair = options.doorStrength > 0;
  payFor(context, options.doorCost);
  setFortification(context, options.buildingId, { doorStrength: options.maxDoorStrength });
  hammer(context, BAR_DOOR_MINUTES);
  context.events.emit('log', { text: isRepair ? MEND_DOOR_LINE : BAR_DOOR_LINE, tone: 'good' });
  context.events.emit('barricadeBuilt', { buildingId: options.buildingId, part: 'door' });
  return SUCCESS;
}

/** Takes the barricade off the door. Some of the wood is still good. */
export function unbarDoor(context: SimContext): ActionResult {
  const options = fortificationOptions(context);
  if (!options || options.doorStrength === 0) return refuse('The door is not barred.');
  if (context.state.combat) return refuse('Not now.');
  setFortification(context, options.buildingId, { doorStrength: 0 });
  passGameTime(context, UNBAR_DOOR_MINUTES);
  const soundness = Math.min(1, options.doorStrength / options.maxDoorStrength);
  recoverWood(context, DOOR_BARRICADE_COST, soundness);
  context.events.emit('log', { text: UNBAR_DOOR_LINE, tone: 'neutral' });
  context.events.emit('barricadeRemoved', { buildingId: options.buildingId, part: 'door' });
  return SUCCESS;
}

/** Boards every window, so that nothing outside can see in and no light shows. */
export function boardWindows(context: SimContext): ActionResult {
  const options = fortificationOptions(context);
  if (!options) return refuse('There are no windows here to board.');
  if (!options.canBoardWindows.ok) return options.canBoardWindows;
  payFor(context, options.windowsCost);
  setFortification(context, options.buildingId, { windowsBoarded: true });
  hammer(context, BOARD_WINDOWS_MINUTES);
  context.events.emit('log', { text: BOARD_WINDOWS_LINE, tone: 'good' });
  context.events.emit('barricadeBuilt', { buildingId: options.buildingId, part: 'windows' });
  return SUCCESS;
}

/** Takes the boards down again. Some of the wood is still good. */
export function removeWindowBoards(context: SimContext): ActionResult {
  const options = fortificationOptions(context);
  if (!options?.windowsBoarded) return refuse('The windows are not boarded.');
  if (context.state.combat) return refuse('Not now.');
  setFortification(context, options.buildingId, { windowsBoarded: false });
  passGameTime(context, REMOVE_BOARDS_MINUTES);
  recoverWood(context, WINDOW_BOARDS_COST, 1);
  context.events.emit('log', { text: REMOVE_BOARDS_LINE, tone: 'neutral' });
  context.events.emit('barricadeRemoved', { buildingId: options.buildingId, part: 'windows' });
  return SUCCESS;
}

/** Whether the player is inside a building with its door barred: safe enough to sleep. */
export function isShelterSecure(context: SimContext): boolean {
  const buildingId = buildingAtTile(context.island, context.state.player.tile);
  return buildingId >= 0 && isDoorBarred(context.state, buildingId);
}

/** Whether the shelter is complete: door barred and windows boarded. */
export function isFullyFortified(context: SimContext): boolean {
  const buildingId = buildingAtTile(context.island, context.state.player.tile);
  return isShelterSecure(context) && fortificationOf(context, buildingId).windowsBoarded;
}

/** Whether a barricade the player put up stands between him and a tile he wants to reach. */
export function isBarredInFrom(context: SimContext, tile: GridPoint): boolean {
  const buildingId = buildingAtTile(context.island, context.state.player.tile);
  return isShelterSecure(context) && buildingAtTile(context.island, tile) !== buildingId;
}

/** One blow on a barred door from outside, scaled like any other blow. */
export function batterDoor(context: SimContext, building: Building, damage: number): void {
  const { events, state } = context;
  const before = fortificationOf(context, building.id).doorStrength;
  const strengthLeft = Math.max(0, before - scaledDamageTaken(state, damage));
  setFortification(context, building.id, { doorStrength: strengthLeft });
  events.emit('barricadeBattered', { buildingId: building.id, strengthLeft });
  if (strengthLeft === 0) {
    events.emit('log', { text: BARRICADE_BROKEN_LINE, tone: 'bad' });
    events.emit('barricadeBroken', { buildingId: building.id });
    return;
  }
  // A line when the battering starts and as each quarter goes, not for every blow.
  const strongest = maxDoorStrength(state);
  if (before >= strongest || stageOfWear(before, strongest) !== stageOfWear(strengthLeft, strongest)) {
    events.emit('log', { text: BATTERING_LINES[stageOfWear(strengthLeft, strongest)]!, tone: 'bad' });
  }
}

/** Takes down a door barricade that nobody is left inside to remove. */
export function abandonBarricade(context: SimContext, buildingId: number): void {
  if (!isDoorBarred(context.state, buildingId)) return;
  setFortification(context, buildingId, { doorStrength: 0 });
  context.events.emit('barricadeRemoved', { buildingId, part: 'door' });
}

/** 0 for a sound barricade up to 3 for one about to go. */
function stageOfWear(strength: number, strongest: number): number {
  const stages = BATTERING_LINES.length;
  return Math.min(stages - 1, Math.max(0, Math.floor((1 - strength / strongest) * stages)));
}

function shelterAroundPlayer(context: SimContext): Building | null {
  const buildingId = buildingAtTile(context.island, context.state.player.tile);
  const building = context.island.buildings[buildingId];
  return building && !building.ruined ? building : null;
}

function fortificationOf(context: SimContext, buildingId: number): BuildingFortification {
  return context.state.fortifications[buildingId] ?? { doorStrength: 0, windowsBoarded: false };
}

function setFortification(context: SimContext, buildingId: number, change: Partial<BuildingFortification>): void {
  context.state.fortifications[buildingId] = { ...fortificationOf(context, buildingId), ...change };
}

// ---------------------------------------------------------------------------
// Materials and labour
// ---------------------------------------------------------------------------

function whetherDoorCanBeBarred(context: SimContext, building: Building, doorStrength: number, cost: ItemStack[]): ActionResult {
  const { state } = context;
  if (doorStrength >= maxDoorStrength(state)) return refuse('The door is as well barred as it can be.');
  if (sameTile(state.player.tile, building.door)) return refuse('You are standing in the doorway.');
  if (occupantOf(state, building.door)) return refuse('There is something in the doorway.');
  if (livingMonsters(state).some((monster) => !monster.isHallucination && isInside(building, monster.tile))) {
    return refuse('It is already in here with you.');
  }
  const follower = state.player.followerId === null ? undefined : findSurvivor(state, state.player.followerId);
  if (follower?.status === 'follower' && !isInside(building, follower.tile)) return refuse(`${follower.name} is still outside.`);
  return whetherWorkCanStart(context, cost);
}

function whetherWorkCanStart(context: SimContext, cost: ItemStack[]): ActionResult {
  if (context.state.combat) return refuse('Not now.');
  const short = cost.filter(({ item, quantity }) => countToHand(context, item) < quantity);
  if (short.length === 0) return SUCCESS;
  return refuse(describeShortage(short.map((need) => ({ ...need, inHand: countToHand(context, need.item) }))));
}

/** What is wanted and how much of it there is, as a sentence: "You need 5 scrap wood and 6 nails; you have none." */
function describeShortage(short: readonly (ItemStack & { inHand: number })[]): string {
  const nameOf = (item: ItemId): string => ITEMS[item].name.toLowerCase();
  const wanted = listInProse(short.map(({ item, quantity }) => `${quantity} ${nameOf(item)}`));
  const [first] = short;
  if (short.every(({ inHand }) => inHand === 0)) return `You need ${wanted}; you have none.`;
  if (short.length === 1) return `You need ${wanted}; you have only ${first!.inHand}.`;
  return `You need ${wanted}; you have ${listInProse(short.map(({ item, inHand }) => `${inHand || 'no'} ${nameOf(item)}`))}.`;
}

function listInProse(parts: readonly string[]): string {
  return parts.length <= 1 ? parts[0] ?? '' : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)!}`;
}

function isInside(building: Building, tile: GridPoint): boolean {
  return rectContains(building.footprint, tile.x, tile.y);
}

/** The full price for a bare door; for a damaged barricade, a share of it to match the damage. */
function costOfDoor(context: SimContext, doorStrength: number): ItemStack[] {
  const missingShare = Math.max(0, 1 - doorStrength / maxDoorStrength(context.state));
  return withWoodDiscount(context, DOOR_BARRICADE_COST)
    .map(({ item, quantity }) => ({ item, quantity: Math.ceil(quantity * missingShare) }))
    .filter(({ quantity }) => quantity > 0);
}

function withWoodDiscount(context: SimContext, cost: readonly ItemStack[]): ItemStack[] {
  const multiplier = woodCostMultiplier(context.state);
  return cost.map(({ item, quantity }) => ({ item, quantity: item === 'scrap_wood' ? Math.ceil(quantity * multiplier) : quantity }));
}

/** What the player can lay hands on: the pack, and at home the stash as well. */
function countToHand(context: SimContext, item: ItemId): number {
  const inPack = countItem(context.state.player.inventory, item);
  return inPack + (isPlayerHome(context) ? countItem(context.state.base.stash, item) : 0);
}

function payFor(context: SimContext, cost: readonly ItemStack[]): void {
  for (const { item, quantity } of cost) {
    const fromPack = takePlayerItem(context, item, quantity);
    if (fromPack < quantity) removeItem(context.state.base.stash, item, quantity - fromPack);
  }
}

function recoverWood(context: SimContext, cost: readonly ItemStack[], soundness: number): void {
  const paid = withWoodDiscount(context, cost).find(({ item }) => item === 'scrap_wood')?.quantity ?? 0;
  const recovered = Math.floor(paid * BARRICADE_WOOD_RECOVERED * soundness);
  if (recovered > 0) givePlayerItem(context, 'scrap_wood', recovered);
}

function hammer(context: SimContext, minutes: number): void {
  passGameTime(context, minutes);
  if (!hasPerk(context.state, 'carpenter')) makeNoise(context, context.state.player.tile, HAMMERING_NOISE);
}

/** Whether a tile is close enough to a door to strike it. */
export function isAtDoor(building: Building, tile: GridPoint): boolean {
  return distance(building.door, tile) < 2;
}
