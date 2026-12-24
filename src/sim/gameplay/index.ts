/**
 * The gameplay system's public face: everything the integrator and the interface
 * need, and nothing else. Player intents return an `ActionResult`; when `ok` is
 * false, `reason` is written to be shown to the player.
 */
export { gameplaySystem } from './gameplaySystem';
export type { ActionResult } from './actionResult';

// Starting, saving and loading
export { createEmptyGameState } from './newGame';
export { setDifficulty } from './setDifficulty';
export { serialiseGameState, deserialiseGameState } from './save';

// Exploring
export { setPlayerDestination, interactWith, stopPlayer } from './playerMovement';
export { submitLockCode, takeFromContainer, takeAllFromContainer, putIntoContainer } from './containers';

// The pack, the stash and crafting
export { useItem, equipWeapon, dropItem } from './itemUse';
export { equipLight, toggleLight, playerLightRadius } from './light';
export { moveToStash, takeFromStash, stashCapacity } from './stash';
export { craft, availableRecipes } from './crafting';
export type { RecipeAvailability } from './crafting';

// Body, mind and time
export { sanityChangePerMinute } from './sanity';
export { passGameTime } from './clock';
export { hurtPlayer, healPlayer, changeSanity, endGame } from './playerCondition';

// Monsters outside a fight
export { spawnMonster } from './monsters';
export type { SpawnOptions } from './monsters';
export { makeNoise } from './noise';
export { HOME_BREACHED_FLAG, isPlayerHome } from './homeBase';

// Combat
export { startCombat, engageMonster, currentCombatant, isPlayerTurn } from './combat/combatFlow';
export type { StartCombatOptions } from './combat/combatFlow';
export {
  combatMove, combatAttack, combatUseItem, endTurn, attemptFlee, fleeChance, reachableTiles, attackableTargets,
} from './combat/playerCombat';
export type { AttackOption } from './combat/playerCombat';
export { stepCombat } from './combat/combatAi';
