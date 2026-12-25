/**
 * Shortcuts for testing a long game, behind the debug panel. Each goes through the
 * same doors as ordinary play wherever it can, so what follows from it is real. The
 * first use marks the save for good; see `DEBUG_USED_FLAG`.
 */
import { GridPoint, distance, inBounds } from '../../core/grid';
import type { ItemStack } from '../../content/defs';
import type { ItemId, MonsterKind } from '../../content/ids';
import { ITEMS, stackSizeOf } from '../../content/items';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { addItem } from '../inventory';
import { isWalkable, livingMonsters, minuteOfDay, nearestFreeTile, occupantOf } from '../queries';
import { MINUTES_PER_DAY, MonsterState } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { announceDawnsAndDusks, passGameTime } from './clock';
import { relocatePlayer, resolveCollapse } from './collapse';
import { killMonster } from './combat/attacks';
import { advanceTurn, currentCombatant, finishCombat, settleIfDecided } from './combat/combatFlow';
import { enemiesInFight, isInFight } from './combat/combatants';
import { breakAway } from './combat/playerCombat';
import { DEBUG_OPTIONS, DebugOption, isDebugOptionOn, markDebugUsed, setDebugOption } from './debugOptions';
import { openInnerDoor } from './innerDoors';
import { spawnMonster, vanishQuietly } from './monsters';
import { givePlayerItem } from './playerItems';
import { experienceToReach, gainExperience } from './progression';
import { stashCapacity } from './stash';
import { MAX_LEVEL } from './tuning';

export type DebugKitTier = 'early' | 'mid' | 'late';

const EARLY_KIT: readonly ItemStack[] = [
  { item: 'hatchet', quantity: 1 }, { item: 'batteries', quantity: 2 }, { item: 'bandage', quantity: 3 },
  { item: 'canned_food', quantity: 3 }, { item: 'scrap_wood', quantity: 10 }, { item: 'nails', quantity: 15 },
];
const MID_KIT: readonly ItemStack[] = [
  { item: 'revolver', quantity: 1 }, { item: 'revolver_rounds', quantity: 12 }, { item: 'crowbar', quantity: 1 },
  { item: 'lockpick_set', quantity: 1 }, { item: 'oil_lantern', quantity: 1 }, { item: 'lamp_oil', quantity: 3 },
  { item: 'first_aid_kit', quantity: 2 }, { item: 'salt_ward', quantity: 3 }, { item: 'molotov', quantity: 2 },
  { item: 'scrap_wood', quantity: 20 }, { item: 'nails', quantity: 30 }, { item: 'scrap_metal', quantity: 8 },
];
const LATE_KIT: readonly ItemStack[] = [
  { item: 'hunting_rifle', quantity: 1 }, { item: 'rifle_rounds', quantity: 10 }, { item: 'fire_axe', quantity: 1 },
  { item: 'revolver', quantity: 1 }, { item: 'revolver_rounds', quantity: 24 }, { item: 'lockpick_set', quantity: 1 },
  { item: 'oil_lantern', quantity: 1 }, { item: 'lamp_oil', quantity: 4 }, { item: 'first_aid_kit', quantity: 3 },
  { item: 'medicine', quantity: 3 }, { item: 'laudanum', quantity: 2 }, { item: 'salt_ward', quantity: 6 },
  { item: 'molotov', quantity: 4 }, { item: 'flare', quantity: 4 }, { item: 'electronics', quantity: 4 },
  { item: 'wire', quantity: 6 }, { item: 'fuel_can', quantity: 1 }, { item: 'fuse', quantity: 1 },
];
const KITS: Record<DebugKitTier, readonly ItemStack[]> = { early: EARLY_KIT, mid: MID_KIT, late: LATE_KIT };

/** How far from a requested tile to look for somewhere to stand. */
const TELEPORT_SEARCH_TILES = 16;
const SPAWN_DIRECTIONS = 16;

// -- Things -----------------------------------------------------------------

/** Puts items in the pack, or in the stash when the pack is full. */
export function debugGiveItem(context: SimContext, item: ItemId, quantity: number): ActionResult {
  if (!Number.isInteger(quantity) || quantity < 1) return refuse('Give at least one.');
  markDebugUsed(context.state);
  const leftOver = givePlayerItem(context, item, quantity);
  const lost = leftOver > 0 ? addItem(context.state.base.stash, item, leftOver, stackSizeOf, stashCapacity(context)) : 0;
  return lost > 0 ? refuse(`No room for ${lost} more ${ITEMS[item].name.toLowerCase()}.`) : SUCCESS;
}

