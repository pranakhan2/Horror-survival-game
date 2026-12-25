/**
 * The shape of a fight: how it starts, whose turn it is, who arrives late,
 * and how it ends.
 */
import { distance } from '../../../core/grid';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { findMonster, findSurvivor, livingMonsters, nearestFreeTile, occupantOf } from '../../queries';
import { CombatantRef, MonsterState, PLAYER_ACTION_POINTS, SurvivorState } from '../../types';
import { ActionResult, SUCCESS, refuse } from '../actionResult';
import { resolveCollapse } from '../collapse';
import { isDebugOptionOn } from '../debugOptions';
import { isShutOutFromPlayer } from '../homeBase';
import { findMonsterPath } from '../monsterSenses';
import { haltMover } from '../movers';
import { barricadeBetween, hasOpenLine, hasWindowLine } from '../sightLines';
import { isOpeningGrace, isSettlingIn } from '../pacing';
import { stopRunning } from '../running';
import { setHemmedInNoted, setGoalBeyondDoor, setSecondWindSpent } from '../scratchState';
import { FEAR_OF_FIRE_LINE, MONSTER_REFERENCE, capitalised } from '../narration';
import {
  COMBAT_JOIN_RANGE_TILES, FOLLOWER_ACTION_POINTS, KINDS_AFRAID_OF_FIRE, LONE_GHOUL_FLEE_HEALTH_SHARE,
  MAX_COMBAT_ENEMIES, MONSTER_FLEE_CHANCE, MONSTER_FLEE_HEALTH_SHARE,
  PLAYER_ENGAGE_RANGE_TILES, REINFORCEMENT_RANGE_TILES, SETTLING_IN_MAX_BYSTANDERS, STAGGERED_ACTION_POINT_LOSS, WITHDRAW_SECONDS,
} from '../tuning';
import { addCondition, hasCondition, isNearFire, removeCondition, setStance } from './conditions';
import { tickConditions } from './hazards';
import { PLAYER_REF, enemiesInFight, isInFight, monsterActionPoints, removeFromOrder, survivorAt } from './combatants';
import { mentionIfHemmedIn } from './routes';

/** Kinds that care whether they live. The rest keep coming. */
const KINDS_THAT_MAY_RUN: readonly MonsterState['kind'][] = ['thrall', 'gaunt_hound'];

export interface StartCombatOptions {
  /** The enemy was lying in wait and acts before the player. */
  ambushed?: boolean;
}

/**
 * Begins a fight with the given monsters and every aware or watching one nearby,
 * or, if a fight is already under way, adds the given monsters to it. Without ids,
 * whatever is near enough takes part.
 */
export function startCombat(
  context: SimContext, monsterIds: readonly number[] = [], options: StartCombatOptions = {},
): ActionResult {
  const { state, events } = context;
  if (state.ending) return refuse('It is over.');
  const triggering = monsterIds
    .map((id) => findMonster(state, id))
    .filter((monster): monster is MonsterState => monster !== undefined && monster.mood !== 'dead');
  if (state.combat) return joinFight(context, triggering);

  const enemies = [...triggering, ...bystanders(context, triggering)].slice(0, MAX_COMBAT_ENEMIES);
  if (enemies.length === 0) return refuse('There is nothing here to fight.');

  const ally = allyNearby(context);
  settleBeforeFight(context, enemies, ally);
  state.combat = {
    round: 1, order: initialOrder(enemies, ally, options.ambushed ?? false), turnIndex: 0, actionPointsLeft: 0,
    stances: [], conditions: [], burningTiles: [],
  };
  events.emit('log', { text: options.ambushed ? 'It was waiting for you.' : 'There is no more road between you and it.', tone: 'bad' });
  events.emit('combatStarted', { enemies: enemies.map((monster) => monster.id) });
  beginTurn(context);
  return SUCCESS;
}

