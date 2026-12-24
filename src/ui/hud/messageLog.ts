/** The running account of what happens, bottom left: the last few lines, or all of them when tapped. */
import type { LogTone } from '../../sim/events';
import { element } from '../dom';

/** `note` is for small gains that should not compete with the story. */
export type LineTone = LogTone | 'note';

const LINES_KEPT = 80;
const FRESH_MILLISECONDS = 9000;

export class MessageLog {
  private readonly lines = element('div', { class: 'log__lines' });
  readonly element = element('div', { class: 'log', attributes: { role: 'log', tabindex: '0', 'aria-label': 'What has happened' }, onClick: () => this.toggle() }, this.lines);

  add(text: string, tone: LineTone): void {
    const line = element('p', { class: `log__line log__line--${tone} is-fresh`, text });
    this.lines.append(line);
    while (this.lines.childElementCount > LINES_KEPT) this.lines.firstElementChild?.remove();
    window.setTimeout(() => line.classList.remove('is-fresh'), FRESH_MILLISECONDS);
    this.showNewest();
  }

  private toggle(): void {
    this.element.classList.toggle('is-expanded');
    this.showNewest();
  }

  /** The list is stacked from the bottom (see hud.css), so its resting place is the newest line. */
  private showNewest(): void {
    this.element.scrollTop = 0;
  }
}
