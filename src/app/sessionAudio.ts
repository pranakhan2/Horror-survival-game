/** Sound for one sitting: follows the volume settings, falls silent with the page, and is thrown away at the end. */
import type { Game } from '../game/game';
import { type GameAudio, createGameAudio } from '../game/gameAudio';
import type { SettingsStore } from './settings';

export class SessionAudio {
  private readonly audio: GameAudio;
  private readonly listening = new AbortController();
  private readonly unsubscribe: () => void;

  constructor(game: Game, settings: SettingsStore) {
    this.audio = createGameAudio(game);
    const { director } = this.audio;
    const applyVolumes = (): void => {
      const { masterVolume, ambienceVolume, effectsVolume } = settings.current;
      director.setVolumes({ master: masterVolume, ambience: ambienceVolume, effects: effectsVolume });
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
    this.audio.update(seconds);
  }

  dispose(): void {
    this.listening.abort();
    this.unsubscribe();
    this.audio.director.dispose();
  }
}
