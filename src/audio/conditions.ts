/** What the audio needs to know about the player's situation, refreshed every frame by the game. */
import type { MonsterKind } from '../content/ids';
import type { SiteKind } from '../world/types';

export type TerrainUnderfoot = 'grass' | 'road' | 'wood' | 'sand' | 'marsh' | 'stone' | 'floor';

export interface AudioConditions {
  /** 0..24 */
  hourOfDay: number;
  /** 0 (gone) .. 1 (whole) */
  sanity: number;
  inCombat: boolean;
  indoors: boolean;
  /** 0 (well inland) .. 1 (at the water's edge) */
  nearSea: number;
  /** 0 (far off) .. 1 (among the standing stones) */
  nearRitualSite: number;
  moving: boolean;
  terrainUnderfoot: TerrainUnderfoot;
  /** A monster has noticed the player and is closing in, but the fight has not begun. */
  stalked: boolean;
  /** 0..1: how badly the fight is going. */
  combatIntensity: number;
  /** The most dangerous creature fighting or hunting the player. */
  threatKind: MonsterKind | null;
  /** The place the player is standing in, or null in the open country between places. */
  siteKind: SiteKind | null;
  /** Inside the family house, once it is the player's. */
  atHomeBase: boolean;
  /** Barred in somewhere. */
  inShelter: boolean;
  /** 0..1: how far the unease of the walk to the house has risen. */
  dread: number;
  /** The last stretch before the house, where nearly everything falls silent. */
  hushed: boolean;
}
