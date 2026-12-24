/**
 * How monsters and the player's follower take their turns, one visible action
 * at a time.
 */
import { GridPoint, NEIGHBOUR_STEPS, chebyshevDistance, distance, tileIndex } from '../../../core/grid';
import type { MonsterAttack } from '../../../content/defs';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { findMonster, findSurvivor } from '../../queries';
import type { Building } from '../../../world/types';
import type { CombatantRef, MonsterState, SurvivorState } from '../../types';
import { batterDoor, isAtDoor } from '../fortifications';
import { ACOLYTE_BRACE_LINE, MONSTER_ESCAPE_LINE } from '../narration';
import { barricadeBetween, hasOpenLine, hasWindowLine } from '../sightLines';
import {
  ACOLYTE_BRACE_CHANCE, ACOLYTE_BRACE_HEALTH_SHARE, FOLLOWER_RETREAT_HEALTH_SHARE, GUARD_MIN_ACTION_COST, KINDS_THAT_CROSS_FIRE,
  MONSTER_ESCAPED_TILES, OPENING_RANGED_ATTACK_CHANCE, RANGED_PREFERRED_DISTANCE,
} from '../tuning';
import { resolveMonsterAttack, resolveWeaponAttack } from './attacks';
import { advanceTurn, currentCombatant, leaveFight, settleIfDecided } from './combatFlow';
import { enemiesInFight, isInFight, moverOf, partyInFight, removeFromOrder } from './combatants';
import { actionCostToEnter, canStep, flankingTile, nextStepAwayFrom, nextStepOutOfFire, nextStepTowards, stepsTo, tilesWithinReach } from './combatMovement';
import { hasCondition, isBurning, setStance } from './conditions';
import { areOpposite, isInAttackReach, isInWeaponReach } from './odds';
import { stepOutOfTheWay, wouldPlugWay } from './routes';
import { meleeAttackOf, monstersProvokedBy, stepWithReactions, weaponInHand } from './reactions';

interface Opponent {
  ref: CombatantRef;
  tile: GridPoint;
}

/**
 * Performs exactly one action (a step, an attack, a blow on a door, or ending the turn) for whichever
 * monster or follower is acting. Returns false when there is nothing to do:
 * no fight, or it is the player's turn. A step may draw a free attack from whoever it passes. Call it on a timer so each action can be seen.
 */
export function stepCombat(context: SimContext): boolean {
  const combatant = currentCombatant(context);
  if (!combatant || combatant.type === 'player' || context.state.ending) return false;
  const fight = context.state.combat;
  const acted = combatant.type === 'monster' ? actAsMonster(context, combatant.id) : actAsFollower(context, combatant.id);
  if (context.state.combat !== fight) return true; // the action ended the fight
  // Whoever died of their own step has left the order, and cannot act again.
  if (!acted || !isInFight(context.state, combatant)) advanceTurn(context);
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
  if (isBurning(context.state, monster.tile) && !crossesFire(monster)
    && tryStep(context, refOf(monster), nextStepOutOfFire(context, monster.tile))) return true;
  if (hasCondition(context.state, refOf(monster), 'afraid')) return cower(context, monster);
  if (monster.mood === 'fleeing') return runAway(context, monster);
  return hunt(context, monster);
}

function hunt(context: SimContext, monster: MonsterState): boolean {
  const target = nearestTo(monster.tile, partyInFight(context.state));
  const attack = chooseAttack(context, monster, target.tile);
  if (shouldKeepDistance(context, monster, target.tile, attack) && tryStepAway(context, refOf(monster), [target.tile])) return true;
  if (attack && circleBehind(context, monster, target.tile, attack)) return true;
  if (attack) return strike(context, monster, target, attack);
  if (isInPosition(context, monster, target.tile) || isLyingLow(context, monster)) return spendRemainder(context, monster);
  const barred = meleeAttackOf(monster) ? barricadeBetween(context, monster.tile, target.tile) : null;
  if (barred) return breakIn(context, monster, barred);
  if (tryStep(context, refOf(monster), stepTowardsPrey(context, monster, target.tile))) return true;
  const fromHere = affordableAttacks(context, monster, target.tile)[0]; // the way is shut: a word will have to do
  return fromHere ? strike(context, monster, target, fromHere) : false;
}

/** A ghoul beside its prey slips round to the far side of it from a packmate, if it could still bite from there. */
function circleBehind(context: SimContext, monster: MonsterState, target: GridPoint, attack: MonsterAttack): boolean {
  if (monster.kind !== 'gaunt_hound') return false;
  const packmates = packmatesOf(context, monster);
  if (packmates.some((packmate) => areOpposite(monster.tile, packmate, target))) return false;
  const flank = flankingTile(context, target, packmates);
  if (!flank) return false;
  const pointsToSpare = context.state.combat!.actionPointsLeft - attack.actionCost;
  const wayRound = tilesWithinReach(context, monster.tile, pointsToSpare).get(tileIndex(context.island.size, flank.x, flank.y));
  return wayRound !== undefined && tryStep(context, refOf(monster), stepsTo(wayRound)[0] ?? null);
}

