/** Figures kept on screen while testing, and the small tag that says the game is not being played straight. */
import type { FrameStatistics } from '../../render/view';
import { tileIndex } from '../../core/grid';
import { element, setShown, setText } from '../dom';
import type { UiContext } from '../uiContext';
import { dayAndTime } from '../wording';

const SECONDS_BETWEEN_UPDATES = 0.25;

export class DebugReadout {
  private readonly tag = element('div', { class: 'debug-tag' });
  private readonly figures = element('div', { class: 'debug-figures' });
  readonly element = element('div', { class: 'debug-readout' }, this.tag, this.figures);
  private secondsUntilUpdate = 0;

  constructor(private readonly ui: UiContext) {}

  update(seconds: number, statistics: FrameStatistics): void {
    this.secondsUntilUpdate -= seconds;
    if (this.secondsUntilUpdate > 0) return;
    this.secondsUntilUpdate = SECONDS_BETWEEN_UPDATES;
    const { debug, settings } = this.ui;
    setShown(this.element, debug.isEnabled);
    if (!debug.isEnabled) return;
    const altered = [
      ...(debug.timeScale === 1 ? [] : [debug.timeScale === 0 ? 'time stopped' : `time ${debug.timeScale}×`]),
      ...debug.activeOptions.map(inWords), ...(debug.isTeleportArmed ? ['tap to teleport'] : []),
    ];
    setText(this.tag, `Debug: ${altered.join(', ')}`);
    setShown(this.tag, altered.length > 0);
    setShown(this.figures, settings.current.debugReadout);
    if (settings.current.debugReadout) setText(this.figures, this.describe(statistics));
  }

  private describe({ drawCalls, triangles, renderScale, pixelWidth, pixelHeight }: FrameStatistics): string {
    const { game: { state, island }, debug: { frames, timeScale } } = this.ui;
    const { tile } = state.player;
    const site = island.sites[island.siteAt[tileIndex(island.size, tile.x, tile.y)]!];
    return [
      `${frames.framesPerSecond.toFixed(0)} fps, ${frames.frameMilliseconds.toFixed(1)} ms (code ${frames.workMilliseconds.toFixed(1)}), scale ${renderScale.toFixed(2)}, ${pixelWidth}×${pixelHeight}`,
      `${drawCalls} draws, ${Math.round(triangles / 1000)}k triangles`,
      `${tile.x},${tile.y} ${site?.name ?? 'open ground'}`,
      `${dayAndTime(state.clockMinutes)}, ${timeScale}×, tension ${Math.round(state.storyteller.tension)}`,
    ].join('\n');
  }
}

/** "steadyMind" becomes "steady mind". */
function inWords(option: string): string {
  return option.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
}
