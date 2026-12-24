/** Saves the game every so often, after anything worth keeping, and whenever the page may be going away. */
import type { Game } from '../game/game';
import { storeGame } from '../game/saveSlot';

const SECONDS_BETWEEN_SAVES = 20;
/** After a notable event the save waits a moment, so that a flurry of them costs one save. */
const SECONDS_AFTER_EVENT = 1.5;

const NOTABLE_EVENTS = [
  'siteDiscovered', 'questStarted', 'questCompleted', 'structureBuilt', 'barricadeBuilt', 'survivorJoined', 'noteRead',
  'combatEnded', 'baseEstablished', 'perkChosen', 'playerCollapsed',
] as const;

export class Autosave {
  private secondsLeft = SECONDS_BETWEEN_SAVES;
  private hasWarned = false;
  private readonly listening = new AbortController();
  private readonly subscriptions: (() => void)[];

  /** `onFailure` is called once if the browser will not store anything. */
  constructor(private readonly game: Game, private readonly onFailure: () => void) {
    this.subscriptions = NOTABLE_EVENTS.map((name) => game.events.on(name, () => {
      this.secondsLeft = Math.min(this.secondsLeft, SECONDS_AFTER_EVENT);
    }));
    const { signal } = this.listening;
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.saveNow(); }, { signal });
    window.addEventListener('pagehide', () => this.saveNow(), { signal });
  }

  update(seconds: number): void {
    this.secondsLeft -= seconds;
    if (this.secondsLeft <= 0) this.saveNow();
  }

  saveNow(): void {
    this.secondsLeft = SECONDS_BETWEEN_SAVES;
    if (this.game.isOver || storeGame(this.game) || this.hasWarned) return;
    this.hasWarned = true;
    this.onFailure();
  }

  dispose(): void {
    this.listening.abort();
    this.subscriptions.forEach((unsubscribe) => unsubscribe());
  }
}