function packmatesOf(context: SimContext, monster: MonsterState): GridPoint[] {
  return enemiesInFight(context.state).filter((other) => other !== monster && other.kind === monster.kind).map((other) => other.tile);
}

/** Too few points left to strike. Some still find a use for them. */
function spendRemainder(context: SimContext, monster: MonsterState): boolean {
  if (monster.kind === 'whisperer') return tryStep(context, refOf(monster), hidingTile(context, monster));
  const isHurt = monster.health <= MONSTERS[monster.kind].maxHealth * ACOLYTE_BRACE_HEALTH_SHARE;
  if (monster.kind === 'thrall' && isHurt && context.rng.chance(ACOLYTE_BRACE_CHANCE)) {
    setStance(context.state, refOf(monster), 'braced');
    context.events.emit('log', { text: ACOLYTE_BRACE_LINE, tone: 'neutral' });
  }
  return false;
}

/** A step that puts the Colour out of sight once it has struck, if there is one to hand. */
function hidingTile(context: SimContext, monster: MonsterState): GridPoint | null {
  const hidden = NEIGHBOUR_STEPS
    .map((step) => ({ x: monster.tile.x + step.x, y: monster.tile.y + step.y }))
    .find((tile) => canStep(context, monster.tile, tile) && isOutOfSight(context, tile));
  return hidden ?? null;
}

/** The Colour, out of sight and without the strength to strike again, stays where it is. */
function isLyingLow(context: SimContext, monster: MonsterState): boolean {
  const cheapest = Math.min(...MONSTERS[monster.kind].attacks.map((attack) => attack.actionCost));
  return monster.kind === 'whisperer' && context.state.combat!.actionPointsLeft < cheapest && isOutOfSight(context, monster.tile);
}

function isOutOfSight(context: SimContext, tile: GridPoint): boolean {
  return partyTiles(context).every((member) => !hasOpenLine(context, member, tile) && !hasWindowLine(context, member, tile));
}

/** Goes to a barred door and strikes at it, for the price of striking at anything else. */
function breakIn(context: SimContext, monster: MonsterState, building: Building): boolean {
  if (!isAtDoor(building, monster.tile)) {
    return tryStep(context, refOf(monster), nextStepTowards(context, monster.tile, building.door, { crossesFire: crossesFire(monster) }));
  }
  const combat = context.state.combat!;
  const blow = meleeAttackOf(monster);
  if (!blow || blow.actionCost > combat.actionPointsLeft) return false;
  combat.actionPointsLeft -= blow.actionCost;
  batterDoor(context, building, context.rng.int(blow.minDamage, blow.maxDamage));
  return true;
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
  const { actionPoints } = MONSTERS[monster.kind];
  const { actionPointsLeft } = context.state.combat!;
  const usable = affordableAttacks(context, monster, target);
  if (usable.length === 0) return null;
  const upClose = usable.filter((attack) => attack.range === 1);
  if (upClose.length > 0) return context.rng.pick(upClose);
  if (fightsOnlyFromAfar(monster)) return context.rng.pick(usable);
  const isTurnStart = actionPointsLeft === actionPoints;
  const isAdjacent = chebyshevDistance(monster.tile, target) === 1;
  return isTurnStart && !isAdjacent && context.rng.chance(OPENING_RANGED_ATTACK_CHANCE) ? context.rng.pick(usable) : null;
}

function affordableAttacks(context: SimContext, monster: MonsterState, target: GridPoint): MonsterAttack[] {
  const { actionPointsLeft } = context.state.combat!;
  return MONSTERS[monster.kind].attacks.filter(
    (attack) => attack.actionCost <= actionPointsLeft && isInAttackReach(context, monster, attack, target));
}

function fightsOnlyFromAfar(monster: MonsterState): boolean {
  return MONSTERS[monster.kind].attacks.every((attack) => attack.range > 1);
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
    const flank = flankingTile(context, target, packmatesOf(context, monster));
    const step = flank && nextStepTowards(context, monster.tile, flank, { stopWithin: 0 });
    if (step) return step;
  }
  return nextStepTowards(context, monster.tile, target, { crossesFire: crossesFire(monster) });
}

/** Afraid: the whole turn goes on getting away. Cornered against its prey, it lashes out. */
function cower(context: SimContext, monster: MonsterState): boolean {
  if (tryStepAway(context, refOf(monster), partyTiles(context))) return true;
  const target = nearestTo(monster.tile, partyInFight(context.state));
  const isUntouched = context.state.combat!.actionPointsLeft === MONSTERS[monster.kind].actionPoints;
  const claws = meleeAttackOf(monster);
  const isCornered = isUntouched && claws !== undefined && isInAttackReach(context, monster, claws, target.tile);
  return isCornered ? strike(context, monster, target, claws) : false;
}

