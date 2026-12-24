/**
 * STAND-IN, to be fixed up in this one file: the shelter, tactics and progression
 * parts of the gameplay API, which are still being written. Each function here has
 * the name and shape it is expected to have in src/sim/gameplay/index.ts; once it is
 * exported there, replace the stub with a re-export and nothing else need change.
 */
import type { ItemId, BackgroundId, PerkId } from '../content/ids';
import type { BackgroundDef, ItemStack, PerkDef } from '../content/defs';
import type { GridPoint } from '../core/grid';
import type { SimContext } from '../sim/context';
import { type ActionResult, type AttackOption, reachableTiles } from '../sim/gameplay';
import type { CombatCondition, CombatStance, CombatantRef, GameState } from '../sim/types';
import { PLAYER_INVENTORY_SLOTS } from '../sim/types';

const NOT_YET: ActionResult = { ok: false, reason: 'Not available yet.' };

export interface FortificationOptions {
  buildingId: number;
  doorStrength: number;
  maxDoorStrength: number;
  windowsBoarded: boolean;
  doorCost: ItemStack[];
  windowsCost: ItemStack[];
  canBarDoor: boolean;
  canBoardWindows: boolean;
}
export const fortificationOptions = (_context: SimContext): FortificationOptions | null => null;
export const barDoor = (_context: SimContext): ActionResult => NOT_YET;
export const unbarDoor = (_context: SimContext): ActionResult => NOT_YET;
export const boardWindows = (_context: SimContext): ActionResult => NOT_YET;
export const removeWindowBoards = (_context: SimContext): ActionResult => NOT_YET;
export const isShelterSecure = (_context: SimContext): boolean => false;

export interface MovementOption { tile: GridPoint; cost: number; provokes: boolean }
export interface TacticalAttackOption extends AttackOption {
  aimedHitChance?: number;
  flanked?: boolean;
  inCover?: boolean;
  canAim?: boolean;
}
export interface CombatantSummary {
  ref: CombatantRef;
  name: string;
  tile: GridPoint;
  healthWord: string;
  stance: CombatStance | null;
  conditions: CombatCondition[];
}
export const movementOptions = (context: SimContext): MovementOption[] =>
  reachableTiles(context).map((tile) => ({ tile, cost: 1, provokes: false }));
export const combatAimedAttack = (_context: SimContext, _target: CombatantRef): ActionResult => NOT_YET;
export const combatGuard = (_context: SimContext): ActionResult => NOT_YET;
export const combatBrace = (_context: SimContext): ActionResult => NOT_YET;
export const combatShove = (_context: SimContext, _target: CombatantRef): ActionResult => NOT_YET;
export const combatThrow = (_context: SimContext, _item: ItemId, _tile: GridPoint): ActionResult => NOT_YET;
export const combatSummary = (_context: SimContext): CombatantSummary[] => [];

export const BACKGROUNDS = {} as Record<BackgroundId, BackgroundDef>;
export const PERKS = {} as Record<PerkId, PerkDef>;
export interface ExperienceProgress { level: number; into: number; needed: number }
export const availablePerks = (_context: SimContext): PerkDef[] => [];
export const choosePerk = (_context: SimContext, _perk: PerkId): ActionResult => NOT_YET;
export const experienceProgress = (state: GameState): ExperienceProgress => ({ level: state.player.level, into: 0, needed: 100 });
export const inventoryCapacity = (_state: GameState): number => PLAYER_INVENTORY_SLOTS;
