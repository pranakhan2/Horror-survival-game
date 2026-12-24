/** Inside old houses: timber that shifts its weight, and in some rooms, for a while, a clock still going. */
import { IrregularTimer, randomBetween } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';
import { SteadyRhythm } from './rhythm';

const CLOCK_BEAT_SECONDS = 1;
const CLOCK_HEARD_SECONDS = { shortest: 18, longest: 45 };
const CLOCK_SILENT_SECONDS = { shortest: 40, longest: 110 };
const CHANCE_OF_CLOCK_ON_ENTERING = 0.45;

export class InteriorLayer implements AmbienceLayer {
  private readonly creaks = new IrregularTimer(9, 30);
  private readonly clock = new SteadyRhythm();
  private clockIsHeard = false;
  private secondsUntilClockChanges = 0;
  private wasIndoors = false;
  private nextIsTock = false;

  constructor(private readonly play: PlaySound) {}

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    if (mood.indoors && !this.wasIndoors) this.setClockHeard(Math.random() < CHANCE_OF_CLOCK_ON_ENTERING);
    this.wasIndoors = mood.indoors;
    if (!mood.indoors || mood.inCombat) return;

    if (this.creaks.goesOff(elapsedSeconds * (1 + 0.6 * mood.night))) {
      this.play('timberCreak', { pan: randomBetween(-0.8, 0.8), loudness: randomBetween(0.4, 1) });
    }
    this.secondsUntilClockChanges -= elapsedSeconds;
    if (this.secondsUntilClockChanges <= 0) this.setClockHeard(!this.clockIsHeard);
    if (this.clockIsHeard) this.clock.scheduleBeats(now, CLOCK_BEAT_SECONDS, this.tick);
  }

  private setClockHeard(heard: boolean): void {
    this.clockIsHeard = heard;
    const { shortest, longest } = heard ? CLOCK_HEARD_SECONDS : CLOCK_SILENT_SECONDS;
    this.secondsUntilClockChanges = randomBetween(shortest, longest);
  }

  private readonly tick = (delaySeconds: number): void => {
    this.play(this.nextIsTock ? 'clockTock' : 'clockTick', { delaySeconds, pan: 0.45 });
    this.nextIsTock = !this.nextIsTock;
  };
}
