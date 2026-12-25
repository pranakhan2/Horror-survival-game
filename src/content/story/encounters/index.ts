/** The whole deck of one-off encounters. A game is dealt some of them; none is ever met twice. */
import type { Encounter } from '../sceneTypes';
import { HOUSEHOLD_ENCOUNTERS } from './household';
import { PLACE_ENCOUNTERS } from './places';
import { ROAD_ENCOUNTERS } from './road';

export const ENCOUNTERS: readonly Encounter[] = [...ROAD_ENCOUNTERS, ...PLACE_ENCOUNTERS, ...HOUSEHOLD_ENCOUNTERS];

export function encounterById(id: string): Encounter {
  const encounter = ENCOUNTERS.find((candidate) => candidate.id === id);
  if (!encounter) throw new Error(`No encounter called ${id}`);
  return encounter;
}
