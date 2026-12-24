/** A fight has no music, only a slow pulse underneath and now and then a bow drawn across metal. */
import { IrregularTimer, randomBetween } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';
import { SteadyRhythm } from './rhythm';

const PULSE_SECONDS = 1.9;

export class CombatLayer implements AmbienceLayer {
  private readonly pulse = new SteadyRhythm();
  private readonly swells = new IrregularTimer(6, 15);

  constructor(private readonly play: PlaySound) {}

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    if (!mood.inCombat) return;
    this.pulse.scheduleBeats(now, PULSE_SECONDS, this.beat);
    if (this.swells.goesOff(elapsedSeconds)) this.play('bowedMetalSwell', { pan: randomBetween(-0.7, 0.7) });
  }

  private readonly beat = (delaySeconds: number): void => this.play('combatPulse', { delaySeconds });
}
