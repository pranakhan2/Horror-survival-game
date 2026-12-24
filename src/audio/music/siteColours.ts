/** How each kind of place tints the exploring music: its mode, its players, and the few notes that announce it. */
import type { SiteKind } from '../../world/types';
import type { InstrumentName } from './instruments';
import type { ModeName } from './modes';

export interface SiteColour {
  mode: ModeName;
  /** Who may carry a tune here. */
  melody: readonly [InstrumentName, ...InstrumentName[]];
  /** Who holds the ground beneath it. */
  bed: InstrumentName;
  /** Scale steps played when the place is first found. */
  signature: readonly [number, number, number];
  /** Likelihood that a tune is a piece of the hymn and not just wandering. */
  hymnChance: number;
  /** True where the hymn is given its proper chords. */
  harmonised?: true;
}

/** The open island between places. */
export const WILDS: SiteColour = {
  mode: 'dorian', melody: ['feltPiano', 'feltPiano', 'strings'], bed: 'strings', signature: [4, 2, 0], hymnChance: 0.4,
};

export const SITE_COLOURS: Readonly<Record<SiteKind, SiteColour>> = {
  ferry_dock: { mode: 'aeolian', melody: ['lowBrass', 'feltPiano'], bed: 'strings', signature: [0, 4, 3], hymnChance: 0.3 },
  village: { mode: 'aeolian', melody: ['feltPiano', 'strings'], bed: 'harmonium', signature: [2, 1, 4], hymnChance: 0.55 },
  family_home: { mode: 'dorian', melody: ['musicBox', 'feltPiano'], bed: 'strings', signature: [4, 5, 4], hymnChance: 0.35 },
  church: { mode: 'dorian', melody: ['harmonium'], bed: 'harmonium', signature: [0, 1, 2], hymnChance: 0.95, harmonised: true },
  cemetery: { mode: 'phrygian', melody: ['strings', 'choirVoice'], bed: 'bowedMetal', signature: [2, 1, 0], hymnChance: 0.45 },
  lighthouse: { mode: 'lydian', melody: ['glass', 'feltPiano'], bed: 'glass', signature: [4, 7, 3], hymnChance: 0.2 },
  ritual_site: { mode: 'phrygian', melody: ['choirVoice'], bed: 'choirVoice', signature: [0, 1, 4], hymnChance: 1 },
  farm: { mode: 'mixolydian', melody: ['feltPiano', 'strings'], bed: 'strings', signature: [4, 6, 3], hymnChance: 0.25 },
  cabin: { mode: 'aeolian', melody: ['feltPiano', 'musicBox'], bed: 'strings', signature: [4, 1, 2], hymnChance: 0.3 },
  radio_tower: { mode: 'lydian', melody: ['glass', 'musicBox'], bed: 'glass', signature: [0, 3, 6], hymnChance: 0.25 },
  shipwreck: { mode: 'aeolian', melody: ['lowBrass', 'strings'], bed: 'bowedMetal', signature: [4, 0, -3], hymnChance: 0.35 },
  quarry: { mode: 'locrian', melody: ['struckString', 'lowBrass'], bed: 'bowedMetal', signature: [0, 4, 1], hymnChance: 0.3 },
  fishing_camp: { mode: 'dorian', melody: ['strings', 'feltPiano'], bed: 'strings', signature: [0, 3, 1], hymnChance: 0.35 },
  standing_stones: { mode: 'phrygian', melody: ['glass', 'choirVoice'], bed: 'glass', signature: [0, 4, 1], hymnChance: 0.7 },
  campsite: { mode: 'dorian', melody: ['musicBox', 'feltPiano'], bed: 'strings', signature: [4, 3, 1], hymnChance: 0.25 },
  marsh_shrine: { mode: 'locrian', melody: ['harmonium', 'choirVoice'], bed: 'bowedMetal', signature: [1, 0, 4], hymnChance: 0.7 },
};

export function colourOf(siteKind: SiteKind | null): SiteColour {
  return siteKind === null ? WILDS : SITE_COLOURS[siteKind];
}
