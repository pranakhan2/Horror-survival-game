/**
 * Everything the simulation can announce. Systems emit these on the event bus;
 * the UI, renderer, audio and other systems subscribe to the ones they care about.
 */
import type { GridPoint } from '../core/grid';
import type { ItemId, MonsterKind, PerkId, StructureKind } from '../content/ids';
import type { CombatantRef, GameState } from './types';

/**
 * A moment of foreshadowing. Nothing in the simulation changes because of it; it exists to be
 * seen and heard. `tile` is where it happens, or null when it has no place (a sound from all round).
 */
export interface Omen {
  kind: OmenKind;
  tile: GridPoint | null;
  /** For things that move: the tile they make for before the fog takes them. */
  towards: GridPoint | null;
  /** 'sharp' omens are meant to startle (a stab of sound); 'faint' ones should be easy to doubt. */
  intensity: 'faint' | 'sharp';
  /** True when it is only in the player's mind (low sanity): presentation may make it subtly wrong, such as the dead uncle standing in the road. */
  unreal?: boolean;
}

export type OmenKind =
  | 'figure_in_fog'      // a still shape at the edge of sight that is gone when looked for
  | 'crossing'           // something runs across the road ahead
  | 'watcher_at_window'  // a pale face behind glass, then nothing
  | 'shape_in_water'     // a long shadow passing under the surface
  | 'birds_rise'         // gulls or crows go up all at once from somewhere near
  | 'lamps_flicker'      // the lights along the street dip together
  | 'door_slams'         // a door somewhere close
  | 'distant_cry'        // a voice, or not quite a voice, far off
  | 'bell_tolls'         // the church bell, once, with nobody to ring it
  | 'footsteps_behind'   // steps that stop when the player stops
  | 'whisper_close';     // a word at the ear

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
  /** Something glimpsed or heard that is not yet a danger: foreshadowing. Presentation decides how it looks and sounds. */
  omen: Omen;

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
