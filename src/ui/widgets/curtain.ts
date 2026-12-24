/** A fade to black, for sleep and for losing consciousness. Play is paused while it is down. */
import { element, setText, wait } from '../dom';

const FALL_MILLISECONDS = 700;
const RISE_MILLISECONDS = 1100;

export interface CurtainOptions {
  text: string;
  /** How long the text stays, in milliseconds. */
  holdMilliseconds?: number;
  /** Black at once, when the scene behind has already changed. */
  isSudden?: boolean;
}

export class Curtain {
  private readonly caption = element('p', { class: 'curtain__text' });
  readonly element = element('div', { class: 'curtain' }, this.caption);
  private playing = 0;

  get isActive(): boolean { return this.playing > 0; }

  /** Lowers the curtain, runs `whileDark` unseen, and raises it again. */
  async play(options: CurtainOptions, whileDark?: () => void): Promise<void> {
    this.playing++;
    setText(this.caption, options.text);
    this.element.classList.toggle('is-sudden', options.isSudden ?? false);
    this.element.classList.add('is-down');
    await wait(options.isSudden ? 60 : FALL_MILLISECONDS);
    whileDark?.();
    await wait(options.holdMilliseconds ?? 1800);
    this.element.classList.remove('is-down', 'is-sudden');
    await wait(RISE_MILLISECONDS);
    this.playing--;
  }
}
