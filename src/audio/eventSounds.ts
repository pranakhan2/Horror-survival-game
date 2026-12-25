/** The score: which sound answers which event of the game. */
import type { EventBus } from '../core/events';
import type { GridPoint } from '../core/grid';
import type { GameEventMap } from '../sim/events';
import type { SiteKind } from '../world/types';
import type { TerrainUnderfoot } from './conditions';
import type { SoundName } from './effects/sounds';
import type { Gesture } from './music/gestures';
import { type Bearing, createOmenVoice, type OmenStage } from './omenSounds';
import type { Ending } from './soundscape';
import type { PlayOptions } from './voices';

/** The part of the soundscape that events can reach. */
export interface EventStage extends OmenStage {
  /** Has the musicians answer an event. */
  gesture(gesture: Gesture): void;
  collapse(): void;
  end(ending: Ending): void;
}

/** What the event sounds need to ask about the present moment. */
export interface EventSurroundings {
  terrainUnderfoot(): TerrainUnderfoot;
  /** The device's kind ("generator", "rune_stone"...), or null when unknown. */
  deviceKind(interactableId: number): string | null;
  /** What kind of place a site is, or null when unknown. */
  siteKind(siteId: number): SiteKind | null;
  /** Where a tile is from where the player stands, or null when unknown. */
  bearingOf(tile: GridPoint): Bearing | null;
  isAtRitualSite(): boolean;
}

const FOOTSTEP_ON: Readonly<Record<TerrainUnderfoot, SoundName>> = {
  grass: 'footstepGrass',
  road: 'footstepRoad',
  wood: 'footstepWood',
  sand: 'footstepSand',
  marsh: 'footstepMarsh',
  stone: 'footstepStone',
  floor: 'footstepFloor',
};
/** Left and right feet are heard very slightly apart. */
const FOOT_PAN = 0.09;

const DEVICE_SOUND: Readonly<Record<string, SoundName>> = {
  generator: 'generatorStarts',
  radio_transmitter: 'radioWakes',
  lighthouse_lamp: 'lampLit',
  rune_stone: 'runeTone',
  ritual_altar: 'runeTone',
  shrine: 'runeTone',
  uncle_desk: 'containerOpened',
  grave: 'questStarted',
};

const COMBAT_OUTCOME_SOUND: Readonly<Record<GameEventMap['combatEnded']['outcome'], SoundName>> = {
  victory: 'breathOfRelief',
  fled: 'raggedBreaths',
  defeat: 'fallIntoVoid',
};
/** The breath comes after the last body has finished falling. */
const COMBAT_OUTCOME_DELAY_SECONDS = 1.4;

const FLARE_WORDS = /\bflare/i;
const GUN_WORDS = /revolver|rifle|shotgun|pistol|\bgun\b|\bshot\b/i;
const FIRE_WORDS = /molotov|\bfire ?bomb/i;
/** A blow of this much damage or more sounds as if it broke something. */
const HEAVY_DAMAGE = 20;
/** A swing is heard before it lands. */
const SWING_TO_IMPACT_SECONDS = 0.13;
const BULLET_TO_IMPACT_SECONDS = 0.09;

/** Quest marks wait for the sound of whatever caused them. */
const QUEST_MARK_DELAY_SECONDS = 0.7;