/** The player chooses to start a fight with a monster they can see. */
export function engageMonster(context: SimContext, monsterId: number): ActionResult {
  const { state } = context;
  const monster = findMonster(state, monsterId);
  if (!monster || monster.mood === 'dead') return refuse('It is past fighting.');
  if (state.combat) return refuse('You are already fighting.');
  if (distance(state.player.tile, monster.tile) > PLAYER_ENGAGE_RANGE_TILES) return refuse('It is too far away.');
  if (!hasOpenLine(context, state.player.tile, monster.tile) && !hasWindowLine(context, state.player.tile, monster.tile)) return refuse('You have no clear view of it.');
  return startCombat(context, [monsterId]);
}

/** Whoever is acting now, or null outside a fight. */
export function currentCombatant(context: SimContext): CombatantRef | null {
  const { combat } = context.state;
  return combat?.order[combat.turnIndex] ?? null;
}

export function isPlayerTurn(context: SimContext): boolean {
  return currentCombatant(context)?.type === 'player';
}

/** Outside a fight anything is affordable. In one, it must be the player's turn with enough action points left. */
export function refuseUnlessAffordable(context: SimContext, actionCost: number): ActionResult | null {
  const { combat, ending } = context.state;
  if (ending) return refuse('It is over.');
  if (!combat) return null;
  if (!isPlayerTurn(context)) return refuse('It is not your turn.');
  if (combat.actionPointsLeft < actionCost && !isDebugOptionOn(context.state, 'freeActions')) {
    return refuse(`That takes ${actionCost} action points. You have ${combat.actionPointsLeft}.`);
  }
  return null;
}

/** Spends the player's action points, passing the turn when none are left. Does nothing outside a fight. */
export function spendPlayerActionPoints(context: SimContext, actionCost: number): void {
  const { combat } = context.state;
  if (!combat || !isPlayerTurn(context) || isDebugOptionOn(context.state, 'freeActions')) return;
  combat.actionPointsLeft -= actionCost;
  if (combat.actionPointsLeft <= 0) advanceTurn(context);
}

/** Passes the turn to the next combatant, starting a new round after the last. */
export function advanceTurn(context: SimContext): void {
  const { combat } = context.state;
  if (!combat) return;
  combat.turnIndex += 1;
  if (combat.turnIndex >= combat.order.length) {
    combat.round += 1;
    tickConditions(context); // while nobody is acting, so the dead can leave the order safely
    if (settleIfDecided(context)) return;
    combat.turnIndex = 0;
    bringReinforcements(context);
  }
  beginTurn(context);
}

/** Ends the fight if it has been decided. Returns whether it is over. */
export function settleIfDecided(context: SimContext): boolean {
  const { state } = context;
  if (!state.combat) return true;
  if (state.player.health <= 0 || state.player.sanity <= 0) {
    finishCombat(context, 'defeat');
    resolveCollapse(context);
    return true;
  }
  if (enemiesInFight(state).length > 0) return false;
  finishCombat(context, 'victory');
  return true;
}

/** Returns to exploration. Survivors on both sides keep whatever mood the fight left them in. */
export function finishCombat(context: SimContext, outcome: 'victory' | 'fled' | 'defeat'): void {
  const { state, events } = context;
  setSecondWindSpent(state, false);
  setHemmedInNoted(state, false);
  stopRunning(context);
  state.combat = null;
  if (outcome === 'victory') events.emit('log', { text: 'It is quiet again. You had forgotten to breathe.', tone: 'good' });
  events.emit('combatEnded', { outcome });
}

// ---------------------------------------------------------------------------
// Gathering
// ---------------------------------------------------------------------------

/** Monsters close by that are hunting the player or can plainly see them, nearest first. Sleepers are left to sleep. */
function bystanders(context: SimContext, triggering: readonly MonsterState[]): MonsterState[] {
  const { state } = context;
  if (isOpeningGrace(state) || isDebugOptionOn(state, 'unseen')) return [];
  const range = (monster: MonsterState): number => distance(monster.tile, state.player.tile);
  return livingMonsters(state)
    .filter((monster) => !triggering.includes(monster) && range(monster) <= joinRange(context))
    .filter((monster) => !isShutOutFromPlayer(context, monster))
    .filter((monster) => (monster.mood === 'stalking' && canReachFight(context, monster))
      || (monster.mood === 'roaming' && hasOpenLine(context, monster.tile, state.player.tile)))
    .sort((a, b) => range(a) - range(b))
    .slice(0, isSettlingIn(state) ? SETTLING_IN_MAX_BYSTANDERS : undefined);
}

