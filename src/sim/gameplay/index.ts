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
export { isPlayerRunning } from './running';
export { isWinded } from './scratchState';
export { openInnerDoor, innerDoorRefusal, findPlayerPath, playerWalkCost } from './innerDoors';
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
export { HOME_BREACHED_FLAG, intrudersAtHome, isHomeSecure, isPlayerHome } from './homeBase';
export { homeIntruderRefusal } from './intruders';

// Combat
export { startCombat, engageMonster, currentCombatant, isPlayerTurn } from './combat/combatFlow';
export type { StartCombatOptions } from './combat/combatFlow';
export {
  combatMove, combatAttack, combatAimedAttack, combatUseItem, endTurn, attemptFlee, fleeChance,
  reachableTiles, movementOptions, attackableTargets,
} from './combat/playerCombat';
export type { AttackOption, MovementOption } from './combat/playerCombat';
export { combatGuard, combatBrace, combatShove, combatThrow, shoveChance, throwableTiles } from './combat/tactics';
export type { OddsModifier } from './combat/odds';
export { combatSummary } from './combat/combatSummary';
export type { CombatantSummary, HealthWord } from './combat/combatSummary';
export { isPlayerHemmedIn } from './combat/routes';
export { stepCombat } from './combat/combatAi';

// Making a shelter
export {
  fortificationOptions, barDoor, unbarDoor, boardWindows, removeWindowBoards, isShelterSecure, isFullyFortified,
} from './fortifications';
export type { FortificationOptions } from './fortifications';

// Pacing
export { isOpeningGrace, isSettlingIn } from './pacing';

// Growing used to the place
export { BACKGROUNDS } from '../../content/backgrounds';
export { PERKS } from '../../content/perks';
export { availablePerks, choosePerk, experienceProgress } from './progression';
export type { PerkOption, ExperienceProgress } from './progression';
export { hasPerk, inventoryCapacity, restBonus, woodCostMultiplier } from './talents';

// Testing a long game
export {
  debugGiveItem, debugGiveStarterKit, debugUnlockAll, debugOpenInnerDoor, debugSetHealth, debugSetSanity, debugGrantExperience, debugSetLevel,
  debugGrantPerkPoint, debugTeleport, debugRevealMap, debugSetClock, debugAdvanceTime, debugSpawnMonster, debugKillNearbyMonsters,
  debugEndCombat, debugSetOption, debugOptions,
} from './debugTools';
export type { DebugKitTier } from './debugTools';
export { DEBUG_OPTIONS, DEBUG_USED_FLAG, isDebugOptionOn } from './debugOptions';
export type { DebugOption } from './debugOptions';
