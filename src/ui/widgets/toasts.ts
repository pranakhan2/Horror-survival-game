/** Brief notices, mostly the reason something could not be done. */
import { element } from '../dom';

const SHOWN_MILLISECONDS = 3200;
const MOST_AT_ONCE = 3;

export class Toasts {
  readonly element = element('div', { class: 'toasts', attributes: { role: 'status', 'aria-live': 'polite' } });

  show(text: string, tone: 'plain' | 'heavy' = 'plain'): void {
    const last = this.element.lastElementChild;
    if (last?.textContent === text) last.remove(); // saying it again restarts it
    while (this.element.childElementCount >= MOST_AT_ONCE) this.element.firstElementChild?.remove();
    const toast = element('div', { class: `toast toast--${tone}`, text });
    this.element.append(toast);
    window.setTimeout(() => toast.remove(), SHOWN_MILLISECONDS);
  }
}
