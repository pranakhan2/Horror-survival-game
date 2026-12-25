/**
 * The whole bed of sound under the game. Continuous layers each run through their own
 * fader; occasional layers trigger one-shots. When the game ends, an "epilogue"
 * leaves only the layers that belong to that ending.
 */
import { GlidingParameter } from '../envelope';
import type { BusName, Mixer } from '../mixer';
import type { NoiseBank } from '../noise';
import { Patch } from '../patch';
import { ChoirLayer } from './choir';
import { CombatLayer } from './combat';
import { DistanceLayer } from './distance';
import { DreadLayer } from './dread';
import { DroneLayer } from './drone';
import { InteriorLayer } from './interior';
import type { AmbienceLayer, PlaySound } from './layer';
import { MarshLayer } from './marsh';
import { MindLayer } from './mind';
import type { Mood } from './mood';
import { SeaLayer } from './sea';
import { WindLayer } from './wind';

/** The layers that sound continuously, and so need fading rather than merely not triggering. */
type ContinuousLayerName = 'wind' | 'sea' | 'drone' | 'choir' | 'mind' | 'dread';

/** What remains of the ambience after the game has ended: a level, 0..1, for each continuous layer. */
export type Epilogue = Readonly<Record<ContinuousLayerName, number>>;

const FADER_GLIDE_SECONDS = 1.2;
const REVERB_AMOUNT = { wind: 0, sea: 0.05, drone: 0, choir: 0.6, mind: 0, dread: 0.3 } as const satisfies Epilogue;

export class Ambience {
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
      new DreadLayer(this.patchFor('dread', 'ambience')),
    ];
    this.occasionalLayers = [mind, new InteriorLayer(play), new DistanceLayer(play), new MarshLayer(play), new CombatLayer(play)];
  }

  get nodeCount(): number {
    return this.patches.reduce((total, patch) => total + patch.nodeCount, 0);
  }

  update(mood: Mood, elapsedSeconds: number): void {
    const now = this.context.currentTime;
    if (this.epilogue) composeForEpilogue(mood);
    this.mixer.setIndoors(mood.indoors);
    this.mixer.setPitchWobble(mood.unease);
    this.mixer.setHushed(mood.hushed);
    for (const layer of this.continuousLayers) layer.update(mood, elapsedSeconds, now);
    if (this.epilogue) return;
    for (const layer of this.occasionalLayers) layer.update(mood, elapsedSeconds, now);
  }

  /** Lets go of everything that does not belong to the ending. There is no way back; a new game has a new director. */
  beginEpilogue(epilogue: Epilogue): void {
    this.epilogue = epilogue;
    for (const [name, fader] of this.faders) fader.glideTo(epilogue[name], this.context.currentTime);
  }

  dispose(): void {
    for (const patch of this.patches) patch.dispose();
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

/** Whatever the player's last state was, the ending is heard in the open air with a clear head. */
function composeForEpilogue(mood: Mood): void {
  mood.indoors = false;
  mood.inCombat = false;
  mood.unease = 0;
  mood.dread = 0;
  mood.hushed = false;
  mood.nearRitualSite = 0;
  mood.nearSea = Math.max(mood.nearSea, 0.8);
}
