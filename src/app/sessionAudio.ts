/** Sound for one sitting: follows the volume settings, falls silent with the page, and is thrown away at the end. */
import type { Game } from '../game/game';
import { type GameAudio, createGameAudio } from '../game/gameAudio';
import type { SettingsStore } from './settings';

export class SessionAudio {
  private readonly audio: GameAudio;
  private readonly listening = new AbortController();
  private readonly unsubscribe: () => void;

  constructor(game: Game, settings: SettingsStore) {
    this.audio = createGameAudio(game, () => settings.current.cameraTurns);
    const { director } = this.audio;
    const applyVolumes = (): void => {
      const { masterVolume, ambienceVolume, effectsVolume, musicVolume } = settings.current;
      director.setVolumes({ master: masterVolume, ambience: ambienceVolume, effects: effectsVolume, music: musicVolume });
    };
    applyVolumes();
    this.unsubscribe = settings.subscribe(applyVolumes);

    // The tap that opened the game is already past, since the island had to be made in between.
    // Browsers that remember it let the sound begin now; the rest let it begin at the next touch,
    // which must call `unlock` directly, with nothing awaited first.
    void director.unlock();
    const { signal } = this.listening;
    document.addEventListener('pointerdown', () => void director.unlock(), { signal, capture: true });
    document.addEventListener('visibilitychange', () => director.setPaused(document.hidden), { signal });
  }

  /** Call every frame, before the simulation advances. */
  update(seconds: number): void {
    // Sound must never be able to stop the game: a fault here costs a frame of audio, nothing more.
    try {
      this.audio.update(seconds);
    } catch (error) {
      console.warn('Audio update failed', error);
    }
  }

  /** Plays the ferry's phrase as soon as sound is allowed, unless the arrival is over by then. */
  playArrivalCue(isStillArriving: () => boolean): void {
    const { director } = this.audio;
    void director.unlock().then(() => { if (isStillArriving()) director.playArrivalCue(); });
  }

  dispose(): void {
    this.listening.abort();
    this.unsubscribe();
    this.audio.director.dispose();
  }
}
