/** Health and sanity, top left: two slim bars, and which way the mind is going. */
import { sanityChangePerMinute } from '../../sim/gameplay';
import type { Game } from '../../game/game';
import { element, setText, setVariable } from '../dom';
import { icon } from '../icons';

/** Change per game minute below which sanity counts as holding steady. */
const STEADY_RATE = 0.02;
/** Share of the whole below which a bar is marked as worrying. */
const WORRYING_SHARE = 0.3;

export class Vitals {
  private readonly health = new VitalBar('Health', 'health');
  private readonly sanity = new VitalBar('Sanity', 'sanity');
  private readonly rising = icon('rising', 'icon vital__trend is-rising');
  private readonly falling = icon('falling', 'icon vital__trend is-falling');
  readonly element = element('div', { class: 'vitals' }, this.health.element, this.sanity.element);

  constructor(private readonly game: Game) {
    this.sanity.element.append(this.rising, this.falling);
  }

  update(): void {
    const { player } = this.game.state;
    this.health.show(player.health, player.maxHealth);
    this.sanity.show(player.sanity, player.maxSanity);
    const change = sanityChangePerMinute(this.game.context);
    this.rising.classList.toggle('is-shown', change > STEADY_RATE && player.sanity < player.maxSanity);
    this.falling.classList.toggle('is-shown', change < -STEADY_RATE);
  }
}

class VitalBar {
  private readonly number = element('span', { class: 'vital__number' });
  private readonly bar = element('div', { class: 'meter' }, element('div', { class: 'meter__fill' }));
  readonly element: HTMLElement;

  constructor(label: string, kind: string) {
    this.element = element('div', { class: `vital vital--${kind}` }, element('span', { class: 'vital__label', text: label }), this.bar, this.number);
  }

  show(value: number, maximum: number): void {
    setText(this.number, String(Math.ceil(value)));
    setVariable(this.bar, '--fill', (value / maximum).toFixed(3));
    this.element.classList.toggle('is-worrying', value / maximum < WORRYING_SHARE);
  }
}
