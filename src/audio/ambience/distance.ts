/** Everything heard from far away: the fog-horn, the bell-buoy, and what moves about at night. Rare on purpose. */
import type { SoundName } from '../effects/sounds';
import { IrregularTimer, randomBetween, randomChoice } from '../random';
import type { AmbienceLayer, PlaySound } from './layer';
import type { Mood } from './mood';

const NIGHT_SOUNDS = ['distantKnock', 'farCry', 'wetDragging'] as const satisfies readonly SoundName[];
/** Night sounds begin once dusk is this far along. */
const DARK_ENOUGH = 0.6;

export class DistanceLayer implements AmbienceLayer {
  private readonly fogHorn = new IrregularTimer(70, 190);
  private readonly bellBuoy = new IrregularTimer(45, 130);
  private readonly nightSounds = new IrregularTimer(35, 110);

  constructor(private readonly play: PlaySound) {}

  update(mood: Mood, elapsedSeconds: number): void {
    // A fight holds the attention; the far island waits.
    if (mood.inCombat) return;
    if (this.fogHorn.goesOff(elapsedSeconds)) {
      this.play('fogHorn', { pan: randomBetween(-0.6, 0.6), loudness: 0.55 + 0.45 * mood.nearSea });
    }
    if (this.bellBuoy.goesOff(elapsedSeconds * (0.4 + 0.6 * mood.nearSea))) {
      this.play('bellBuoy', { pan: randomBetween(-0.8, 0.8), loudness: 0.35 + 0.65 * mood.nearSea });
    }
    if (mood.night >= DARK_ENOUGH && this.nightSounds.goesOff(elapsedSeconds * (1 + 0.5 * mood.unease))) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.play(randomChoice(NIGHT_SOUNDS), { pan: side * randomBetween(0.4, 1), loudness: randomBetween(0.5, 1) });
    }
  }
}
