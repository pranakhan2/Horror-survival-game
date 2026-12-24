/**
 * How monsters and the player's follower take their turns, one visible action
 * at a time.
 */
import { GridPoint, chebyshevDistance, distance } from '../../../core/grid';
import type { MonsterAttack } from '../../../content/defs';
import { ITEMS } from '../../../content/items';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { findMonster, findSurvivor, hasLineOfSight } from '../../queries';
import type { CombatantRef, MonsterState, Mover, SurvivorState } from '../../types';
import { MONSTER_ESCAPE_LINE } from '../narration';
import { isRecoiling, setRecoiling } from '../scratchState';
import { FOLLOWER_RETREAT_HEALTH_SHARE, MONSTER_ESCAPED_TILES, OPENING_RANGED_ATTACK_CHANCE, RANGED_PREFERRED_DISTANCE } from '../tuning';
import { followerHitChance, isInWeaponReach, resolveMonsterAttack, resolveWeaponAttack, wieldedWeapon } from './attacks';
import { advanceTurn, currentCombatant, leaveFight, settleIfDecided } from './combatFlow';
import { enemiesInFight, partyInFight, removeFromOrder } from './combatants';
import { actionCostToEnter, flankingTile, nextStepAwayFrom, nextStepTowards, stepOnto } from './combatMovement';

interface Opponent {
  ref: CombatantRef;
  tile: GridPoint;
}

/**
 * Performs exactly one action (a step, an attack, or ending the turn) for whichever
 * monster or follower is acting. Returns false when there is nothing to do:
 * no fight, or it is the player's turn. Call it on a timer so each action can be seen.
 */
export function stepCombat(context: SimContext): boolean {
  const combatant = currentCombatant(context);
  if (!combatant || combatant.type === 'player' || context.state.ending) return false;
  const fight = context.state.combat;
  const acted = combatant.type === 'monster' ? actAsMonster(context, combatant.id) : actAsFollower(context, combatant.id);
  if (context.state.combat !== fight) return true; // the action ended the fight
  if (!acted) advanceTurn(context);
  return true;
}

// ---------------------------------------------------------------------------
// Monsters. Each of these returns whether the monster did something and may act again.
// ---------------------------------------------------------------------------

function actAsMonster(context: SimContext, monsterId: number): boolean {
  const monster = findMonster(context.state, monsterId);
  if (!monster || monster.mood === 'dead') {
    removeFromOrder(context.state, { type: 'monster', id: monsterId });
    settleIfDecided(context);
    return false;
  }
  if (isRecoiling(context.state, monster.id)) return recoil(context, monster);
  if (monster.mood === 'fleeing') return runAway(context, monster);
  return hunt(context, monster);
}

function hunt(context: SimContext, monster: MonsterState): boolean {
  const target = nearestTo(monster.tile, partyInFight(context.state));
  const attack = chooseAttack(context, monster, target.tile);
  if (shouldKeepDistance(context, monster, target.tile, attack)
    && tryStepAway(context, monster, [target.tile], livesInMarsh(monster))) return true;
  if (attack) return strike(context, monster, target, attack);
  if (isInPosition(context, monster, target.tile)) return false; // out of action points
  return tryStep(context, monster, stepTowardsPrey(context, monster, target.tile), livesInMarsh(monster));
}

function strike(context: SimContext, monster: MonsterState, target: Opponent, attack: MonsterAttack): boolean {
  context.state.combat!.actionPointsLeft -= attack.actionCost;
  resolveMonsterAttack(context, monster, target, attack);
  if (settleIfDecided(context)) return true;
  return !monster.isHallucination; // a figment is gone once it has struck
}

/**
 * What to do from here, if anything. Things with claws use them when adjacent and
 * otherwise mean to close in, though they may open their turn with a word or a
 * wonder from where they stand. Things without claws strike from afar.
 */
function chooseAttack(context: SimContext, monster: MonsterState, target: GridPoint): MonsterAttack | null {
  const { actionPoints, attacks } = MONSTERS[monster.kind];
  const { actionPointsLeft } = context.state.combat!;
  const usable = attacks.filter(
    (attack) => attack.actionCost <= actionPointsLeft && isInAttackReach(context, monster, attack, target));
  if (usable.length === 0) return null;
  const upClose = usable.filter((attack) => attack.range === 1);
  if (upClose.length > 0) return context.rng.pick(upClose);
  if (fightsOnlyFromAfar(monster)) return context.rng.pick(usable);
  const isTurnStart = actionPointsLeft === actionPoints;
  const isAdjacent = chebyshevDistance(monster.tile, target) === 1;
  return isTurnStart && !isAdjacent && context.rng.chance(OPENING_RANGED_ATTACK_CHANCE) ? context.rng.pick(usable) : null;
}

function fightsOnlyFromAfar(monster: MonsterState): boolean {
  return MONSTERS[monster.kind].attacks.every((attack) => attack.range > 1);
}

function isInAttackReach(context: SimContext, monster: MonsterState, attack: MonsterAttack, target: GridPoint): boolean {
  return chebyshevDistance(monster.tile, target) <= attack.range && hasLineOfSight(context.island, monster.tile, target);
}

