/**
 * Stances, lingering conditions and burning ground: reading and changing them.
 * What they do each round is in hazards.ts.
 */
import { GridPoint, chebyshevDistance, sameTile } from '../../../core/grid';
import type { SimContext } from '../../context';
import { findMonster } from '../../queries';
import type { CombatCondition, CombatStance, CombatantRef, GameState } from '../../types';
import { CONDITION_ROUNDS, KINDS_NEVER_BLEEDING, KINDS_NEVER_STAGGERED } from '../tuning';
import { PLAYER_REF, sameCombatant } from './combatants';

export function stanceOf(state: GameState, who: CombatantRef): CombatStance | null {
  return state.combat?.stances.find((entry) => sameCombatant(entry.who, who))?.stance ?? null;
}

/** Sets or clears a combatant's stance; there is only ever one. */
export function setStance(state: GameState, who: CombatantRef, stance: CombatStance | null): void {
  const { combat } = state;
  if (!combat) return;
  combat.stances = combat.stances.filter((entry) => !sameCombatant(entry.who, who));
  if (stance) combat.stances.push({ who, stance });
}

export function conditionsOf(state: GameState, who: CombatantRef): CombatCondition[] {
  return (state.combat?.conditions ?? []).filter((entry) => sameCombatant(entry.who, who)).map((entry) => entry.condition);
}

export function hasCondition(state: GameState, who: CombatantRef, condition: CombatCondition): boolean {
  return conditionsOf(state, who).includes(condition);
}

/** Puts a condition on someone, or renews it. Returns false when they are proof against it. */
export function addCondition(state: GameState, who: CombatantRef, condition: CombatCondition): boolean {
  const { combat } = state;
  if (!combat || isProofAgainst(state, who, condition)) return false;
  removeCondition(state, who, condition);
  combat.conditions.push({ who, condition, roundsLeft: CONDITION_ROUNDS[condition] });
  return true;
}

export function removeCondition(state: GameState, who: CombatantRef, condition: CombatCondition): void {
  const { combat } = state;
  if (!combat) return;
  combat.conditions = combat.conditions.filter((entry) => entry.condition !== condition || !sameCombatant(entry.who, who));
}

/** Dressing a wound stops the player's bleeding. */
export function stopBleeding(context: SimContext): void {
  removeCondition(context.state, PLAYER_REF, 'bleeding');
}

function isProofAgainst(state: GameState, who: CombatantRef, condition: CombatCondition): boolean {
  if (condition === 'staggered' && stanceOf(state, who) === 'braced') return true;
  if (who.type !== 'monster') return false;
  const kind = findMonster(state, who.id)?.kind;
  if (!kind) return true;
  if (condition === 'staggered') return KINDS_NEVER_STAGGERED.includes(kind);
  return condition === 'bleeding' && KINDS_NEVER_BLEEDING.includes(kind);
}

// ---------------------------------------------------------------------------
// Fire
// ---------------------------------------------------------------------------

export function isBurning(state: GameState, tile: GridPoint): boolean {
  return state.combat?.burningTiles.some((fire) => sameTile(fire.tile, tile)) ?? false;
}

/** Whether there is fire on or beside a tile. */
export function isNearFire(state: GameState, tile: GridPoint): boolean {
  return state.combat?.burningTiles.some((fire) => chebyshevDistance(fire.tile, tile) <= 1) ?? false;
}

/** Sets a tile alight, or feeds the fire already there. */
export function igniteTile(state: GameState, tile: GridPoint, rounds: number): void {
  const { combat } = state;
  if (!combat) return;
  const fire = combat.burningTiles.find((candidate) => sameTile(candidate.tile, tile));
  if (fire) fire.roundsLeft = Math.max(fire.roundsLeft, rounds);
  else combat.burningTiles.push({ tile: { ...tile }, roundsLeft: rounds });
}
