/** Lists of the game's kinds for the audition page's pickers. */
import { MONSTER_KINDS } from '../../content/ids';
import type { SiteKind } from '../../world/types';
import { SITE_COLOURS } from '../music/siteColours';

export const THREAT_KINDS = MONSTER_KINDS;
export const SITE_KINDS = Object.keys(SITE_COLOURS) as SiteKind[];
