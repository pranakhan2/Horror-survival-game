/**
 * The player's body and mind: taking harm and recovering, scaled by the chosen
 * difficulty. What happens when either runs out is in collapse.ts.
 */
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import type { GameState } from '../types';

/** Ends the game once. Later calls are ignored. */
export function endGame(context: SimContext, ending: NonNullable<GameState['ending']>): void {
  if (context.state.ending) return;
  context.state.ending = ending;
  context.events.emit('gameEnded', { ending });
}

/** Scales a whole-number amount, never rounding something down to nothing. */
export function scaleAmount(amount: number, multiplier: number): number {
  return amount <= 0 ? 0 : Math.max(1, Math.round(amount * multiplier));
}

/** Health a blow of this strength takes from the player or their follower on the current difficulty. */
export function scaledDamageTaken(state: GameState, damage: number): number {
  return scaleAmount(damage, difficultyOf(state).damageTaken);
}

/** Lowers health by a blow scaled for difficulty. Returns the health taken. */
export function hurtPlayer(context: SimContext, damage: number): number {
  const { player } = context.state;
  const scaledDamage = scaledDamageTaken(context.state, damage);
  player.health = Math.max(0, player.health - scaledDamage);
  return scaledDamage;
}

/** Restores health, scaled for difficulty. */
export function healPlayer(context: SimContext, amount: number): void {
  const { player } = context.state;
  player.health = Math.min(player.maxHealth, player.health + scaleAmount(amount, difficultyOf(context.state).recovery));
}

/** Takes a whole-number shock to the mind, scaled for difficulty. Returns the sanity taken. */
export function shakePlayer(context: SimContext, sanityDamage: number): number {
  const scaledDamage = scaleAmount(sanityDamage, difficultyOf(context.state).sanityLoss);
  adjustSanity(context, -scaledDamage);
  return scaledDamage;
}

/** Raises (positive) or lowers (negative) sanity, scaled for difficulty as recovery or as loss. */
export function changeSanity(context: SimContext, amount: number): void {
  adjustSanity(context, scaledSanityChange(context.state, amount));
}

/** How far a change of sanity really goes on the current difficulty. */
export function scaledSanityChange(state: GameState, amount: number): number {
  const { recovery, sanityLoss } = difficultyOf(state);
  return amount * (amount > 0 ? recovery : sanityLoss);
}

/** Moves sanity by exactly this much, for amounts that have already been scaled. */
export function adjustSanity(context: SimContext, amount: number): void {
  const { player } = context.state;
  player.sanity = Math.min(player.maxSanity, Math.max(0, player.sanity + amount));
}
