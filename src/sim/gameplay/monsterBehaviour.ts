/**
 * What monsters do while the player explores: lie still, wander, notice, stalk,
 * lose interest and go home. A stalker that gets close starts a fight. Before the
 * family home is found they only keep their distance; see shyMonsters.ts.
 */
import { distance, facingAngle } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { livingMonsters } from '../queries';
import { GAME_MINUTES_PER_SECOND, MonsterState } from '../types';
import type { Building } from '../../world/types';
import { startCombat } from './combat/combatFlow';
import { isDebugOptionOn } from './debugOptions';
import { batterDoor, isAtDoor } from './fortifications';
import { isHomeTile, isShutOutFromPlayer } from './homeBase';
import { leaveHouse } from './intruders';
import { findMonsterPath, hasClearViewOfPlayer, noticesPlayer } from './monsterSenses';
import { dispelHallucination, vanishQuietly } from './monsters';
import { advanceAlongPath } from './movers';
import { NOTICE_LINES } from './narration';
import { isOpeningGrace } from './pacing';
import { changeSanity } from './playerCondition';
import { hasHeadStart } from './scratchState';
import { isWithinShyDistance, keepDistance } from './shyMonsters';
import { barricadeBetween, hasOpenLine, hasWindowLine } from './sightLines';
import {
  BATTERING_MEMORY_DRAIN, BATTER_INTERVAL_SECONDS, BLOCKED_MEMORY_PENALTY_SECONDS, ENGAGE_RANGE_TILES, FAR_MEMORY_DRAIN, HALLUCINATION_TOUCH_SANITY,
  KINDS_THAT_WAIT_TO_BE_FACED,
  LOSE_INTEREST_RANGE_TILES, ROAM_RADIUS_TILES, ROAM_THINK_MAX_SECONDS, ROAM_THINK_MIN_SECONDS,
  SIMULATION_RANGE_TILES, STALK_MEMORY_SECONDS, STALK_SPEED_MULTIPLIER, WITHDRAW_SECONDS,
} from './tuning';

/** Close enough to touch. */
const ARM_REACH_TILES = 1.5;

/** Runs every nearby monster for a moment. Stops early if one of them starts a fight. */
export function updateMonsters(context: SimContext, seconds: number): void {
  for (const monster of livingMonsters(context.state)) {
    if (distance(monster.tile, context.state.player.tile) > SIMULATION_RANGE_TILES) continue;
    updateMonster(context, monster, seconds);
    if (context.state.combat) return;
  }
}

function updateMonster(context: SimContext, monster: MonsterState, seconds: number): void {
  if (monster.isHallucination) return haunt(context, monster, seconds);
  if (isOpeningGrace(context.state)) {
    if (!keepDistance(context, monster, seconds)) roam(context, monster, seconds);
    return;
  }
  if (isHomeTile(context, monster.tile) && monster.mood !== 'stalking') return prowlHouse(context, monster, seconds);
  switch (monster.mood) {
    case 'dormant':
      if (noticesPlayer(context, monster)) notice(context, monster);
      return;
    case 'roaming':
      if (noticesPlayer(context, monster)) notice(context, monster);
      else roam(context, monster, seconds);
      return;
    case 'stalking': return stalk(context, monster, seconds);
    case 'fleeing': return withdraw(context, monster, seconds);
    case 'dead': return;
  }
}

/** Inside the family home it is either after the player or on its way out; it never settles there. */
function prowlHouse(context: SimContext, monster: MonsterState, seconds: number): void {
  if (monster.mood === 'dormant') monster.mood = 'roaming';
  if (monster.mood === 'roaming' && noticesPlayer(context, monster)) return notice(context, monster);
  leaveHouse(context, monster, seconds);
}

function notice(context: SimContext, monster: MonsterState): void {
  monster.mood = 'stalking';
  monster.thinkTimer = STALK_MEMORY_SECONDS;
  finishCurrentStepOnly(monster);
  context.events.emit('monsterNoticedPlayer', { monsterId: monster.id });
  context.events.emit('log', { text: NOTICE_LINES[monster.kind], tone: 'eerie' });
}

function roam(context: SimContext, monster: MonsterState, seconds: number): void {
  advanceAlongPath(context, monster, seconds, MONSTERS[monster.kind].roamSpeed);
  monster.thinkTimer -= seconds;
  if (monster.thinkTimer > 0 || monster.path.length > 0) return;
  monster.thinkTimer = context.rng.range(ROAM_THINK_MIN_SECONDS, ROAM_THINK_MAX_SECONDS);
  const wanderGoal = {
    x: monster.home.x + context.rng.int(-ROAM_RADIUS_TILES, ROAM_RADIUS_TILES),
    y: monster.home.y + context.rng.int(-ROAM_RADIUS_TILES, ROAM_RADIUS_TILES),
  };
  if (isOpeningGrace(context.state) && isWithinShyDistance(context, wanderGoal)) return;
  monster.path = findMonsterPath(context, monster.tile, wanderGoal, 0) ?? [];
}

function stalk(context: SimContext, monster: MonsterState, seconds: number): void {
  if (isDebugOptionOn(context.state, 'unseen')) return giveUp(context, monster);
  const canSeePlayer = hasClearViewOfPlayer(context, monster);
  const range = distance(monster.tile, context.state.player.tile);
  const barredBuilding = canHopeToBreakIn(context, monster) ? barricadeBetween(context, monster.tile, context.state.player.tile) : null;
  const isBattering = barredBuilding !== null && isAtDoor(barredBuilding, monster.tile);
  updateMemory(monster, canSeePlayer, range, seconds * (isBattering ? BATTERING_MEMORY_DRAIN : 1));
  if (monster.thinkTimer <= 0) return giveUp(context, monster);
  if (hasHeadStart(context.state)) return;
  if (canStartFight(context, monster, range)) {
    startCombat(context, [monster.id], { ambushed: MONSTERS[monster.kind].ambusher });
    return;
  }
  if (barredBuilding) return besiege(context, monster, barredBuilding, seconds);
  if (monster.progress === 0) replanPursuit(context, monster);
  advanceAlongPath(context, monster, seconds, stalkingSpeed(monster));
}

