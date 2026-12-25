/**
 * Gives optional sites a character of their own. To the rest of the game a schoolhouse is
 * a `cabin` and a cannery a `fishing_camp`; here each has its own name, ground, floor plan
 * and fittings, so that two sites of one kind need not feel alike.
 */
import type { SiteKind } from '../world/types';

export type SiteCharacter =
  | 'schoolhouse' | 'ice_house' | 'hermitage' | 'cannery' | 'boat_yard' | 'battery' | 'hunting_blind';

/** An optional site that may be drawn for an island. */
export interface SiteDraw {
  kind: SiteKind;
  character?: SiteCharacter;
}

/** Each entry appears at most once on an island. */
export const OPTIONAL_SITE_POOL: readonly SiteDraw[] = [
  { kind: 'farm' }, { kind: 'farm' }, { kind: 'farm' },
  { kind: 'cabin' }, { kind: 'cabin' }, { kind: 'cabin' },
  { kind: 'cabin', character: 'schoolhouse' }, { kind: 'cabin', character: 'ice_house' }, { kind: 'cabin', character: 'hermitage' },
  { kind: 'quarry' }, { kind: 'quarry', character: 'battery' },
  { kind: 'fishing_camp', character: 'cannery' }, { kind: 'fishing_camp', character: 'boat_yard' },
  { kind: 'campsite' }, { kind: 'campsite' }, { kind: 'campsite', character: 'hunting_blind' },
];

/** Names in the same register as names.ts; `family` is one of the island's old surnames. */
export function characterNames(character: SiteCharacter, family: string): string[] {
  switch (character) {
    case 'schoolhouse': return ['The District School', `${family} School`, 'The One-Room School'];
    case 'ice_house': return [`${family} Ice House`, 'The Ice Works', `${family}'s Ice House`];
    case 'hermitage': return ['The Hermit\'s Hut', `Old ${family}'s Hermitage`, `Deaf ${family}'s Hut`];
    case 'cannery': return [`${family} Packing Company`, 'The Sardine Cannery', `${family} & Sons Cannery`];
    case 'boat_yard': return [`${family} Boat Yard`, `${family}'s Slip`, 'The Old Boat Yard'];
    case 'battery': return [`Battery ${family}`, `Fort ${family}`, 'The Shore Battery'];
    case 'hunting_blind': return [`${family}'s Blind`, 'The Gunning Stand', `${family} Gunning Camp`];
  }
}
