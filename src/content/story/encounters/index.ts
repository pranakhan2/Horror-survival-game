/** The whole deck of one-off encounters. A game is dealt some of them; none is ever met twice. */
import { Encounter, ROLE_IDS, RoleId } from '../sceneTypes';
import { HOUSEHOLD_ENCOUNTERS } from './household';
import { LATER_ENCOUNTERS } from './later';
import { PLACE_ENCOUNTERS } from './places';
import { ROAD_ENCOUNTERS } from './road';

export const ENCOUNTERS: readonly Encounter[] = [...ROAD_ENCOUNTERS, ...PLACE_ENCOUNTERS, ...HOUSEHOLD_ENCOUNTERS, ...LATER_ENCOUNTERS];

export function encounterById(id: string): Encounter {
  const encounter = ENCOUNTERS.find((candidate) => candidate.id === id);
  if (!encounter) throw new Error(`No encounter called ${id}`);
  return encounter;
}

/** The parts whose holders an encounter speaks of; it makes no sense where one of them was never cast. */
export function partsNamedIn(encounter: Encounter): RoleId[] {
  const words = JSON.stringify(encounter);
  return ROLE_IDS.filter((role) => words.includes(`{${role}}`));
}

export function namesTheSuspect(encounter: Encounter): boolean {
  return JSON.stringify(encounter).includes('{suspect}');
}
