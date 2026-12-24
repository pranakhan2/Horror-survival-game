/**
 * A fall into black, for sleep and for losing consciousness. Play is paused while it is
 * down, and it stays down until the player has read the line on it and taps.
 */
import { element, setShown, setText, wait } from '../dom';

const FALL_MILLISECONDS = 700;
const SUDDEN_FALL_MILLISECONDS = 60;
const RISE_MILLISECONDS = 1100;
/** Taps meant for the scene are still landing when the dark comes down; they do not count. */
const MILLISECONDS_BEFORE_TAPS_COUNT = 900;

export interface CurtainOptions {
  text: string;
  /** Black at once, when the scene behind has already changed. */
  isSudden?: boolean;
}

export class Curtain {
  private readonly caption = element('p', { class: 'curtain__text' });
  private readonly prompt = element('p', { class: 'tap-prompt', text: 'Tap to continue' });
  readonly element = element('div', { class: 'curtain', attributes: { role: 'status' }, onClick: () => this.lift() }, this.caption, this.prompt);
  private playing = 0;
  private raise: (() => void) | null = null;

  get isActive(): boolean { return this.playing > 0; }

  /** Lowers the curtain, and raises it when the player taps. */
  async play({ text, isSudden = false }: CurtainOptions): Promise<void> {
    this.playing++;
    setText(this.caption, text);
    setShown(this.prompt, false);
    this.element.classList.toggle('is-sudden', isSudden);
    this.element.classList.add('is-down');
    await wait((isSudden ? SUDDEN_FALL_MILLISECONDS : FALL_MILLISECONDS) + MILLISECONDS_BEFORE_TAPS_COUNT);
    setShown(this.prompt, true);
    await new Promise<void>((resolve) => { this.raise = resolve; });
    this.element.classList.remove('is-down', 'is-sudden');
    await wait(RISE_MILLISECONDS);
    this.playing--;
  }

  /** What a tap does, once the line has had time to appear. */
  lift(): void {
    this.raise?.();
    this.raise = null;
  }
}