/** Subscribes to the bus. Returns the functions that unsubscribe again. */
export function connectEventSounds(
  events: EventBus<GameEventMap>, stage: EventStage, surroundings: EventSurroundings,
): (() => void)[] {
  let foot = 1;

  /** Subscribes to an event whose sound is always the same. */
  const simple = (event: keyof GameEventMap, sound: SoundName, options?: PlayOptions): (() => void) =>
    events.on(event, () => stage.play(sound, options));

  return [
    events.on('playerArrived', () => {
      foot = -foot;
      stage.play(FOOTSTEP_ON[surroundings.terrainUnderfoot()], { pan: foot * FOOT_PAN, loudness: 0.85 + Math.random() * 0.3 });
    }),
    events.on('siteDiscovered', ({ siteId }) => {
      stage.play('siteDiscovered');
      stage.gesture({ kind: 'siteDiscovered', siteKind: surroundings.siteKind(siteId) });
    }),
    simple('doorUnlocked', 'doorUnlocked'),
    simple('dayBegan', 'dayBegan'),
    events.on('dayBegan', () => stage.gesture({ kind: 'dayBreaks' })),
    simple('nightFell', 'nightFell'),
    events.on('nightFell', () => stage.gesture({ kind: 'nightFalls' })),

    simple('itemAcquired', 'itemAcquired'),
    simple('itemUsed', 'itemUsed'),
    simple('itemCrafted', 'itemCrafted'),
    simple('containerOpened', 'containerOpened'),
    simple('noteRead', 'noteRead'),
    events.on('deviceActivated', ({ interactableId }) => stage.play(deviceSound(interactableId, surroundings))),

    simple('monsterNoticedPlayer', 'monsterNoticed'),
    simple('combatStarted', 'combatStarted'),
    events.on('combatEnded', ({ outcome }) => {
      const delaySeconds = outcome === 'defeat' ? 0 : COMBAT_OUTCOME_DELAY_SECONDS;
      stage.play(COMBAT_OUTCOME_SOUND[outcome], { delaySeconds });
      stage.gesture({ kind: outcome });
    }),
    events.on('attackResolved', (attack) => playAttack(stage, attack)),
    simple('monsterKilled', 'monsterKilled', { delaySeconds: SWING_TO_IMPACT_SECONDS }),
    simple('hallucinationDispelled', 'hallucinationDispelled'),

    simple('questStarted', 'questStarted', { delaySeconds: QUEST_MARK_DELAY_SECONDS }),
    simple('questCompleted', 'questCompleted', { delaySeconds: QUEST_MARK_DELAY_SECONDS }),
    events.on('questCompleted', () => stage.gesture({ kind: 'questCompleted' })),
    events.on('levelGained', () => stage.gesture({ kind: 'levelGained' })),
    simple('incident', 'incident'),
    events.on('omen', createOmenVoice(stage, surroundings.bearingOf)),
    simple('structureBuilt', 'structureBuilt'),
    simple('structureDamaged', 'structureDamaged'),
    simple('barricadeBuilt', 'structureBuilt'),
    simple('barricadeRemoved', 'timberCreak', { loudness: 4 }),
    events.on('barricadeBattered', () => {
      stage.play('barricadeBattered');
      stage.gesture({ kind: 'barricadeStruck' });
    }),
    simple('barricadeBroken', 'barricadeBroken'),

    events.on('playerCollapsed', () => stage.collapse()),
    events.on('gameEnded', ({ ending }) => stage.end(ending)),
  ];
}

function deviceSound(interactableId: number, surroundings: EventSurroundings): SoundName {
  const kind = surroundings.deviceKind(interactableId);
  if (kind !== null) return DEVICE_SOUND[kind] ?? 'mechanism';
  // Without being told, guess from where we are: stones at the ring, engines anywhere else.
  return surroundings.isAtRitualSite() ? 'runeTone' : 'generatorStarts';
}

function playAttack(stage: EventStage, attack: GameEventMap['attackResolved']): void {
  const impactDelay = playDelivery(stage, attack.attackName);
  if (!attack.hit) return;
  if (attack.sanityDamage > 0 && attack.sanityDamage >= attack.damage) {
    stage.play('mindAttack');
  } else if (attack.damage > 0) {
    stage.play(attack.damage >= HEAVY_DAMAGE ? 'heavyHit' : 'hit', { delaySeconds: impactDelay });
  }
}

/** The sound of the weapon itself, hit or miss. Returns how long afterwards a hit should land. */
function playDelivery(stage: EventStage, attackName: string): number {
  if (FLARE_WORDS.test(attackName)) stage.play('flareShot');
  else if (GUN_WORDS.test(attackName)) stage.play('gunshot');
  else if (FIRE_WORDS.test(attackName)) stage.play('fireBurst');
  else {
    stage.play('whoosh');
    return SWING_TO_IMPACT_SECONDS;
  }
  return BULLET_TO_IMPACT_SECONDS;
}
