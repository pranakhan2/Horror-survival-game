/** Moves between the title, the loading screen and the game itself. */
import { Game } from '../game/game';
import { deleteStoredGame, hasSavedGame, loadStoredGame } from '../game/saveSlot';
import { nextPaint } from '../ui/dom';
import { ReadingMarks } from '../ui/readingMarks';
import { createErrorScreen } from '../ui/screens/error';
import { createLoadingScreen } from '../ui/screens/loading';
import { type NewGameChoices, createTitleScreen } from '../ui/screens/title';
import { GameSession } from './gameSession';
import { SettingsStore } from './settings';

declare global {
  interface Window {
    /** The running session, for trying things out from the console. Present only during development. */
    __session?: GameSession;
  }
}

export class App {
  private readonly settings = new SettingsStore();
  private session: GameSession | null = null;

  constructor(private readonly sceneRoot: HTMLElement, private readonly interfaceRoot: HTMLElement) {}

  showTitle(notice?: string): void {
    this.interfaceRoot.replaceChildren(createTitleScreen({
      hasSavedGame: hasSavedGame(), settings: this.settings, notice,
      onContinue: () => void this.continueGame(),
      onBegin: (choices) => void this.beginGame(choices),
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
      this.showTitle('The last game could not be read. It may be from an older version.');
      return;
    }
    this.play(() => game, false);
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
