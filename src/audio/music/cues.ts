/** Which music belongs to the present moment. */
import type { MonsterKind } from '../../content/ids';
import type { SiteKind } from '../../world/types';
import type { Mood } from '../ambience/mood';

export type CueName =
  | 'exploreDay'
  | 'exploreNight'
  | 'home'         // safe inside the family house: the only warm music there is
  | 'shelter'      // barred in somewhere else, listening
  | 'nearRitual'   // the choir takes up the hymn
  | 'uneasy'       // sanity slipping: the tune goes wrong
  | 'remembering'  // sanity all but gone: the tune comes right
  | 'stalked'      // seen, but not yet reached
  | 'combat';

export interface Cue {
  name: CueName;
  siteKind: SiteKind | null;
  /** The kind of fight, for combat only. */
  threat: Threat;
}

/** Three creatures are too strange or too large for ordinary fighting music. */
export type Threat = 'ordinary' | 'deepOne' | 'colour' | 'unravelled';

const NEAR_RITUAL = 0.35;
const UNEASY_BELOW_SANITY = 0.4;
const REMEMBERING_BELOW_SANITY = 0.14;
const NIGHTFALL = 0.5;

export function chooseCue(mood: Mood): Cue {
  const name = chooseCueName(mood);
  const dependsOnPlace = name === 'exploreDay' || name === 'exploreNight' || name === 'uneasy';
  return {
    name,
    siteKind: dependsOnPlace ? mood.siteKind : null,
    threat: name === 'combat' ? threatOf(mood.threatKind) : 'ordinary',
  };
}

function chooseCueName(mood: Mood): CueName {
  if (mood.inCombat) return 'combat';
  if (mood.stalked) return 'stalked';
  if (mood.sanity < REMEMBERING_BELOW_SANITY) return 'remembering';
  if (mood.nearRitualSite > NEAR_RITUAL) return 'nearRitual';
  if (mood.atHomeBase) return 'home';
  if (mood.inShelter) return 'shelter';
  if (mood.sanity < UNEASY_BELOW_SANITY) return 'uneasy';
  return mood.night > NIGHTFALL ? 'exploreNight' : 'exploreDay';
}

function threatOf(kind: MonsterKind | null): Threat {
  switch (kind) {
    case 'tide_horror': return 'deepOne';
    case 'whisperer': return 'colour';
    case 'unraveled': return 'unravelled';
    default: return 'ordinary';
  }
}

export function isSameCue(one: Cue, other: Cue): boolean {
  return one.name === other.name && one.siteKind === other.siteKind && one.threat === other.threat;
}

/** Danger does not wait for the end of a phrase. */
export function isUrgent(cue: Cue): boolean {
  return cue.name === 'combat' || cue.name === 'stalked';
}
