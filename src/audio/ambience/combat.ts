/** What a fight adds to the air itself: now and then, somewhere behind it, a bow drawn across metal. The pulse belongs to the music. */
import { IrregularTimer, randomBetween } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';

export class CombatLayer implements AmbienceLayer {
  private readonly swells = new IrregularTimer(6, 15);

  constructor(private readonly play: PlaySound) {}

  update(mood: Mood, elapsedSeconds: number): void {
    if (mood.inCombat && this.swells.goesOff(elapsedSeconds)) this.play('bowedMetalSwell', { pan: randomBetween(-0.7, 0.7) });
  }
}
