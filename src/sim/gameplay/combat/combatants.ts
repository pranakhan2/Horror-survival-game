/** Looking up and removing the creatures taking part in a fight. */
import { GridPoint, sameTile } from '../../../core/grid';
import { MONSTERS } from '../../../content/monsters';
import type { SimContext } from '../../context';
import { findMonster, findSurvivor } from '../../queries';
import type { CombatantRef, GameState, Mover, MonsterState, SurvivorState } from '../../types';
import { MONSTER_REFERENCE } from '../narration';

export const PLAYER_REF: CombatantRef = { type: 'player' };

export function sameCombatant(a: CombatantRef, b: CombatantRef): boolean {
  if (a.type === 'player' || b.type === 'player') return a.type === b.type;
  return a.type === b.type && a.id === b.id;
}

/** The body behind a reference, or undefined when it no longer exists. */
export function moverOf(state: GameState, ref: CombatantRef): Mover | undefined {
  if (ref.type === 'player') return state.player;
  return ref.type === 'monster' ? findMonster(state, ref.id) : findSurvivor(state, ref.id);
}

/** Living monsters in the current fight, figments included. */
export function enemiesInFight(state: GameState): MonsterState[] {
  if (!state.combat) return [];
  return state.combat.order
    .map((ref) => (ref.type === 'monster' ? findMonster(state, ref.id) : undefined))
    .filter((monster): monster is MonsterState => monster !== undefined && monster.mood !== 'dead');
}

/** The survivor fighting beside the player, if any. */
export function allyInFight(state: GameState): SurvivorState | undefined {
  const ref = state.combat?.order.find((candidate) => candidate.type === 'survivor');
  return ref?.type === 'survivor' ? findSurvivor(state, ref.id) : undefined;
}

/** The living survivor on a tile, taking part in the fight or not, or null. */
export function survivorAt(state: GameState, tile: GridPoint): SurvivorState | null {
  return state.survivors.find(({ status, tile: at }) => status !== 'dead' && status !== 'missing' && sameTile(at, tile)) ?? null;
}

/** Whether someone is still on their feet and still in the fight. */
export function isStanding(state: GameState, ref: CombatantRef): boolean {
  if (ref.type === 'player') return state.combat !== null && state.player.health > 0 && state.player.sanity > 0;
  return isInFight(state, ref);
}

/** Everyone a monster might attack. */
export function partyInFight(state: GameState): { ref: CombatantRef; tile: GridPoint }[] {
  const party: { ref: CombatantRef; tile: GridPoint }[] = [{ ref: PLAYER_REF, tile: state.player.tile }];
  const ally = allyInFight(state);
  if (ally) party.push({ ref: { type: 'survivor', id: ally.id }, tile: ally.tile });
  return party;
}

export function isInFight(state: GameState, ref: CombatantRef): boolean {
  return state.combat?.order.some((candidate) => sameCombatant(candidate, ref)) ?? false;
}

/**
 * Takes someone out of the turn order. If it was their turn, the turn index is
 * left just before the next combatant, ready for the turn to be advanced.
 */
export function removeFromOrder(state: GameState, ref: CombatantRef): void {
  const { combat } = state;
  if (!combat) return;
  combat.stances = combat.stances.filter((entry) => !sameCombatant(entry.who, ref));
  combat.conditions = combat.conditions.filter((entry) => !sameCombatant(entry.who, ref));
  const index = combat.order.findIndex((candidate) => sameCombatant(candidate, ref));
  if (index < 0) return;
  combat.order.splice(index, 1);
  if (index <= combat.turnIndex) combat.turnIndex -= 1;
}

/** Action points a monster starts each turn with. */
export function monsterActionPoints(monster: MonsterState): number {
  return MONSTERS[monster.kind].actionPoints;
}

/** How a combatant is named mid-sentence. */
export function referenceTo(context: SimContext, ref: CombatantRef): string {
  if (ref.type === 'player') return 'you';
  if (ref.type === 'survivor') return findSurvivor(context.state, ref.id)?.name ?? 'someone';
  const monster = findMonster(context.state, ref.id);
  return monster ? MONSTER_REFERENCE[monster.kind] : 'it';
}
