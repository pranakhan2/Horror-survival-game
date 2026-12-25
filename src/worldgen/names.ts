/**
 * Names the island and its places in a coastal New England register: family surnames,
 * plain descriptions of the land, and the Order's own words for what it built.
 * Agrees with docs/LORE.md.
 */
import type { Rng } from '../core/rng';
import type { SiteKind } from '../world/types';
import { SiteCharacter, characterNames } from './siteCharacters';

const OLD_FAMILIES = [
  'Gilman', 'Waite', 'Eliot', 'Orne', 'Babson', 'Pierce', 'Sargent', 'Tilton', 'Hoag', 'Peaslee', 'Marsh',
  'Allerton', 'Pickering', 'Thorndike', 'Coffin', 'Haskell', 'Lufkin', 'Tarr', 'Wingate', 'Phillips', 'Upton',
];
/** Name with a reputation; it should turn up on few islands. */
const RARE_FAMILY = 'Whateley';
const RARE_FAMILY_CHANCE = 0.12;

const ISLAND_WORDS = [
  'Marrow', 'Sorrow', 'Gannet', 'Slate', 'Hallow', 'Widow', 'Cormorant', 'Lantern', 'Vesper', 'Bitter',
  'Harrow', 'Pilgrim', 'Tolling', 'Penance', 'Fathom', 'Ashen', 'Mercy',
];

const SHIPS = [
  'Hetty', 'Sumatra Queen', 'Columbia', 'Mary Alden', 'Patience Orne', 'Prudence', 'Northern Star',
  'Abigail Tarr', 'Good Intent', 'Constance',
];

/** Hands out names for one island without repeating a family more than it must. */
export class PlaceNamer {
  private families: string[] = [];
  private readonly usedNames = new Set<string>();

  constructor(private readonly rng: Rng) {}

  /** Names the island itself, e.g. "Marrow Island" or "Eliot's Rest". */
  nameIsland(): string {
    const word = this.rng.pick(ISLAND_WORDS);
    const family = this.rng.pick(OLD_FAMILIES);
    return this.rng.pick([
      `${word} Island`, `${word} Island`, `${word} Rock`, `${family} Island`, `${family}'s Island`, `${family}'s Rest`,
      `Great ${word} Island`, `Outer ${word}`,
    ]);
  }

  /** Names one site to suit its kind, never repeating a name on the same island. */
  nameSite(kind: SiteKind, character?: SiteCharacter): string {
    for (;;) {
      const family = this.nextFamily();
      const name = this.rng.pick(character ? characterNames(character, family) : nameChoices(kind, family, this.rng));
      if (this.usedNames.has(name)) continue;
      this.usedNames.add(name);
      return name;
    }
  }

  private nextFamily(): string {
    if (this.families.length === 0) {
      const withRarity = this.rng.chance(RARE_FAMILY_CHANCE) ? [...OLD_FAMILIES, RARE_FAMILY] : OLD_FAMILIES;
      this.families = this.rng.shuffled(withRarity);
    }
    return this.families.pop()!;
  }
}

function nameChoices(kind: SiteKind, family: string, rng: Rng): string[] {
  switch (kind) {
    case 'ferry_dock': return [`${family}'s Landing`, `${family} Wharf`, 'Kingsport Landing', 'The Steamer Landing'];
    case 'village': return [`${family}port`, `${family}'s Harbor`, `${family} Village`, 'Fallow Harbor', 'Old Harbor'];
    case 'family_home': return ['The Homestead', 'The House on the Rise', 'The Old Family House', 'Widow\'s Walk House'];
    case 'church': return ['The Third Oath Chapel', 'Chapel of the Third Oath', 'The Oath Meetinghouse'];
    case 'cemetery': return ['Founders\' Burying Ground', 'The Old Burying Ground', `${family} Hill Burying Ground`, 'Chapel Yard'];
    case 'lighthouse': return [`${family}'s Light`, `${family} Point Light`, 'Devil Reef Light', `${family}'s Head Light`];
    case 'ritual_site': return ['The Gate', 'The Open Ring', 'The Hierophant\'s Circle', 'The Threshold'];
    case 'farm': return [`${family} Farm`, `The ${family} Place`, `${family} Homestead`];
    case 'cabin': return [`${family}'s Camp`, `${family} Woodlot`, `The ${family} Cabin`, `${family}'s Hollow`, `${family} Hollow Camp`];
    case 'radio_tower': return [`${family} Hill Relay`, 'Coast Guard Relay Station', 'The Signal Station'];
    case 'shipwreck': return [`Wreck of the ${rng.pick(SHIPS)}`];
    case 'quarry': return [`${family} Granite Works`, `${family}'s Quarry`, 'The Greenstone Pit'];
    case 'fishing_camp': return [`${family}'s Fish Houses`, `${family} Cove`, 'The Weir Shacks', 'Dory Cove'];
    case 'standing_stones': return ['Sentinel Ring', 'The First Ring', 'The Untouched Stones', 'The Settlers\' Ring'];
    case 'campsite': return ['The Surveyors\' Camp', 'Miskatonic Field Camp', 'The Birders\' Camp', `Camp at ${family}'s Lot`];
    case 'marsh_shrine': return ['The Tidewater Altar', 'Hydra\'s Bower', 'The Low Shrine', `The Shrine in ${family}'s Marsh`];
  }
}
