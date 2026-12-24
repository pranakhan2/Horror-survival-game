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
  /** (public) boolean: the stones were touched rightly, and the seal can be joined. */
  stonesBoon: 'stones_boon',
  /** (public) boolean: the four pieces have been joined at the desk. */
  sealAssembled: 'seal_assembled',
  /**
   * (public) boolean: true from the moment the one easy, guided fight at the house begins until it
   * is over, when it goes back to false. The interface hangs its combat lessons on it.
   */
  firstFight: 'tutorial.firstFight',
  /** boolean: that fight has been and gone. */
  firstFightOver: 'tutorial.firstFightOver',
  firstFightDue: 'firstFightDue',
  firstFightMonster: 'firstFightMonster',
  /** number: the day on which the player reached the house; threats are counted from it. */
  houseReachedDay: 'houseReachedDay',
  runeOrderKnown: 'rune_order_known',
  /** boolean: the approach to the gate has been set. */
  approachMade: 'approachMade',
  loreTold: 'loreTold',
  noticeSender: 'noticeSender',
  noticeConfessed: 'noticeConfessed',
  pagesFound: 'pagesFound',
  /** Pages already read that were last seen in the stash at the house. */
  pagesShelved: 'pagesShelved',
  /** boolean: someone has told the player to board the windows before dark. */
  boardingAdvised: 'boardingAdvised',
  /** boolean: a debug jump is under way, and its story cards are not to be shown. */
  cardsHeld: 'debug.cardsHeld',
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
  /** Which step is which in a story quest, and where each is to be done. */
  questTrack: (questId: number) => `questTrack:${questId}`,
  /** Set while a quest waits for the player to arrive before its monsters do. */
  guardianAwaited: (questId: number) => `guardianAwaited:${questId}`,
  runeClue: (position: number) => `runeClue:${position}`,
  /** How many of someone's three personal favours have been done. */
  personalStage: (survivorId: number) => `personalStage:${survivorId}`,
  personalQuest: (questId: number) => `personalQuest:${questId}`,
  questEscort: (questId: number) => `questEscort:${questId}`,
  stowed: (interactableId: number) => `stowed:${interactableId}`,
  /** number: diary pages already read that the player has left in a container. */
  pagesLeftIn: (interactableId: number) => `pagesLeftIn:${interactableId}`,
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