/** Something hunting the player behind a shut door has no part in a fight neither of them could finish. */
function canReachFight(context: SimContext, monster: MonsterState): boolean {
  const { tile } = context.state.player;
  return hasOpenLine(context, monster.tile, tile) || barricadeBetween(context, monster.tile, tile) !== null
    || (monster.kind === 'whisperer' && hasWindowLine(context, monster.tile, tile)) || findMonsterPath(context, monster.tile, tile, 1) !== null;
}

/** How near a hostile thing must be to take part. Less watchful islands leave more of them out of it. */
function joinRange(context: SimContext): number {
  return COMBAT_JOIN_RANGE_TILES * difficultyOf(context.state).monsterAwareness;
}

function allyNearby(context: SimContext): SurvivorState | null {
  const { player } = context.state;
  if (isOpeningGrace(context.state)) return null;
  const follower = player.followerId === null ? undefined : findSurvivor(context.state, player.followerId);
  const canFight = follower !== undefined && follower.status === 'follower' && follower.health > 0
    && distance(follower.tile, player.tile) <= COMBAT_JOIN_RANGE_TILES;
  return canFight ? follower : null;
}

function initialOrder(enemies: readonly MonsterState[], ally: SurvivorState | null, ambushed: boolean): CombatantRef[] {
  const party: CombatantRef[] = ally ? [PLAYER_REF, { type: 'survivor', id: ally.id }] : [PLAYER_REF];
  const toRef = (monster: MonsterState): CombatantRef => ({ type: 'monster', id: monster.id });
  const ambushers = ambushed ? enemies.slice(0, 1) : [];
  const others = enemies.slice(ambushers.length);
  return [...ambushers.map(toRef), ...party, ...others.map(toRef)];
}

/** Everyone stops walking, turns hostile, and stands on a tile of their own. */
function settleBeforeFight(context: SimContext, enemies: readonly MonsterState[], ally: SurvivorState | null): void {
  const { state, island } = context;
  haltMover(state.player);
  state.player.pendingInteractableId = null;
  setGoalBeyondDoor(state, island.size, null);
  if (ally) haltMover(ally);
  makeRoomForPlayer(context);
  for (const monster of enemies) enrol(context, monster);
}

/** People may stand in one spot while exploring; in a fight everyone needs their own. */
function makeRoomForPlayer(context: SimContext): void {
  const { player } = context.state;
  for (let friend = survivorAt(context.state, player.tile); friend; friend = survivorAt(context.state, player.tile)) {
    const tile = nearestFreeTile(context, player.tile);
    if (!tile) return;
    haltMover(friend);
    friend.tile = tile;
  }
}

function enrol(context: SimContext, monster: MonsterState): void {
  if (monster.mood !== 'stalking') context.events.emit('monsterNoticedPlayer', { monsterId: monster.id });
  monster.mood = 'stalking';
  haltMover(monster);
  const occupant = occupantOf(context.state, monster.tile);
  if (occupant && occupant !== monster) monster.tile = nearestFreeTile(context, monster.tile) ?? monster.tile;
}

function joinFight(context: SimContext, monsters: readonly MonsterState[]): ActionResult {
  const { state } = context;
  for (const monster of monsters) {
    const ref: CombatantRef = { type: 'monster', id: monster.id };
    if (isInFight(state, ref)) continue;
    enrol(context, monster);
    state.combat!.order.push(ref);
  }
  return SUCCESS;
}

// ---------------------------------------------------------------------------
// Turns
// ---------------------------------------------------------------------------

function beginTurn(context: SimContext): void {
  const { state, events } = context;
  const combatant = currentCombatant(context);
  if (!state.combat || !combatant) return;
  setStance(state, combatant, null);
  state.combat.actionPointsLeft = actionPointsFor(context, combatant);
  if (hasCondition(state, combatant, 'staggered')) {
    state.combat.actionPointsLeft = Math.max(1, state.combat.actionPointsLeft - STAGGERED_ACTION_POINT_LOSS);
    removeCondition(state, combatant, 'staggered');
  }
  if (combatant.type === 'monster') loseNerve(context, combatant.id);
  events.emit('turnStarted', { combatant });
  if (combatant.type === 'player') mentionIfHemmedIn(context);
}