/** Gives what a player might reasonably be carrying at some stage of the game. */
export function debugGiveStarterKit(context: SimContext, tier: DebugKitTier): ActionResult {
  const results = KITS[tier].map(({ item, quantity }) => debugGiveItem(context, item, quantity));
  return results.find((result) => !result.ok) ?? SUCCESS;
}

/** Opens every lock on the island, on buildings and containers alike, and every inner door, sealed or not. */
export function debugUnlockAll(context: SimContext): ActionResult {
  const { state, island } = context;
  markDebugUsed(state);
  state.unlockedBuildings = island.buildings.map((building) => building.id);
  for (const door of island.innerDoors) openInnerDoor(context, door.id);
  for (const interactable of island.interactables) {
    if (interactable.type === 'container' && interactable.lock) (state.interactables[interactable.id] ??= {}).unlocked = true;
  }
  return SUCCESS;
}

/** Opens one inner door, sealed or not. */
export function debugOpenInnerDoor(context: SimContext, innerDoorId: number): ActionResult {
  if (!context.island.innerDoors[innerDoorId]) return refuse('There is no such door.');
  markDebugUsed(context.state);
  return openInnerDoor(context, innerDoorId) ? SUCCESS : refuse('It is open already.');
}

// -- The player -------------------------------------------------------------

/** Sets health exactly. Zero outside a fight brings on a collapse at the next update. */
export function debugSetHealth(context: SimContext, value: number): ActionResult {
  const { player } = context.state;
  markDebugUsed(context.state);
  player.health = clamp(value, 0, player.maxHealth);
  return SUCCESS;
}

/** Sets sanity exactly. Zero outside a fight brings on a collapse at the next update. */
export function debugSetSanity(context: SimContext, value: number): ActionResult {
  const { player } = context.state;
  markDebugUsed(context.state);
  player.sanity = clamp(value, 0, player.maxSanity);
  return SUCCESS;
}

/** Awards experience, with any levels it brings. */
export function debugGrantExperience(context: SimContext, amount: number): ActionResult {
  if (amount <= 0) return refuse('Grant more than nothing.');
  markDebugUsed(context.state);
  gainExperience(context, Math.round(amount), 'Debug');
  return SUCCESS;
}

/** Moves to a level, up or down. Chosen perks are kept; unspent points are worked out afresh. */
export function debugSetLevel(context: SimContext, level: number): ActionResult {
  const { player } = context.state;
  markDebugUsed(context.state);
  const isHigher = level > player.level;
  player.level = clamp(Math.round(level), 1, MAX_LEVEL);
  player.experience = experienceToReach(player.level);
  player.unspentPerkPoints = Math.max(0, player.level - 1 - player.perks.length);
  if (isHigher) context.events.emit('levelGained', { level: player.level });
  return SUCCESS;
}

export function debugGrantPerkPoint(context: SimContext): ActionResult {
  markDebugUsed(context.state);
  context.state.player.unspentPerkPoints += 1;
  return SUCCESS;
}

// -- Place and time ---------------------------------------------------------

/** Puts the player, and any follower, on the nearest free ground to a tile. Leaves any fight. */
export function debugTeleport(context: SimContext, tile: GridPoint): ActionResult {
  if (!inBounds(context.island.size, tile.x, tile.y)) return refuse('That is off the map.');
  const isFree = isWalkable(context, tile.x, tile.y) && !occupantOf(context.state, tile);
  const destination = isFree ? tile : nearestFreeTile(context, tile, TELEPORT_SEARCH_TILES);
  if (!destination) return refuse('There is nowhere to stand near there.');
  markDebugUsed(context.state);
  if (context.state.combat) finishCombat(context, 'fled');
  relocatePlayer(context, destination);
  return SUCCESS;
}

/** Draws the whole map and discovers every site. Sites still teach nothing until they are visited. */
export function debugRevealMap(context: SimContext): ActionResult {
  const { state, island, events } = context;
  markDebugUsed(state);
  state.explored.fill(1);
  const unknown = island.sites.filter((site) => !state.discoveredSites.includes(site.id));
  state.discoveredSites.push(...unknown.map((site) => site.id));
  for (const site of unknown) events.emit('siteDiscovered', { siteId: site.id });
  return SUCCESS;
}

