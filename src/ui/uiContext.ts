/** What every panel is handed: the game, the story, and the ways a panel may affect the rest of the interface. */
import type { DebugMode } from '../app/debugMode';
import type { SettingsStore } from '../app/settings';
import type { GridPoint } from '../core/grid';
import type { Game } from '../game/game';
import type { ActionResult } from '../sim/gameplay';
import type { QuickUseChoices } from './quickUse';
import type { ReadingMarks } from './readingMarks';
import type { StoryDecisions } from './storyDecisions';
import type { StoryPort } from './storyPort';
import type { Banner } from './widgets/banner';
import type { Curtain } from './widgets/curtain';
import type { PanelHost } from './widgets/panelHost';

export interface UiContext {
  readonly game: Game;
  readonly story: StoryPort;
  readonly decisions: StoryDecisions;
  readonly settings: SettingsStore;
  readonly debug: DebugMode;
  readonly panels: PanelHost;
  readonly curtain: Curtain;
  readonly banner: Banner;
  readonly readingMarks: ReadingMarks;
  readonly quickUse: QuickUseChoices;
  /** Shows the reason when an intent was refused. Returns whether it succeeded. */
  attempt(result: ActionResult): boolean;
  /** Says something briefly. */
  notify(text: string): void;
  /** Sends the player walking and shows the route. */
  walkTo(tile: GridPoint): void;
  /** Lights up tiles in the scene (a build plot, say); an empty list clears them. */
  highlightArea(tiles: GridPoint[]): void;
  /** Goes back to the title, keeping the save or throwing it away. */
  leaveGame(options: { deleteSave: boolean }): void;
  /** Leaves this game for another, given as saved text. Refuses, and changes nothing, if the text cannot be read. */
  loadGame(save: string): ActionResult;
}
