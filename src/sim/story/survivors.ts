/**
 * The islanders: making them, meeting them, and what their coming, going and dying
 * means to everyone else.
 */
import type { GridPoint } from '../../core/grid';
import { distance } from '../../core/grid';
import { Rng } from '../../core/rng';
import type { ItemId } from '../../content/ids';
import type { SiteKind } from '../../world/types';
import { DEATH_NOTICE, RESIDENT_JOINS, SURVIVOR_MET } from '../../content/text/baseText';
import { ISLAND_SURNAMES, MENS_NAMES, ORDER_SURNAMES, WOMENS_NAMES } from '../../content/text/names';
import {
  CATASTROPHE_SENTENCES, KNEW_UNCLE_SENTENCES, OF_THE_BLOOD_SENTENCES, OPPOSED_TRAITS, ORIGINS, TRAITS, Trait,
} from '../../content/text/peopleText';
import type { SimContext } from '../context';
import { baseResidents, findSurvivor } from '../queries';
import type { SurvivorProfession, SurvivorState } from '../types';
import { changeHouseholdMorale } from './effects';
import { FLAGS, flagFor, flagNumber } from './flags';
import { writeJournal } from './journal';
import { fill, personSlots, siteName, worldSlots } from './phrases';
import { siteById } from './places';
import {
  ARMED_CHANCE, BEDS_WITHOUT_BUNKS, BEDS_WITH_BUNKS, EX_CULTIST_CHANCE, INITIAL_MORALE, INITIAL_TRUST,
  KNEW_UNCLE_CHANCE, MAX_SURVIVORS_ALIVE, MISSING_REVEAL_DISTANCE, MORALE, ORDER_SURNAME_CHANCE, SURVIVOR_MAX_HEALTH,
} from './tuning';

/** Trades likely to be found at each kind of place, first choice first. */
const PROFESSIONS_BY_SITE: Partial<Record<SiteKind, readonly SurvivorProfession[]>> = {
  village: ['shopkeeper', 'publican', 'doctor', 'teacher', 'constable', 'mechanic', 'priest'],
  church: ['priest', 'teacher'],
  cemetery: ['priest', 'drifter'],
  lighthouse: ['lighthouse_keeper'],
  farm: ['farmer', 'mechanic'],
  fishing_camp: ['fisher', 'mechanic'],
  ferry_dock: ['fisher', 'mechanic', 'constable'],
  shipwreck: ['fisher', 'drifter'],
  cabin: ['drifter', 'doctor', 'teacher', 'farmer'],
  campsite: ['drifter', 'teacher'],
  radio_tower: ['mechanic', 'constable'],
  quarry: ['mechanic', 'drifter'],
};
const ORDINARY_PROFESSIONS: readonly SurvivorProfession[] = [
  'fisher', 'doctor', 'mechanic', 'priest', 'farmer', 'shopkeeper', 'teacher', 'constable', 'publican', 'drifter',
];
const TRADE_WEAPONS: Partial<Record<SurvivorProfession, ItemId>> = {
  fisher: 'boat_hook', farmer: 'hatchet', mechanic: 'crowbar', constable: 'crowbar', lighthouse_keeper: 'fire_axe',
};
const SPARE_WEAPONS: readonly ItemId[] = ['kitchen_knife', 'hatchet', 'boat_hook', 'crowbar'];

/** New game: fills every survivor spawn with a person, one of whom sent the funeral notice. */
export function populateSurvivors(ctx: SimContext): void {
  const { island, state } = ctx;
  const rng = new Rng(`${island.seed}:survivors`);
  const exCultistIndex = rng.chance(EX_CULTIST_CHANCE) ? rng.int(0, Math.max(0, island.survivorSpawns.length - 1)) : -1;
  island.survivorSpawns.forEach((spawn, index) => {
    createSurvivor(ctx, rng, {
      tile: spawn.tile,
      siteId: spawn.siteId,
      profession: index === exCultistIndex ? 'ex_cultist' : undefined,
    });
  });
  if (state.survivors.length > 0) state.flags[FLAGS.noticeSender] = rng.pick(state.survivors).id;
}

