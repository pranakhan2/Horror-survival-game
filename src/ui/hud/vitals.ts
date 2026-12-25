/** Health and sanity, top left: two slim bars, and in words which way the mind is going, and whether he is running or can no longer run. */
import { isPlayerRunning, isWinded, sanityChangePerMinute } from '../../sim/gameplay';
import type { Game } from '../../game/game';
import { element, setShown, setText, setVariable } from '../dom';
import { icon } from '../icons';
import { cradle, eye } from '../ornament/ornaments';

/** Change per game minute below which sanity counts as holding steady. */
const STEADY_RATE = 0.02;
/** Share of the whole below which a bar is marked as worrying. */
const WORRYING_SHARE = 0.3;

export class Vitals {
  private readonly health = new VitalBar('Health', 'health');
  private readonly sanity = new VitalBar('Sanity', 'sanity');
  private readonly trend = element('p', { class: 'vitals__trend' });
  private readonly paceName = element('span');
  private readonly pace = element('p', { class: 'vitals__pace' }, icon('flee'), this.paceName);
  private readonly eye = eye();
  readonly element = element('div', { class: 'vitals' }, cradle(), this.health.element, this.sanity.element, element('div', { class: 'vitals__states' }, this.trend, this.pace));

  constructor(private readonly game: Game) {
    this.eye.classList.add('vital__eye');
    this.sanity.element.lastElementChild!.before(this.eye);
  }

  update(): void {
    const { player } = this.game.state;
    this.health.show(player.health, player.maxHealth);
    this.sanity.show(player.sanity, player.maxSanity);
    this.stare(player.sanity / player.maxSanity);
    const change = sanityChangePerMinute(this.game.context);
    const isFalling = change < -STEADY_RATE;
    const isRising = change > STEADY_RATE && player.sanity < player.maxSanity;
    setText(this.trend, isFalling ? 'Sanity is falling' : isRising ? 'Sanity is rising' : '');
    this.trend.classList.toggle('is-falling', isFalling);
    const isOutOfBreath = this.game.state.combat === null && isWinded(this.game.state);
    setText(this.paceName, isOutOfBreath ? 'Out of breath' : 'Running');
    this.pace.classList.toggle('is-winded', isOutOfBreath);
    setShown(this.pace, isOutOfBreath || (player.path.length > 0 && isPlayerRunning(this.game.context)));
  }

  /** As the mind goes the eye opens wider, and its pupil closes to a slit. */
  private stare(sanity: number): void {
    setVariable(this.eye, '--lid', (0.45 + 0.6 * (1 - sanity)).toFixed(2));
    setVariable(this.eye, '--pupil', sanity.toFixed(2));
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
