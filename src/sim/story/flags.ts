/**
 * Names of the story flags kept in `GameState.flags`, with typed readers. Flags
 * marked (public) are meant for the renderer and UI; the rest are the story's memory.
 */
import type { GameState } from '../types';

export const FLAGS = {
  /** (public) boolean: the lighthouse lamp is burning; the fog should be thinner. */
  lighthouseLit: 'lighthouse_lit',
  /** (public) boolean: the mainland has been called. */
  ferryRecalled: 'ferry_recalled',
  /** (public) number: absolute minute at which the ferry docks. */
  ferryArrivesAt: 'ferryArrivesAt',
  /** (public) boolean: the ferry is at its berth and should be drawn. */
  ferryArrived: 'ferry_arrived',
  /** (public) number: absolute minute until which the fog is thicker; 0 when clear. */
  fogSurgeUntil: 'fogSurgeUntil',
  /** (public) boolean: the stones were touched rightly; the Unravelled cannot bar the altar. */
  stonesBoon: 'stones_boon',
  runeOrderKnown: 'rune_order_known',
  altarKnown: 'altar_procedure_known',
  loreTold: 'loreTold',
  noticeSender: 'noticeSender',
  noticeConfessed: 'noticeConfessed',
  pagesFound: 'pagesFound',
  /** boolean: someone has told the player to board the windows before dark. */
  boardingAdvised: 'boardingAdvised',
  openingShown: 'openingShown',
  activeDevice: 'activeDevice',
  nextIncidentAt: 'nextIncidentAt',
  /** (gameplay reads this) boolean: monsters may enter the house. */
  homeBreached: 'home_breached',
  lastTickMinute: 'lastTickMinute',
  lastSanity: 'lastSanity',
  lastNightDay: 'lastNightDay',
  attackAt: 'attackAt',
  lastAttackDay: 'lastAttackDay',
} as const;

/** Flags that exist once per person, quest, site or container. */
export const flagFor = {
  offer: (survivorId: number) => `offer:${survivorId}`,
  offerCooldown: (survivorId: number) => `offerCooldown:${survivorId}`,
  ill: (survivorId: number) => `ill:${survivorId}`,
  questLines: (questId: number) => `questLines:${questId}`,
  questEscort: (questId: number) => `questEscort:${questId}`,
  stowed: (interactableId: number) => `stowed:${interactableId}`,
  fragmentKnown: (interactableId: number) => `fragmentKnown:${interactableId}`,
  shrineCleansed: (siteId: number) => `shrineCleansed:${siteId}`,
  bestiary: (kind: string) => `bestiary:${kind}`,
};

export function flagNumber(state: GameState, name: string, fallback = 0): number {
  const value = state.flags[name];
  return typeof value === 'number' ? value : fallback;
}

export function flagText(state: GameState, name: string): string | null {
  const value = state.flags[name];
  return typeof value === 'string' ? value : null;
}

export function flagSet(state: GameState, name: string): boolean {
  return state.flags[name] === true;
}