/** Whether the monster already stands where it wants to fight from. */
function isInPosition(context: SimContext, monster: MonsterState, target: GridPoint): boolean {
  const preferred = MONSTERS[monster.kind].attacks.filter((attack) => fightsOnlyFromAfar(monster) || attack.range === 1);
  return preferred.some((attack) => isInAttackReach(context, monster, attack, target));
}

/** The Colour has no wish to be touched: it drifts back while it can still afford to strike. */
function shouldKeepDistance(
  context: SimContext, monster: MonsterState, target: GridPoint, attack: MonsterAttack | null,
): boolean {
  if (!fightsOnlyFromAfar(monster) || distance(monster.tile, target) >= RANGED_PREFERRED_DISTANCE) return false;
  return !attack || context.state.combat!.actionPointsLeft > attack.actionCost;
}

function stepTowardsPrey(context: SimContext, monster: MonsterState, target: GridPoint): GridPoint | null {
  if (monster.kind === 'gaunt_hound') {
    const packmates = enemiesInFight(context.state).filter((other) => other !== monster && other.kind === monster.kind);
    const flank = flankingTile(context, target, packmates.map((packmate) => packmate.tile));
    const step = flank && nextStepTowards(context, monster.tile, flank, 0);
    if (step) return step;
  }
  return nextStepTowards(context, monster.tile, target);
}

/** Driven back by a flare or the Elder Sign: the whole turn goes on getting away from it. */
function recoil(context: SimContext, monster: MonsterState): boolean {
  if (tryStepAway(context, monster, partyTiles(context), livesInMarsh(monster))) return true;
  setRecoiling(context.state, monster.id, false);
  return false;
}

function runAway(context: SimContext, monster: MonsterState): boolean {
  const threats = partyInFight(context.state);
  if (distance(monster.tile, nearestTo(monster.tile, threats).tile) >= MONSTER_ESCAPED_TILES) {
    leaveFight(context, monster);
    context.events.emit('log', { text: MONSTER_ESCAPE_LINE, tone: 'neutral' });
    settleIfDecided(context);
    return false;
  }
  if (tryStepAway(context, monster, partyTiles(context), livesInMarsh(monster))) return true;
  if (context.state.combat!.actionPointsLeft === MONSTERS[monster.kind].actionPoints) {
    monster.mood = 'stalking'; // cornered from the start of its turn: it turns and fights
    return hunt(context, monster);
  }
  return false;
}

function livesInMarsh(monster: MonsterState): boolean {
  return monster.kind === 'mire_lurker';
}

function partyTiles(context: SimContext): GridPoint[] {
  return partyInFight(context.state).map((member) => member.tile);
}

// ---------------------------------------------------------------------------
// The follower
// ---------------------------------------------------------------------------

function actAsFollower(context: SimContext, survivorId: number): boolean {
  const follower = findSurvivor(context.state, survivorId);
  if (!follower || follower.status === 'dead') {
    removeFromOrder(context.state, { type: 'survivor', id: survivorId });
    return false;
  }
  const enemies = enemiesInFight(context.state);
  const isFrightened = follower.health < follower.maxHealth * FOLLOWER_RETREAT_HEALTH_SHARE;
  if (isFrightened && tryStepAway(context, follower, enemies.map((enemy) => enemy.tile))) return true;
  return defendPlayer(context, follower, nearestTo(follower.tile, enemies));
}

function defendPlayer(context: SimContext, follower: SurvivorState, enemy: MonsterState): boolean {
  const combat = context.state.combat!;
  const weapon = wieldedWeapon(usableByFollower(follower));
  if (!isInWeaponReach(context, follower.tile, enemy.tile, weapon.stats)) {
    return tryStep(context, follower, nextStepTowards(context, follower.tile, enemy.tile));
  }
  if (combat.actionPointsLeft < weapon.stats.actionCost) return false;
  combat.actionPointsLeft -= weapon.stats.actionCost;
  const hitChance = followerHitChance(follower, weapon.stats, enemy.tile);
  resolveWeaponAttack(context, { type: 'survivor', id: follower.id }, enemy, weapon, hitChance);
  settleIfDecided(context);
  return true;
}

/** Followers keep their own ammunition and never throw things past the player's ear. */
function usableByFollower(follower: SurvivorState): SurvivorState['weapon'] {
  return follower.weapon && ITEMS[follower.weapon].weapon?.style !== 'thrown' ? follower.weapon : null;
}

// ---------------------------------------------------------------------------
// Shared movement
// ---------------------------------------------------------------------------

function tryStepAway(context: SimContext, mover: Mover, threats: readonly GridPoint[], ignoresMarsh = false): boolean {
  return tryStep(context, mover, nextStepAwayFrom(context, mover.tile, threats), ignoresMarsh);
}

/** Takes a step if there is one and it can be paid for. */
function tryStep(context: SimContext, mover: Mover, tile: GridPoint | null, ignoresMarsh = false): boolean {
  if (!tile) return false;
  const combat = context.state.combat!;
  const cost = actionCostToEnter(context, tile, ignoresMarsh);
  if (cost > combat.actionPointsLeft) return false;
  combat.actionPointsLeft -= cost;
  stepOnto(mover, tile);
  return true;
}

function nearestTo<Candidate extends { tile: GridPoint }>(from: GridPoint, candidates: readonly Candidate[]): Candidate {
  return candidates.reduce((best, candidate) => (distance(candidate.tile, from) < distance(best.tile, from) ? candidate : best));
}