function stalkingSpeed(monster: MonsterState): number {
  return MONSTERS[monster.kind].roamSpeed * STALK_SPEED_MULTIPLIER;
}

/** Nothing tries the door of the family home until it has been breached. */
function canHopeToBreakIn(context: SimContext, monster: MonsterState): boolean {
  return !isShutOutFromPlayer(context, monster);
}

/** A stalker needs a clear way to its prey; only the Colour is content with a window. */
function canStartFight(context: SimContext, monster: MonsterState, range: number): boolean {
  if (!canHopeToBreakIn(context, monster)) return false;
  const { tile } = context.state.player;
  if (range <= ENGAGE_RANGE_TILES && hasOpenLine(context, monster.tile, tile)) return true;
  return monster.kind === 'whisperer' && range <= longestReach(monster) && hasWindowLine(context, monster.tile, tile);
}

function longestReach(monster: MonsterState): number {
  return Math.max(...MONSTERS[monster.kind].attacks.map((attack) => attack.range));
}

/** Goes to the barred door and beats on it until one of them gives up. */
function besiege(context: SimContext, monster: MonsterState, building: Building, seconds: number): void {
  if (!isAtDoor(building, monster.tile)) {
    const destination = monster.path[monster.path.length - 1];
    if (monster.progress === 0 && !(destination && isAtDoor(building, destination))) {
      monster.path = findMonsterPath(context, monster.tile, building.door, 1) ?? [];
      if (monster.path.length === 0) monster.thinkTimer -= BLOCKED_MEMORY_PENALTY_SECONDS;
    }
    advanceAlongPath(context, monster, seconds, stalkingSpeed(monster));
    return;
  }
  finishCurrentStepOnly(monster);
  if (monster.progress > 0) return advanceAlongPath(context, monster, seconds, stalkingSpeed(monster));
  monster.facing = facingAngle(monster.tile, building.door);
  const blow = MONSTERS[monster.kind].attacks.find((attack) => attack.range === 1);
  if (blow && isMomentToStrike(context, monster, seconds)) {
    batterDoor(context, building, context.rng.int(blow.minDamage, blow.maxDamage));
  }
}

/** Each monster strikes on its own beat of the clock, so that several do not fall in time. */
function isMomentToStrike(context: SimContext, monster: MonsterState, seconds: number): boolean {
  const beat = (minute: number): number => Math.floor(minute / GAME_MINUTES_PER_SECOND / BATTER_INTERVAL_SECONDS + monster.id * 0.37);
  const now = context.state.clockMinutes;
  return beat(now) !== beat(now - seconds * GAME_MINUTES_PER_SECOND);
}

/** Seeing the player refreshes a stalker's memory; losing them, or falling far behind, lets it fade. */
function updateMemory(monster: MonsterState, canSeePlayer: boolean, range: number, seconds: number): void {
  const isFar = range > LOSE_INTEREST_RANGE_TILES;
  if (canSeePlayer && !isFar) monster.thinkTimer = Math.max(monster.thinkTimer, STALK_MEMORY_SECONDS);
  else monster.thinkTimer -= seconds * (isFar ? FAR_MEMORY_DRAIN : 1);
}

/** Points the path at the player again whenever they have moved away from its end. */
function replanPursuit(context: SimContext, monster: MonsterState): void {
  const playerTile = context.state.player.tile;
  const destination = monster.path[monster.path.length - 1];
  if (destination && distance(destination, playerTile) <= ARM_REACH_TILES) return;
  const path = findMonsterPath(context, monster.tile, playerTile, 1);
  if (!path) monster.thinkTimer -= BLOCKED_MEMORY_PENALTY_SECONDS;
  monster.path = path ?? [];
}

function giveUp(context: SimContext, monster: MonsterState): void {
  monster.mood = 'fleeing';
  monster.thinkTimer = WITHDRAW_SECONDS;
  monster.progress = 0;
  monster.path = findMonsterPath(context, monster.tile, monster.home, 0) ?? [];
}

/** Walks home paying the player no attention, then goes back to wandering, or to its post. */
function withdraw(context: SimContext, monster: MonsterState, seconds: number): void {
  advanceAlongPath(context, monster, seconds, MONSTERS[monster.kind].roamSpeed);
  monster.thinkTimer -= seconds;
  if (monster.thinkTimer <= 0) monster.mood = KINDS_THAT_WAIT_TO_BE_FACED.includes(monster.kind) ? 'dormant' : 'roaming';
}

/** A figment closes in, and is gone on arrival or when its time runs out. */
function haunt(context: SimContext, monster: MonsterState, seconds: number): void {
  monster.thinkTimer -= seconds;
  if (monster.thinkTimer <= 0) return vanishQuietly(context, monster);
  if (distance(monster.tile, context.state.player.tile) <= ARM_REACH_TILES) {
    changeSanity(context, -HALLUCINATION_TOUCH_SANITY);
    dispelHallucination(context, monster);
    return;
  }
  if (monster.progress === 0) replanPursuit(context, monster);
  advanceAlongPath(context, monster, seconds, MONSTERS[monster.kind].roamSpeed);
}

function finishCurrentStepOnly(monster: MonsterState): void {
  monster.path = monster.progress > 0 ? monster.path.slice(0, 1) : [];
}
