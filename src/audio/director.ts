/**
 * The audio director: the one object the game talks to. It owns the AudioContext and its
 * moods (locked until a tap, interrupted by the system, suspended with the tab) so that
 * the rest of the game can call it at any time without caring.
 */
import type { EventBus } from '../core/events';
import type { GridPoint } from '../core/grid';
import type { GameEventMap } from '../sim/events';
import type { SiteKind } from '../world/types';
import type { AudioConditions, TerrainUnderfoot } from './conditions';
import { createAudioContext, resumeContext, resumeOnGestures } from './context';
import { connectEventSounds, type EventStage } from './eventSounds';
import type { AudioVolumes } from './mixer';
import type { Bearing } from './omenSounds';
import { clampToUnit } from './random';
import { Soundscape } from './soundscape';

export interface AudioDirector {
  /** Must be called from a user gesture (first tap): creates/resumes the AudioContext (iOS requirement). */
  unlock(): Promise<void>;
  /** Called every frame; cheap. Crossfades ambience layers towards the conditions. */
  update(conditions: AudioConditions, deltaSeconds: number): void;
  /** Each 0..1. May be called before unlock(). */
  setVolumes(volumes: AudioVolumes): void;
  /** Silences and suspends (tab hidden) / resumes. */
  setPaused(paused: boolean): void;
  /**
   * For the start of a new game: the ferry's horn, then the hymn on solo piano as the fog closes.
   * If sound is not unlocked yet, it waits for the first tap.
   */
  playArrivalCue(): void;
  dispose(): void;
}

export interface AudioDirectorOptions {
  /**
   * Looks up what kind of device an interactable is ("generator", "rune_stone"...), so that it
   * can answer in its own voice. Without it, devices sound like stones near the ring and engines elsewhere.
   */
  deviceKind?: (interactableId: number) => string | null | undefined;
  /** Looks up what kind of place a site is, so that finding it can have its own motif. */
  siteKind?: (siteId: number) => SiteKind | null | undefined;
  /** Says where a tile is from where the player stands, so that a sound can come from there. Centred when absent. */
  bearingOf?: (tile: GridPoint) => Bearing;
  /** Fixes the music's choices, for testing. Random when absent, so that no two sittings are alike. */
  musicSeed?: number;
}

/** Long enough for the pause fade to finish before the context is stopped. */
const SUSPEND_AFTER_FADE_MILLISECONDS = 150;
/** Closer to the ring than this, an unidentified device is taken for a stone. */
const AT_RITUAL_SITE = 0.5;

export function createAudioDirector(events: EventBus<GameEventMap>, options: AudioDirectorOptions = {}): AudioDirector {
  return new WebAudioDirector(events, options);
}

class WebAudioDirector implements AudioDirector {
  private context: AudioContext | null = null;
  private soundscape: Soundscape | null = null;
  private volumes: AudioVolumes = { master: 1, ambience: 1, effects: 1 };
  private paused = false;
  private disposed = false;
  private suspendTimer: ReturnType<typeof setTimeout> | undefined;
  private terrainUnderfoot: TerrainUnderfoot = 'grass';
  private nearRitualSite = 0;
  private arrivalIsDue = false;
  private readonly musicSeed: number;
  private readonly disconnectors: (() => void)[];

  constructor(events: EventBus<GameEventMap>, options: AudioDirectorOptions) {
    this.musicSeed = options.musicSeed ?? Math.floor(Math.random() * 2 ** 32);
    const stage: EventStage = {
      play: (name, playOptions) => this.audibleSoundscape()?.play(name, playOptions),
      gesture: (gesture) => this.audibleSoundscape()?.gesture(gesture),
      holdBreath: () => this.audibleSoundscape()?.holdBreath(),
      collapse: () => this.audibleSoundscape()?.collapse(),
      end: (ending) => this.audibleSoundscape()?.end(ending),
    };
    this.disconnectors = connectEventSounds(events, stage, {
      terrainUnderfoot: () => this.terrainUnderfoot,
      deviceKind: (interactableId) => options.deviceKind?.(interactableId) ?? null,
      siteKind: (siteId) => options.siteKind?.(siteId) ?? null,
      bearingOf: (tile) => options.bearingOf?.(tile) ?? null,
      isAtRitualSite: () => this.nearRitualSite > AT_RITUAL_SITE,
    });
  }

  async unlock(): Promise<void> {
    if (this.disposed) return;
    if (this.context) return this.paused ? undefined : resumeContext(this.context);
    const context = createAudioContext();
    if (!context) return;
    this.context = context;
    // Resume first, while the browser still counts this as part of the tap; building the sounds takes a moment.
    const resumed = this.paused ? Promise.resolve() : resumeContext(context);
    this.disconnectors.push(resumeOnGestures(context, () => !this.paused && !this.disposed));
    this.soundscape = new Soundscape(context, this.musicSeed);
    this.soundscape.mixer.setVolumes(this.volumes);
    await resumed;
  }

  update(conditions: AudioConditions, deltaSeconds: number): void {
    this.terrainUnderfoot = conditions.terrainUnderfoot;
    this.nearRitualSite = conditions.nearRitualSite;
    const soundscape = this.audibleSoundscape();
    if (!soundscape) return;
    if (this.arrivalIsDue) {
      this.arrivalIsDue = false;
      soundscape.arrive();
    }
    soundscape.update(conditions, deltaSeconds);
  }

  playArrivalCue(): void {
    this.arrivalIsDue = true;
  }

  setVolumes(volumes: AudioVolumes): void {
    this.volumes = {
      master: clampToUnit(volumes.master), ambience: clampToUnit(volumes.ambience), effects: clampToUnit(volumes.effects),
      music: clampToUnit(volumes.music ?? volumes.ambience),
    };
    this.soundscape?.mixer.setVolumes(this.volumes);
  }

  setPaused(paused: boolean): void {
    if (paused === this.paused) return;
    this.paused = paused;
    clearTimeout(this.suspendTimer);
    const { context, soundscape } = this;
    if (!context || !soundscape || this.disposed) return;
    soundscape.mixer.setMuted(paused);
    if (paused) {
      this.suspendTimer = setTimeout(() => void context.suspend().catch(() => undefined), SUSPEND_AFTER_FADE_MILLISECONDS);
    } else {
      void resumeContext(context);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    clearTimeout(this.suspendTimer);
    for (const disconnect of this.disconnectors) disconnect();
    this.soundscape?.dispose();
    this.soundscape = null;
    void this.context?.close().catch(() => undefined);
    this.context = null;
  }

  /**
   * The soundscape, but only while it can actually be heard. Sounds started on a stopped
   * context would pile up and all go off together when it woke.
   */
  private audibleSoundscape(): Soundscape | null {
    return !this.paused && this.context?.state === 'running' ? this.soundscape : null;
  }
}
