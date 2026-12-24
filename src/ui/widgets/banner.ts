/** Large, brief lettering across the upper part of the scene: a place found, a fight begun. */
import { element, fillWith } from '../dom';

const SHOWN_MILLISECONDS = 3600;

export type BannerTone = 'place' | 'danger' | 'relief';

export class Banner {
  readonly element = element('div', { class: 'banner', attributes: { 'aria-live': 'polite' } });
  private hideTimer = 0;

  show(title: string, tone: BannerTone, subtitle?: string): void {
    window.clearTimeout(this.hideTimer);
    fillWith(this.element, element('div', { class: `banner__content banner__content--${tone}` },
      element('div', { class: 'banner__title', text: title }),
      subtitle && element('div', { class: 'banner__subtitle', text: subtitle })));
    this.hideTimer = window.setTimeout(() => fillWith(this.element), SHOWN_MILLISECONDS);
  }
}