function actionPointsFor(context: SimContext, combatant: CombatantRef): number {
  if (combatant.type === 'player') return PLAYER_ACTION_POINTS;
  if (combatant.type === 'survivor') return FOLLOWER_ACTION_POINTS;
  const monster = findMonster(context.state, combatant.id);
  return monster ? monsterActionPoints(monster) : 0;
}

/** Badly hurt lesser things sometimes decide to run. */
function loseNerve(context: SimContext, monsterId: number): void {
  const monster = findMonster(context.state, monsterId);
  if (!monster || monster.isHallucination) return;
  shrinkFromFire(context, monster);
  if (!KINDS_THAT_MAY_RUN.includes(monster.kind)) return;
  const isBadlyHurt = monster.health <= MONSTERS[monster.kind].maxHealth * fleeHealthShare(context, monster);
  if (isBadlyHurt && context.rng.chance(MONSTER_FLEE_CHANCE)) monster.mood = 'fleeing';
}

/** Ghouls are brave in company. */
function fleeHealthShare(context: SimContext, monster: MonsterState): number {
  const isLoneGhoul = monster.kind === 'gaunt_hound'
    && !enemiesInFight(context.state).some((other) => other !== monster && other.kind === monster.kind);
  return isLoneGhoul ? LONE_GHOUL_FLEE_HEALTH_SHARE : MONSTER_FLEE_HEALTH_SHARE;
}

/** Things that were wet too long will not stay beside a flame. */
function shrinkFromFire(context: SimContext, monster: MonsterState): void {
  const { state, events } = context;
  if (!KINDS_AFRAID_OF_FIRE.includes(monster.kind) || !isNearFire(state, monster.tile)) return;
  addCondition(state, { type: 'monster', id: monster.id }, 'afraid');
  events.emit('log', { text: `${capitalised(MONSTER_REFERENCE[monster.kind])} ${FEAR_OF_FIRE_LINE}`, tone: 'good' });
}

/** Monsters hunting the player from outside the fight close in between rounds, and join on arrival. */
function bringReinforcements(context: SimContext): void {
  const { state, events } = context;
  if (isOpeningGrace(state) || isSettlingIn(state) || isDebugOptionOn(state, 'unseen')) return;
  for (const monster of livingMonsters(state)) {
    if (monster.mood !== 'stalking' || monster.isHallucination || isShutOutFromPlayer(context, monster)) continue;
    if (isInFight(state, { type: 'monster', id: monster.id })) continue;
    if (distance(monster.tile, state.player.tile) > REINFORCEMENT_RANGE_TILES) continue;
    approachFight(context, monster);
    if (distance(monster.tile, state.player.tile) > joinRange(context)) continue;
    if (enemiesInFight(state).length >= MAX_COMBAT_ENEMIES || !canReachFight(context, monster)) continue;
    joinFight(context, [monster]);
    events.emit('log', { text: 'Something else has heard, and comes in out of the fog.', tone: 'bad' });
  }
}

function approachFight(context: SimContext, monster: MonsterState): void {
  haltMover(monster);
  if (distance(monster.tile, context.state.player.tile) <= joinRange(context)) return;
  const path = findMonsterPath(context, monster.tile, context.state.player.tile, 1) ?? [];
  const steps = path.slice(0, monsterActionPoints(monster));
  const destination = steps.reverse().find((tile) => !occupantOf(context.state, tile));
  if (destination) monster.tile = destination;
}

/** A monster that has got clean away stops being part of the fight. */
export function leaveFight(context: SimContext, monster: MonsterState): void {
  removeFromOrder(context.state, { type: 'monster', id: monster.id });
  monster.thinkTimer = WITHDRAW_SECONDS;
  monster.path = findMonsterPath(context, monster.tile, monster.home, 0) ?? [];
}
