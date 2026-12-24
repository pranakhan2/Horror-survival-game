/** Engages the right composer for a cue. */
import type { Cue } from '../cues';
import type { Composer } from '../score';
import { colourOf } from '../siteColours';
import { createCombatComposer } from './combat';
import { ExploringComposer, type ExploringStyle } from './exploring';
import { RitualComposer } from './ritual';
import { StalkedComposer } from './stalked';

const DAY_SECONDS_PER_BEAT = 1.08;
const NIGHT_SECONDS_PER_BEAT = 1.35;

/** Exploring by day, before the place has had its say. */
const BY_DAY = { melodyShare: 0.5, secondsPerBeat: DAY_SECONDS_PER_BEAT, octaveShift: 0, velocity: 0.6, bedChance: 0.6 } as const;
/** Lower, slower, and with more room left around it. */
const BY_NIGHT = { melodyShare: 0.42, secondsPerBeat: NIGHT_SECONDS_PER_BEAT, octaveShift: -1, velocity: 0.62, bedChance: 0.85 } as const;

const AT_HOME: ExploringStyle = {
  mode: 'major', melody: ['musicBox', 'feltPiano', 'feltPiano'], bed: 'strings', hymnChance: 0.5, harmonised: false, healed: true,
  melodyShare: 0.5, secondsPerBeat: 0.95, octaveShift: 0, velocity: 0.42, bedChance: 0.5,
};
const IN_SHELTER: ExploringStyle = {
  mode: 'aeolian', melody: ['feltPiano'], bed: 'glass', hymnChance: 0.3, harmonised: false,
  melodyShare: 0.3, secondsPerBeat: 1.4, octaveShift: 1, velocity: 0.35, bedChance: 0.5,
};
/** The hymn as you now recall it, from before you were born. */
const REMEMBERING: ExploringStyle = {
  mode: 'major', melody: ['choirVoice', 'musicBox', 'strings'], bed: 'choirVoice', hymnChance: 0.9, harmonised: false, healed: true,
  melodyShare: 0.65, secondsPerBeat: 1.25, octaveShift: 0, velocity: 0.7, bedChance: 1,
};

export function createComposer(cue: Cue): Composer {
  const { mode, melody, bed, hymnChance, harmonised = false } = colourOf(cue.siteKind);
  const place = { mode, melody, bed, hymnChance, harmonised };
  switch (cue.name) {
    case 'exploreDay': return new ExploringComposer({ ...place, ...BY_DAY });
    case 'exploreNight': {
      // Open country darkens at night; places keep their own colour.
      const night = cue.siteKind === null ? { mode: 'aeolian', bed: 'harmonium' } as const : {};
      return new ExploringComposer({ ...place, ...BY_NIGHT, ...night });
    }
    case 'uneasy': return new ExploringComposer({
      ...place, ...BY_NIGHT, octaveShift: 0, melodyShare: 0.5, hymnChance: Math.max(0.7, hymnChance), bed: 'reversedStrings',
    });
    case 'home': return new ExploringComposer(AT_HOME);
    case 'shelter': return new ExploringComposer(IN_SHELTER);
    case 'remembering': return new ExploringComposer(REMEMBERING);
    case 'nearRitual': return new RitualComposer();
    case 'stalked': return new StalkedComposer();
    case 'combat': return createCombatComposer(cue.threat);
  }
}
