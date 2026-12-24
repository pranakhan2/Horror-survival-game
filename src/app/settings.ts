/**
 * The player's preferences for this device: picture quality, sound levels and the camera.
 * They are kept apart from the saved game, and anything may subscribe to changes.
 * (Difficulty is part of the game itself; see src/sim/difficulty.ts.)
 */
import type { RenderQuality } from '../render/view';

const STORAGE_KEY = 'horror-survival-game/settings';
/** Screens narrower than this are taken to be phones, which start on medium quality. */
const PHONE_WIDTH = 600;

export const QUALITY_LEVELS: readonly RenderQuality[] = ['high', 'medium', 'low'];

export interface Settings {
  quality: RenderQuality;
  /** Sound levels, 0..1. */
  masterVolume: number;
  ambienceVolume: number;
  effectsVolume: number;
  musicVolume: number;
  /** How the player last left the camera: closeness (1 is the usual framing, null is never set) and quarter turns. */
  cameraZoom: number | null;
  cameraTurns: number;
  /** Lets the interface misbehave as the player's sanity falls. */
  unsettlingEffects: boolean;
  /** Shows lessons as they become relevant. */
  tutorialHints: boolean;
  /** Ids of the lessons already given on this device; see src/ui/tutorial/lessons.ts. */
  lessonsLearned: readonly string[];
  /** Offers the debug panel. */
  debugMode: boolean;
  /** Keeps the frame rate and other figures on screen while debug mode is on. */
  debugReadout: boolean;
}

type Listener = (settings: Settings, previous: Settings) => void;

export class SettingsStore {
  private settings: Settings = loadSettings();
  private readonly listeners = new Set<Listener>();
  /** `?debug=1` in the address turns debug mode on for one visit, without being remembered. */
  private isDebugRequested = new URLSearchParams(window.location.search).get('debug') === '1';

  get current(): Readonly<Settings> { return this.settings; }

  get isDebugging(): boolean { return this.isDebugRequested || this.settings.debugMode; }

  /** Changes some settings, remembers them, and tells everyone who listens. */
  update(changes: Partial<Settings>): void {
    const previous = this.settings;
    if (changes.debugMode !== undefined) this.isDebugRequested = false;
    this.settings = { ...previous, ...changes };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      // Private browsing: the change still holds until the page is closed.
    }
    for (const listener of this.listeners) listener(this.settings, previous);
  }

  /** Returns a function that unsubscribes. */
  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}

function defaultSettings(): Settings {
  const isPhone = Math.min(window.innerWidth, window.innerHeight) < PHONE_WIDTH;
  return { quality: isPhone ? 'medium' : 'high', masterVolume: 0.8, ambienceVolume: 0.8, effectsVolume: 0.8, musicVolume: 0.7, cameraZoom: null, cameraTurns: 0,
    unsettlingEffects: true, tutorialHints: true, lessonsLearned: [], debugMode: false, debugReadout: true };
}

function loadSettings(): Settings {
  const settings = defaultSettings();
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}');
    if (typeof saved === 'object' && saved !== null) Object.assign(settings, saved);
  } catch {
    // Unreadable settings are not worth troubling the player about.
  }
  // `?quality=low` in the address overrides the stored choice for one visit.
  const requested = new URLSearchParams(window.location.search).get('quality');
  const quality = QUALITY_LEVELS.find((level) => level === requested) ?? QUALITY_LEVELS.find((level) => level === settings.quality);
  return { ...settings, quality: quality ?? 'high' };
}