/** Lets time pass until the clock next shows this minute of the day (0 to 1439). Never goes backwards. */
export function debugSetClock(context: SimContext, targetMinuteOfDay: number): ActionResult {
  if (targetMinuteOfDay < 0 || targetMinuteOfDay >= MINUTES_PER_DAY) return refuse('There is no such time of day.');
  const wait = (targetMinuteOfDay - minuteOfDay(context.state) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return debugAdvanceTime(context, wait);
}

/** Lets game minutes pass at once, announcing every dawn and dusk on the way. */
export function debugAdvanceTime(context: SimContext, minutes: number): ActionResult {
  if (context.state.combat) return refuse('Not during a fight.');
  if (minutes < 0) return refuse('Time only goes one way.');
  markDebugUsed(context.state);
  announceDawnsAndDusks(context); // so that the jump is measured from now
  passGameTime(context, minutes);
  announceDawnsAndDusks(context);
  return SUCCESS;
}

// -- Monsters and fights ----------------------------------------------------

/** Puts a monster about this many tiles from the player, going about its usual business. */
export function debugSpawnMonster(context: SimContext, kind: MonsterKind, nearPlayerDistance = 8): ActionResult {
  const tile = freeTileAtDistance(context, nearPlayerDistance);
  if (!tile) return refuse('There is no room for it.');
  markDebugUsed(context.state);
  spawnMonster(context, kind, tile);
  context.events.emit('log', { text: `Debug: ${MONSTERS[kind].name}, ${Math.round(distance(tile, context.state.player.tile))} tiles away.`, tone: 'neutral' });
  return SUCCESS;
}

/** Kills everything within a radius, with all that follows from it. Ends the fight if that decides it. */
export function debugKillNearbyMonsters(context: SimContext, radius: number): ActionResult {
  const { state } = context;
  markDebugUsed(state);
  killAll(context, livingMonsters(state).filter((monster) => distance(monster.tile, state.player.tile) <= radius));
  return SUCCESS;
}

/** Decides the current fight. */
export function debugEndCombat(context: SimContext, outcome: 'victory' | 'fled' | 'defeat'): ActionResult {
  const { state } = context;
  if (!state.combat) return refuse('There is no fight.');
  markDebugUsed(state);
  if (outcome === 'victory') killAll(context, enemiesInFight(state));
  else if (outcome === 'fled') breakAway(context);
  else {
    state.player.health = 0;
    finishCombat(context, 'defeat');
    resolveCollapse(context);
  }
  return SUCCESS;
}

function killAll(context: SimContext, monsters: readonly MonsterState[]): void {
  const { state } = context;
  const acting = currentCombatant(context);
  for (const monster of monsters) {
    if (monster.isHallucination) vanishQuietly(context, monster);
    else {
      monster.health = 0;
      killMonster(context, monster);
    }
  }
  if (!state.combat || settleIfDecided(context)) return;
  if (acting && !isInFight(state, acting)) advanceTurn(context);
}

// -- Options ----------------------------------------------------------------

/** Turns a lasting option on or off. It is kept in the save. */
export function debugSetOption(context: SimContext, option: DebugOption, on: boolean): ActionResult {
  markDebugUsed(context.state);
  setDebugOption(context.state, option, on);
  return SUCCESS;
}

/** The current setting of every option. Reading them does not mark the save. */
export function debugOptions(context: SimContext): Record<DebugOption, boolean> {
  const settings = DEBUG_OPTIONS.map((option) => [option, isDebugOptionOn(context.state, option)] as const);
  return Object.fromEntries(settings) as Record<DebugOption, boolean>;
}

function freeTileAtDistance(context: SimContext, range: number): GridPoint | null {
  const { tile: centre } = context.state.player;
  const start = context.rng.int(0, SPAWN_DIRECTIONS - 1);
  for (let turn = 0; turn < SPAWN_DIRECTIONS; turn++) {
    const angle = ((start + turn) / SPAWN_DIRECTIONS) * Math.PI * 2;
    const tile = { x: Math.round(centre.x + Math.cos(angle) * range), y: Math.round(centre.y + Math.sin(angle) * range) };
    if (isWalkable(context, tile.x, tile.y) && !occupantOf(context.state, tile)) return tile;
  }
  return nearestFreeTile(context, centre, Math.ceil(range));
}

function clamp(value: number, lowest: number, highest: number): number {
  return Math.min(highest, Math.max(lowest, value));
}
