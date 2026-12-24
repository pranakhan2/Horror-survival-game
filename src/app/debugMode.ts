/** The state of debug mode in one session: the speed of time, tap-to-teleport, and which options are on. */
import type { GridPoint } from '../core/grid';
import type { Game } from '../game/game';
import { type ActionResult, DEBUG_OPTIONS, DEBUG_USED_FLAG, type DebugOption } from '../sim/gameplay';
import { type DebugPort, createDebugPort } from './debugPort';
import { FrameMeter } from './frameMeter';
import type { SettingsStore } from './settings';

/** 0 stands still. */
export const TIME_SCALES = [0, 1, 2, 4, 8, 16] as const;

export class DebugMode {
  readonly port: DebugPort;
  readonly frames = new FrameMeter();
  /** While true, the next tap on the ground or the map moves the player there. */
  isTeleportArmed = false;
  private readonly unsubscribe: () => void;

  /** `onTeleported` is called after the player has been moved, so the camera can follow at once. */
  constructor(private readonly game: Game, private readonly settings: SettingsStore, private readonly onTeleported: () => void) {
    this.port = createDebugPort(game);
    this.unsubscribe = settings.subscribe(() => { if (!settings.isDebugging) this.reset(); });
    if (!settings.isDebugging) this.reset();
  }

  get isEnabled(): boolean { return this.settings.isDebugging; }

  get timeScale(): number { return this.game.timeScale; }

  setTimeScale(scale: number): void {
    this.game.timeScale = scale;
    if (scale > 1) this.game.state.flags[DEBUG_USED_FLAG] = true;
  }

  teleport(tile: GridPoint): ActionResult {
    this.isTeleportArmed = false;
    const result = this.port.teleport(tile);
    if (result.ok) this.onTeleported();
    return result;
  }

  /** The options that are on just now. */
  get activeOptions(): DebugOption[] {
    const options = this.port.options();
    return DEBUG_OPTIONS.filter((option) => options[option]);
  }

  dispose(): void { this.unsubscribe(); }

  /** Puts the game back to normal, so that nothing hidden is left working once debug mode is off. */
  private reset(): void {
    this.isTeleportArmed = false;
    this.game.timeScale = 1;
    for (const option of this.activeOptions) this.port.setOption(option, false);
  }
}
