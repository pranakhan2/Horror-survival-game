/** The marsh, breathing out a bubble at a time. */
import { IrregularTimer, randomBetween } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';

export class MarshLayer implements AmbienceLayer {
  private readonly bubbles = new IrregularTimer(0.9, 4.5);

  constructor(private readonly play: PlaySound) {}

  update(mood: Mood, elapsedSeconds: number): void {
    if (!mood.inMarsh || !this.bubbles.goesOff(elapsedSeconds)) return;
    this.play('marshBubble', { pan: randomBetween(-0.9, 0.9), loudness: randomBetween(0.3, 1) });
  }
}
