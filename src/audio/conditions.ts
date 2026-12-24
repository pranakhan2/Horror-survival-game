/** What the audio needs to know about the player's situation, refreshed every frame by the game. */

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
}
