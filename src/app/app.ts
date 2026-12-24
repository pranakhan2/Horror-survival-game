/** Moves between the title, the loading screen and the game itself. */
import { Game } from '../game/game';
import { deleteStoredGame, loadStoredGame } from '../game/saveSlot';
import { type ActionResult, deserialiseGameState } from '../sim/gameplay';
import { nextPaint } from '../ui/dom';
import { ReadingMarks } from '../ui/readingMarks';
import { createErrorScreen } from '../ui/screens/error';
import { createLoadingScreen } from '../ui/screens/loading';
import { type NewGameChoices, createTitleScreen } from '../ui/screens/title';
import { GameSession } from './gameSession';
import { type SavedGame, inspectSavedGame } from './savedGame';
import { SettingsStore } from './settings';

declare global {
  interface Window {
    /** The running session, for trying things out from the console. Present only during development. */
    __session?: GameSession;
  }
}

const UNREADABLE_SAVE_NOTICE = 'The island has changed since you last played, so your old game can no longer be opened. Please start a new one.';

export class App {
  private readonly settings = new SettingsStore();
  private session: GameSession | null = null;

  constructor(private readonly sceneRoot: HTMLElement, private readonly interfaceRoot: HTMLElement) {
    // The stylesheets hold the ornaments still on low quality.
    const markQuality = (): void => { document.documentElement.dataset.quality = this.settings.current.quality; };
    markQuality();
    this.settings.subscribe(markQuality);
  }

  showTitle(savedGame: SavedGame = inspectSavedGame()): void {
    this.interfaceRoot.replaceChildren(createTitleScreen({
      savedGame: savedGame.status === 'playable' ? savedGame.summary : null, settings: this.settings,
      notice: savedGame.status === 'unreadable' ? UNREADABLE_SAVE_NOTICE : undefined,
      onContinue: () => void this.continueGame(),
      onBegin: (choices) => void this.beginGame(choices),
      onLoad: (save) => this.openSave(save),
    }));
  }

  private async beginGame({ seed, difficulty, background }: NewGameChoices): Promise<void> {
    await this.showLoading();
    deleteStoredGame();
    ReadingMarks.clear();
    this.play(() => Game.startNew(seed, difficulty, background), true);
  }

  private async continueGame(): Promise<void> {
    await this.showLoading();
    const game = loadStoredGame();
    if (!game) {
      this.showTitle({ status: 'unreadable' });
      return;
    }
    this.play(() => game, false);
  }

  /** Opens a game from its saved text, in place of any being played. Refuses if the text cannot be read. */
  private openSave(save: string): ActionResult {
    try {
      deserialiseGameState(save);
    } catch (error) {
      return { ok: false, reason: error instanceof Error ? error.message : 'This is not a saved game.' };
    }
    void this.showLoading().then(() => {
      this.session?.dispose();
      this.play(() => Game.resume(save), false);
    });
    return { ok: true };
  }

  /** Making an island keeps the page busy, so the loading screen must be painted first. */
  private async showLoading(): Promise<void> {
    this.interfaceRoot.replaceChildren(createLoadingScreen());
    await nextPaint();
  }

  private play(openGame: () => Game, isNew: boolean): void {
    try {
      this.session = new GameSession({
        game: openGame(), isNew, sceneRoot: this.sceneRoot, interfaceRoot: this.interfaceRoot, settings: this.settings,
        onLeave: () => this.leaveGame(),
        onLoad: (save) => this.openSave(save),
      });
    } catch (error) {
      console.error(error);
      this.interfaceRoot.replaceChildren(createErrorScreen('The boat has turned back',
        'Something went wrong while the island was being made. Trying again, or with another name for the island, may help.'));
      return;
    }
    if (import.meta.env.DEV) window.__session = this.session;
  }

  private leaveGame(): void {
    this.session?.dispose();
    this.session = null;
    this.showTitle();
  }
}