function runAway(context: SimContext, monster: MonsterState): boolean {
  const threats = partyInFight(context.state);
  if (distance(monster.tile, nearestTo(monster.tile, threats).tile) >= MONSTER_ESCAPED_TILES) {
    leaveFight(context, monster);
    context.events.emit('log', { text: MONSTER_ESCAPE_LINE, tone: 'neutral' });
    settleIfDecided(context);
    return false;
  }
  if (tryStepAway(context, refOf(monster), partyTiles(context))) return true;
  if (context.state.combat!.actionPointsLeft === MONSTERS[monster.kind].actionPoints) {
    monster.mood = 'stalking'; // cornered from the start of its turn: it turns and fights
    return hunt(context, monster);
  }
  return false;
}

function refOf(monster: MonsterState): CombatantRef {
  return { type: 'monster', id: monster.id };
}

function crossesFire(monster: MonsterState): boolean {
  return KINDS_THAT_CROSS_FIRE.includes(monster.kind);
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
  if (isFrightened && retreat(context, follower, enemies.map((enemy) => enemy.tile))) return true;
  return defendPlayer(context, follower, nearestTo(follower.tile, enemies));
}

/** Backs away from danger, but never by turning its back on something with claws. */
function retreat(context: SimContext, follower: SurvivorState, threats: readonly GridPoint[]): boolean {
  const ref: CombatantRef = { type: 'survivor', id: follower.id };
  const step = nextStepAwayFrom(context, follower.tile, threats);
  if (!step || monstersProvokedBy(context, ref, follower.tile, step).length > 0 || wouldPlugWay(context, follower, step)) return false;
  return tryStep(context, ref, step);
}

/** The next step towards an enemy, unless it would end the turn in the only way through with the player behind. */
function considerateStep(context: SimContext, follower: SurvivorState, enemy: GridPoint): GridPoint | null {
  const step = nextStepTowards(context, follower.tile, enemy, { swapsWithSurvivors: true });
  if (!step || wouldPlugWay(context, follower, follower.tile) || !wouldPlugWay(context, follower, step)) return step;
  const pointsAfter = context.state.combat!.actionPointsLeft - actionCostToEnter(context, step);
  const beyond = nextStepTowards(context, step, enemy, { swapsWithSurvivors: true });
  const passesThrough = beyond !== null && actionCostToEnter(context, beyond) <= pointsAfter && !wouldPlugWay(context, follower, beyond);
  return passesThrough ? step : null;
}

/** Closes with the nearest enemy and strikes it. With points to spare and nothing in reach, stands on guard. */
function defendPlayer(context: SimContext, follower: SurvivorState, enemy: MonsterState): boolean {
  const combat = context.state.combat!;
  const ref: CombatantRef = { type: 'survivor', id: follower.id };
  const weapon = weaponInHand(context, ref);
  if (wouldPlugWay(context, follower, follower.tile)
    && tryStep(context, ref, stepOutOfTheWay(context, follower, combat.actionPointsLeft, enemy.tile))) return true;
  if (!isInWeaponReach(context, follower.tile, enemy.tile, weapon.stats)) {
    if (tryStep(context, ref, considerateStep(context, follower, enemy.tile))) return true;
    if (combat.actionPointsLeft >= GUARD_MIN_ACTION_COST) setStance(context.state, ref, 'guarding');
    return false;
  }
  if (combat.actionPointsLeft < weapon.stats.actionCost) return false;
  combat.actionPointsLeft -= weapon.stats.actionCost;
  resolveWeaponAttack(context, ref, enemy, weapon);
  settleIfDecided(context);
  return true;
}

// ---------------------------------------------------------------------------
// Shared movement
// ---------------------------------------------------------------------------

function tryStepAway(context: SimContext, who: CombatantRef, threats: readonly GridPoint[]): boolean {
  return tryStep(context, who, nextStepAwayFrom(context, moverOf(context.state, who)!.tile, threats));
}

/**
 * Takes a step if there is one and it can be paid for, and settles the fight if the
 * step decided it. Returns whether a step was tried, not whether it was survived.
 */
function tryStep(context: SimContext, who: CombatantRef, tile: GridPoint | null): boolean {
  if (!tile) return false;
  const combat = context.state.combat!;
  const cost = actionCostToEnter(context, tile, livesInMarsh(context, who));
  if (cost > combat.actionPointsLeft) return false;
  combat.actionPointsLeft -= cost;
  stepWithReactions(context, who, tile);
  settleIfDecided(context);
  return true;
}

function livesInMarsh(context: SimContext, who: CombatantRef): boolean {
  return who.type === 'monster' && findMonster(context.state, who.id)?.kind === 'mire_lurker';
}

function nearestTo<Candidate extends { tile: GridPoint }>(from: GridPoint, candidates: readonly Candidate[]): Candidate {
  return candidates.reduce((best, candidate) => (distance(candidate.tile, from) < distance(best.tile, from) ? candidate : best));
}
