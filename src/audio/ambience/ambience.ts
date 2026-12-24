/**
 * The whole bed of sound under the game. Continuous layers each run through their own
 * fader; occasional layers trigger one-shots. When the game ends, an "epilogue"
 * leaves only the layers that belong to that ending.
 */
import type { AudioConditions } from '../conditions';
import { GlidingParameter } from '../envelope';
import type { BusName, Mixer } from '../mixer';
import type { NoiseBank } from '../noise';
import { Patch } from '../patch';
import { ChoirLayer } from './choir';
import { CombatLayer } from './combat';
import { DistanceLayer } from './distance';
import { DroneLayer } from './drone';
import { InteriorLayer } from './interior';
import type { AmbienceLayer, PlaySound } from './layer';
import { MarshLayer } from './marsh';
import { MindLayer } from './mind';
import { createMood, readMood } from './mood';
import { SeaLayer } from './sea';
import { WindLayer } from './wind';

/** The layers that sound continuously, and so need fading rather than merely not triggering. */
type ContinuousLayerName = 'wind' | 'sea' | 'drone' | 'choir' | 'mind';

/** What remains of the ambience after the game has ended: a level, 0..1, for each continuous layer. */
export type Epilogue = Readonly<Record<ContinuousLayerName, number>>;

const FADER_GLIDE_SECONDS = 1.2;
const REVERB_AMOUNT = { wind: 0, sea: 0.05, drone: 0, choir: 0.6, mind: 0 } as const satisfies Epilogue;

export class Ambience {
  private readonly mood = createMood();
  private readonly patches: Patch[] = [];
  private readonly faders = new Map<ContinuousLayerName, GlidingParameter>();
  private readonly continuousLayers: readonly AmbienceLayer[];
  private readonly occasionalLayers: readonly AmbienceLayer[];
  private epilogue: Epilogue | null = null;

  constructor(
    private readonly context: BaseAudioContext, private readonly mixer: Mixer, private readonly noiseBank: NoiseBank, play: PlaySound,
  ) {
    const mind = new MindLayer(this.patchFor('mind', 'ambience'), play);
    this.continuousLayers = [
      new WindLayer(this.patchFor('wind', 'outdoors')),
      new SeaLayer(this.patchFor('sea', 'outdoors')),
      new DroneLayer(this.patchFor('drone', 'ambience')),
      new ChoirLayer(this.patchFor('choir', 'ambience')),
    ];
    this.occasionalLayers = [mind, new InteriorLayer(play), new DistanceLayer(play), new MarshLayer(play), new CombatLayer(play)];
  }

  get nodeCount(): number {
    return this.patches.reduce((total, patch) => total + patch.nodeCount, 0);
  }

  update(conditions: AudioConditions, elapsedSeconds: number): void {
    const now = this.context.currentTime;
    readMood(conditions, this.mood);
    if (this.epilogue) this.composeForEpilogue();
    this.mixer.setIndoors(this.mood.indoors);
    this.mixer.setPitchWobble(this.mood.unease);
    for (const layer of this.continuousLayers) layer.update(this.mood, elapsedSeconds, now);
    if (this.epilogue) return;
    for (const layer of this.occasionalLayers) layer.update(this.mood, elapsedSeconds, now);
  }

  /** Lets go of everything that does not belong to the ending. There is no way back; a new game has a new director. */
  beginEpilogue(epilogue: Epilogue): void {
    this.epilogue = epilogue;
    for (const [name, fader] of this.faders) fader.glideTo(epilogue[name], this.context.currentTime);
  }

  dispose(): void {
    for (const patch of this.patches) patch.dispose();
  }

  /** Whatever the player's last state was, the ending is heard in the open air with a clear head. */
  private composeForEpilogue(): void {
    this.mood.indoors = false;
    this.mood.inCombat = false;
    this.mood.unease = 0;
    this.mood.nearRitualSite = 0;
    this.mood.nearSea = Math.max(this.mood.nearSea, 0.8);
  }

  private patchFor(name: ContinuousLayerName, busName: BusName): Patch {
    const patch = new Patch(this.context, this.noiseBank);
    const bus = this.mixer.bus(busName);
    patch.output.connect(bus.dry);
    const reverbSend = patch.gain(REVERB_AMOUNT[name]);
    patch.output.connect(reverbSend);
    reverbSend.connect(bus.reverb);
    this.faders.set(name, new GlidingParameter(patch.output.gain, FADER_GLIDE_SECONDS, 1));
    this.patches.push(patch);
    return patch;
  }
}