/** Invents one islander and adds them to the game. */
export function createSurvivor(
  ctx: SimContext, rng: Rng,
  where: { tile: GridPoint; siteId: number; profession?: SurvivorProfession; surname?: string },
): SurvivorState {
  const { state } = ctx;
  const profession = where.profession ?? chooseProfession(ctx, rng, where.siteId);
  const isWomanSeed = rng.chance(0.5);
  const maxHealth = rng.int(SURVIVOR_MAX_HEALTH.min, SURVIVOR_MAX_HEALTH.max);
  const survivor: SurvivorState = {
    id: state.nextEntityId++,
    name: inventName(ctx, rng, isWomanSeed, profession, where.surname),
    profession,
    traits: chooseTraits(rng),
    backstory: '',
    // Even seeds are women; see `isWoman` in phrases.ts.
    appearanceSeed: rng.int(0, 499999) * 2 + (isWomanSeed ? 0 : 1),
    status: 'stranger',
    job: 'idle',
    health: maxHealth,
    maxHealth,
    trust: rng.int(INITIAL_TRUST.min, INITIAL_TRUST.max),
    morale: INITIAL_MORALE,
    weapon: TRADE_WEAPONS[profession] ?? (rng.chance(ARMED_CHANCE) ? rng.pick(SPARE_WEAPONS) : null),
    homeSiteId: where.siteId,
    toldTopics: [],
    tile: { ...where.tile },
    path: [],
    progress: 0,
    facing: rng.range(-Math.PI, Math.PI),
  };
  if (rng.chance(KNEW_UNCLE_CHANCE)) survivor.toldTopics.push(KNEW_UNCLE);
  survivor.backstory = composeBackstory(ctx, rng, survivor);
  state.survivors.push(survivor);
  return survivor;
}

/** Kept among a survivor's topics from the start: they were a friend of the uncle's. */
const KNEW_UNCLE = 'knew-uncle';
export function knewUncle(survivor: SurvivorState): boolean {
  return survivor.toldTopics.includes(KNEW_UNCLE);
}

/** Whether they carry one of the old Innsmouth names. */
export function isOfTheBlood(survivor: SurvivorState): boolean {
  return ORDER_SURNAMES.some((surname) => survivor.name.endsWith(` ${surname}`));
}

export function isNoticeSender(ctx: SimContext, survivor: SurvivorState): boolean {
  return flagNumber(ctx.state, FLAGS.noticeSender, -1) === survivor.id;
}

function chooseProfession(ctx: SimContext, rng: Rng, siteId: number): SurvivorProfession {
  const taken = new Set(ctx.state.survivors.map((s) => s.profession));
  const local = PROFESSIONS_BY_SITE[siteById(ctx, siteId).kind] ?? ORDINARY_PROFESSIONS;
  const free = local.filter((p) => !taken.has(p));
  if (free.length > 0) return free[0] !== undefined && rng.chance(0.6) ? free[0] : rng.pick(free);
  const anyFree = ORDINARY_PROFESSIONS.filter((p) => !taken.has(p));
  return rng.pick(anyFree.length > 0 ? anyFree : ORDINARY_PROFESSIONS);
}

function inventName(ctx: SimContext, rng: Rng, woman: boolean, profession: SurvivorProfession, surname?: string): string {
  const firstNames = woman ? WOMENS_NAMES : MENS_NAMES;
  const takenFirst = new Set(ctx.state.survivors.map((s) => s.name.split(' ')[0]));
  const takenLast = new Set(ctx.state.survivors.map((s) => s.name.split(' ')[1]));
  const freeFirst = firstNames.filter((name) => !takenFirst.has(name));
  const isOrderFamily = profession === 'ex_cultist' || (profession !== 'drifter' && rng.chance(ORDER_SURNAME_CHANCE));
  const surnames: readonly string[] = isOrderFamily ? ORDER_SURNAMES : ISLAND_SURNAMES;
  const freeLast = surnames.filter((name) => !takenLast.has(name));
  const first = rng.pick(freeFirst.length > 0 ? freeFirst : firstNames);
  return `${first} ${surname ?? rng.pick(freeLast.length > 0 ? freeLast : surnames)}`;
}

function chooseTraits(rng: Rng): Trait[] {
  const wanted = rng.chance(0.35) ? 3 : 2;
  const chosen: Trait[] = [];
  for (const trait of rng.shuffled(TRAITS)) {
    const clashes = OPPOSED_TRAITS.some(([a, b]) => (trait === a && chosen.includes(b)) || (trait === b && chosen.includes(a)));
    if (!clashes) chosen.push(trait);
    if (chosen.length === wanted) break;
  }
  return chosen;
}

/** Their trade and place, then what the night did to them, and a word on the family if there is one to be said. */
function composeBackstory(ctx: SimContext, rng: Rng, survivor: SurvivorState): string {
  const slots = { ...worldSlots(ctx), ...personSlots(survivor), site: siteName(siteById(ctx, survivor.homeSiteId)) };
  const taken = ctx.state.survivors.map((s) => s.backstory).join(' ');
  const unused = (lines: readonly string[]): string => {
    const finished = lines.map((line) => fill(line, slots));
    // Two people should not have had the same experience; compare the part that carries no name.
    const fresh = lines.map((line, i) => ({ text: finished[i]!, stem: longestPlainRun(line) })).filter(({ stem }) => !taken.includes(stem));
    return fresh.length > 0 ? rng.pick(fresh).text : rng.pick(finished);
  };
  const sentences = [
    unused(ORIGINS[survivor.profession]),
    unused(knewUncle(survivor) ? KNEW_UNCLE_SENTENCES : CATASTROPHE_SENTENCES),
  ];
  if (isOfTheBlood(survivor) && survivor.profession !== 'ex_cultist') sentences.push(unused(OF_THE_BLOOD_SENTENCES));
  return sentences.join(' ');
}

