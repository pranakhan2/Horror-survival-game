/**
 * The player's body and mind: taking harm, recovering, and the two ways that
 * either running out ends the game.
 */
import type { SimContext } from '../context';
import type { GameState } from '../types';

/** Ends the game once. Later calls are ignored. */
export function endGame(context: SimContext, ending: NonNullable<GameState['ending']>): void {
  if (context.state.ending) return;
  context.state.ending = ending;
  context.events.emit('gameEnded', { ending });
}

/** Lowers health. Does not end the game by itself; see `checkForEnding`. */
export function hurtPlayer(context: SimContext, damage: number): void {
  const { player } = context.state;
  player.health = Math.max(0, player.health - damage);
}

export function healPlayer(context: SimContext, amount: number): void {
  const { player } = context.state;
  player.health = Math.min(player.maxHealth, player.health + amount);
}

/** Raises (positive) or lowers (negative) sanity. Does not end the game by itself; see `checkForEnding`. */
export function changeSanity(context: SimContext, amount: number): void {
  const { player } = context.state;
  player.sanity = Math.min(player.maxSanity, Math.max(0, player.sanity + amount));
}

/** Whether the player has just died or lost themselves; closes the game if so. */
export function checkForEnding(context: SimContext): boolean {
  const { player, ending } = context.state;
  if (ending) return true;
  if (player.health <= 0) {
    context.events.emit('log', { text: 'You lie down. The fog comes over you like a sheet being drawn up.', tone: 'bad' });
    endGame(context, 'died');
    return true;
  }
  if (player.sanity <= 0) {
    context.events.emit('log', { text: 'You remember all of it now. You were never afraid of the water.', tone: 'eerie' });
    endGame(context, 'lost_mind');
    return true;
  }
  return false;
}
