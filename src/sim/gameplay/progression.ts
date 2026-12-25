/**
 * Light role-playing: experience, mostly for finding things out, and a perk to
 * choose at each level. Nothing teaches the same lesson twice.
 */
import { distance } from '../../core/grid';
import type { PerkDef } from '../../content/defs';
import { PERK_IDS, PerkId } from '../../content/ids';
import { PERKS } from '../../content/perks';
import type { SimContext } from '../context';
import { findMonster } from '../queries';
import type { GameState } from '../types';
import { ActionResult, SUCCESS, refuse } from './actionResult';
import { LEVEL_LINES, LOW_SANITY_LEVEL_LINES } from './narration';
import { changeSanity } from './playerCondition';
import { learnOnce } from './scratchState';
import { hasPerk, readingMultiplier } from './talents';
import {
  EXPERIENCE, HARDY_EXTRA_HEALTH, LEVEL_EXPERIENCE, LEVEL_SANITY, LOW_SANITY_THRESHOLD, MAX_LEVEL,
} from './tuning';

/** Progress through the current level, ready for a bar. */
export interface ExperienceProgress {
  level: number;
  /** Earned since reaching this level. */
  experience: number;
  /** What this level asks in all, or null at the highest level. */
  neededForNextLevel: number | null;
}

export interface PerkOption {
  perk: PerkDef;
  owned: boolean;
  /** True when there is a point to spend and the perk is not already owned. */
  canChoose: boolean;
}

/** Listens for everything worth learning from. Subscribe once per game, new or loaded. */
export function attachProgression(context: SimContext): void {
  const { events } = context;
  events.on('siteDiscovered', () => learnFromPlaces(context));
  events.on('playerArrived', () => learnFromPlaces(context));
  events.on('noteRead', ({ interactableId }) =>
    learn(context, `note:${interactableId}`, EXPERIENCE.noteRead * readingMultiplier(context.state), 'Something read'));
  events.on('containerOpened', ({ interactableId }) =>
    learn(context, `container:${interactableId}`, EXPERIENCE.containerOpened, 'Somewhere searched'));
  events.on('monsterNoticedPlayer', ({ monsterId }) => {
    const monster = findMonster(context.state, monsterId);
    if (monster && !monster.isHallucination) learn(context, `kind:${monster.kind}`, EXPERIENCE.monsterSeen, 'Something seen');
  });
  events.on('questCompleted', ({ questId }) => learn(context, `quest:${questId}`, EXPERIENCE.questCompleted, 'A promise kept'));
  events.on('survivorJoined', ({ survivorId }) => learn(context, `survivor:${survivorId}`, EXPERIENCE.survivorJoined, 'Someone brought home'));
  events.on('deviceActivated', ({ interactableId }) => {
    // Curios are many and small; a generator started or a lamp lit is an achievement.
    const isCurio = context.island.interactables.some((spot) => spot.id === interactableId && spot.type === 'device' && spot.kind === 'curio');
    if (isCurio) learn(context, `device:${interactableId}`, EXPERIENCE.curioExamined, 'Something looked into');
    else learn(context, `device:${interactableId}`, EXPERIENCE.deviceActivated, 'Something set working');
  });
  events.on('structureBuilt', ({ kind }) => learn(context, `structure:${kind}`, EXPERIENCE.structureBuilt, 'Something built'));
  events.on('monsterKilled', ({ monsterId }) => learn(context, `kill:${monsterId}`, EXPERIENCE.monsterKilled, 'Something survived'));
}

/** Progress towards the next level. */
export function experienceProgress(state: GameState): ExperienceProgress {
  const { level, experience } = state.player;
  return {
    level,
    experience: experience - experienceToReach(level),
    neededForNextLevel: level >= MAX_LEVEL ? null : experienceToReach(level + 1) - experienceToReach(level),
  };
}

/** Every perk, for the level-up panel. */
export function availablePerks(context: SimContext): PerkOption[] {
  return PERK_IDS.map((id) => {
    const owned = hasPerk(context.state, id);
    return { perk: PERKS[id], owned, canChoose: !owned && context.state.player.unspentPerkPoints > 0 };
  });
}

/** Spends a perk point. The choice is permanent. */
export function choosePerk(context: SimContext, perkId: PerkId): ActionResult {
  const { player } = context.state;
  if (hasPerk(context.state, perkId)) return refuse('You already have that.');
  if (player.unspentPerkPoints <= 0) return refuse('You have nothing new to make of yourself yet.');
  player.unspentPerkPoints -= 1;
  player.perks.push(perkId);
  if (perkId === 'hardy') {
    player.maxHealth += HARDY_EXTRA_HEALTH;
    player.health += HARDY_EXTRA_HEALTH;
  }
  context.events.emit('log', { text: `${PERKS[perkId].name}. ${PERKS[perkId].description}`, tone: 'good' });
  context.events.emit('perkChosen', { perk: perkId });
  return SUCCESS;
}

/** Total experience at which a level begins. */
export function experienceToReach(level: number): number {
  return LEVEL_EXPERIENCE[level - 1]!;
}

/** Hearing of a place is not finding it: a site teaches only once the player stands there. */
function learnFromPlaces(context: SimContext): void {
  for (const site of context.island.sites) {
    if (!context.state.discoveredSites.includes(site.id)) continue;
    if (distance(context.state.player.tile, site.centre) > site.radius) continue;
    learn(context, `site:${site.id}`, EXPERIENCE.siteDiscovered, `Found ${site.name}`);
  }
}

function learn(context: SimContext, lesson: string, amount: number, reason: string): void {
  if (context.state.ending || !learnOnce(context.state, lesson)) return;
  gainExperience(context, Math.round(amount), reason);
}

/** Adds experience, with any levels it brings. */
export function gainExperience(context: SimContext, amount: number, reason: string): void {
  const { player } = context.state;
  if (player.level >= MAX_LEVEL) return;
  player.experience += amount;
  context.events.emit('experienceGained', { amount, reason });
  while (player.level < MAX_LEVEL && player.experience >= experienceToReach(player.level + 1)) gainLevel(context);
}

/** A level brings a perk point and a little calm, which is not wholly a comfort. */
function gainLevel(context: SimContext): void {
  const { player } = context.state;
  player.level += 1;
  player.unspentPerkPoints += 1;
  const lines = player.sanity < LOW_SANITY_THRESHOLD ? LOW_SANITY_LEVEL_LINES : LEVEL_LINES;
  changeSanity(context, LEVEL_SANITY);
  context.events.emit('log', { text: context.rng.pick(lines), tone: 'story' });
  context.events.emit('levelGained', { level: player.level });
}