/** The longest stretch of a line with no slots in it, used to recognise a line already told. */
function longestPlainRun(line: string): string {
  return line.split(/\{\w+\}/).reduce((longest, part) => (part.length > longest.length ? part : longest), '');
}

// ---------------------------------------------------------------------------
// Meeting, joining, leaving, dying
// ---------------------------------------------------------------------------

/** First words exchanged: a stranger becomes someone in the journal. */
export function meetSurvivor(ctx: SimContext, survivor: SurvivorState): void {
  if (survivor.status !== 'stranger') return;
  survivor.status = 'met';
  const slots = { ...worldSlots(ctx), ...personSlots(survivor), site: siteName(siteById(ctx, survivor.homeSiteId)) };
  writeJournal(ctx, 'person', survivor.name, fill(SURVIVOR_MET, slots));
  ctx.events.emit('survivorMet', { survivorId: survivor.id });
}

export function bedCapacity(ctx: SimContext): number {
  return ctx.state.base.structures.some((s) => s.kind === 'bunks') ? BEDS_WITH_BUNKS : BEDS_WITHOUT_BUNKS;
}

/** People with a bed at the house: residents, and residents out walking with the player. */
export function household(ctx: SimContext): SurvivorState[] {
  return baseResidents(ctx.state).filter((s) => s.status === 'resident' || s.toldTopics.includes(LIVES_AT_HOUSE));
}

/** Kept among topics so that a resident who goes out as a follower still has a bed. */
const LIVES_AT_HOUSE = 'lives-at-house';
export function livesAtHouse(survivor: SurvivorState): boolean {
  return survivor.toldTopics.includes(LIVES_AT_HOUSE);
}

/** Gives someone a bed at the family home. They make their own way there. */
export function joinHousehold(ctx: SimContext, survivor: SurvivorState): void {
  if (ctx.state.player.followerId === survivor.id) ctx.state.player.followerId = null;
  survivor.status = 'resident';
  survivor.path = [];
  survivor.progress = 0;
  if (livesAtHouse(survivor)) return;
  survivor.toldTopics.push(LIVES_AT_HOUSE);
  const slots = { ...worldSlots(ctx), ...personSlots(survivor) };
  writeJournal(ctx, 'person', fill(RESIDENT_JOINS.title, slots), fill(RESIDENT_JOINS.text, slots));
  ctx.events.emit('survivorJoined', { survivorId: survivor.id });
}

/** Someone gives up their bed: gone for good (`missing` with nowhere to be found) or simply out of the household. */
export function leaveHousehold(ctx: SimContext, survivor: SurvivorState, reason: string): void {
  survivor.status = 'missing';
  survivor.job = 'idle';
  survivor.path = [];
  survivor.toldTopics = survivor.toldTopics.filter((topic) => topic !== LIVES_AT_HOUSE);
  if (ctx.state.player.followerId === survivor.id) ctx.state.player.followerId = null;
  ctx.events.emit('survivorLeft', { survivorId: survivor.id, reason });
}

/** Someone who walks out for good is put beyond finding. */
export const NOWHERE: GridPoint = { x: -1, y: -1 };

/** Missing people appear out of the fog when the player comes near where they are. */
export function revealMissingNearPlayer(ctx: SimContext): void {
  for (const survivor of ctx.state.survivors) {
    if (survivor.status !== 'missing' || survivor.tile.x < 0) continue;
    if (distance(survivor.tile, ctx.state.player.tile) > MISSING_REVEAL_DISTANCE) continue;
    const alreadyKnown = survivor.toldTopics.some((topic) => topic === 'greeted');
    survivor.status = alreadyKnown ? 'met' : 'stranger';
  }
}

/** The household and the journal take in a death, whatever caused it. */
export function onSurvivorDied(ctx: SimContext, survivorId: number): void {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor) return;
  delete ctx.state.flags[flagFor.ill(survivorId)];
  delete ctx.state.flags[flagFor.offer(survivorId)];
  if (ctx.state.player.followerId === survivorId) ctx.state.player.followerId = null;
  if (!survivor.toldTopics.includes('greeted') && !livesAtHouse(survivor)) return;
  const slots = personSlots(survivor);
  writeJournal(ctx, 'person', fill(DEATH_NOTICE.title, slots), fill(DEATH_NOTICE.text, slots));
  if (livesAtHouse(survivor)) changeHouseholdMorale(ctx, MORALE.death);
}

export function isIll(ctx: SimContext, survivor: SurvivorState): boolean {
  return ctx.state.flags[flagFor.ill(survivor.id)] === true;
}

/** Whether the island can stand one more living soul in the story. */
export function hasRoomForAnother(ctx: SimContext): boolean {
  return ctx.state.survivors.filter((s) => s.status !== 'dead' && s.tile.x >= 0).length < MAX_SURVIVORS_ALIVE;
}
