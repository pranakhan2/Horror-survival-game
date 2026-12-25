/**
 * Everything the simulation can announce. Systems emit these on the event bus;
 * the UI, renderer, audio and other systems subscribe to the ones they care about.
 */
import type { GridPoint } from '../core/grid';
import type { ItemId, MonsterKind, PerkId, StructureKind } from '../content/ids';
import type { CombatantRef, GameState } from './types';

/** Colours a line in the on-screen message log. */
export type LogTone = 'neutral' | 'good' | 'bad' | 'eerie' | 'story';

/** Somewhere things can be left and come back for: the stash at the house, or a container by its interactable id. */
export type ItemStore = 'stash' | number;

export interface GameEventMap {
  /** A line for the message log. */
  log: { text: string; tone: LogTone };

  // Exploration
  playerArrived: { tile: GridPoint };                 // the player finished a step onto a new tile
  siteDiscovered: { siteId: number };
  buildingEntered: { buildingId: number };
  buildingLeft: { buildingId: number };
  doorUnlocked: { buildingId: number };
  /** An inner door (see `IslandData.innerDoors`) has been opened, by key, tool or the story. */
  innerDoorOpened: { innerDoorId: number };
  dayBegan: { day: number };
  nightFell: { day: number };

  // Items and interaction
  /** `from` is the store it was fetched from; missing when it came some other way. */
  itemAcquired: { item: ItemId; quantity: number; from?: ItemStore };
  /** `to` is the store it was put away in; missing when it was used, sold or given up. */
  itemLost: { item: ItemId; quantity: number; to?: ItemStore };
  itemUsed: { item: ItemId };
  itemCrafted: { item: ItemId; quantity: number };
  containerOpened: { interactableId: number };       // UI shows the loot panel
  noteRead: { interactableId: number; title: string; text: string };
  /** The player reached an interactable and used it. Containers are handled by gameplay; notes and devices by the story system. */
  interactableUsed: { interactableId: number };
  deviceActivated: { interactableId: number };       // a device changed state (generator started, lamp lit...)
  codeLockPrompt: { interactableId: number };        // UI shows a keypad

  // Combat
  combatStarted: { enemies: number[] };
  combatEnded: { outcome: 'victory' | 'fled' | 'defeat' };
  turnStarted: { combatant: CombatantRef };
  attackResolved: {
    attacker: CombatantRef;
    target: CombatantRef;
    attackName: string;
    hit: boolean;
    damage: number;
    sanityDamage: number;
    killed: boolean;
  };
  monsterNoticedPlayer: { monsterId: number };
  monsterKilled: { monsterId: number; kind: MonsterKind; tile: GridPoint; siteId: number | null };
  monsterSpawned: { monsterId: number };
  hallucinationDispelled: { monsterId: number };

  // People
  survivorMet: { survivorId: number };
  survivorJoined: { survivorId: number };
  survivorLeft: { survivorId: number; reason: string };
  survivorDied: { survivorId: number };

  // Story
  questStarted: { questId: number };
  questAdvanced: { questId: number };
  questCompleted: { questId: number };
  questFailed: { questId: number };
  journalWritten: { entryId: number };
  /** A storyteller beat worth interrupting play for: shown as a card the player dismisses. */
  incident: { id: string; title: string; text: string };

  // Base
  baseEstablished: Record<string, never>;
  structureBuilt: { kind: StructureKind; plotId: number };
  structureDamaged: { kind: StructureKind; plotId: number };

  /** On gentler difficulties, reaching zero health or sanity: the player blacked out and woke somewhere safe. */
  playerCollapsed: { cause: 'health' | 'sanity'; wokeAt: GridPoint };

  // Fortifications
  barricadeBuilt: { buildingId: number; part: 'door' | 'windows' };
  barricadeRemoved: { buildingId: number; part: 'door' | 'windows' };
  barricadeBattered: { buildingId: number; strengthLeft: number };
  barricadeBroken: { buildingId: number };

  // Progression
  experienceGained: { amount: number; reason: string };
  levelGained: { level: number };
  perkChosen: { perk: PerkId };

  // End of game
  gameEnded: { ending: NonNullable<GameState['ending']> };
}
