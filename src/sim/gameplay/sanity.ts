/**
 * The second health bar. Darkness, dread and the ritual site wear sanity down;
 * daylight and home restore it. When it runs low the island starts to talk.
 */
import { GridPoint, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { buildingAtTile, isNight, isWalkable, livingMonsters, occupantOf } from '../queries';
import { isFullyFortified } from './fortifications';
import { isPlayerHome } from './homeBase';
import { playerLightRadius } from './light';
import { spawnMonster } from './monsters';
import { HALLUCINATION_LINES, WHISPERS } from './narration';
import { isOpeningGrace } from './pacing';
import { adjustSanity, scaledSanityChange } from './playerCondition';
import {
  DARKNESS_DRAIN, DAYLIGHT_REGAIN, DREAD_RANGE_TILES, GRACE_STRAIN_MULTIPLIER, HALLUCINATION_CHANCE_PER_MINUTE, HALLUCINATION_MAX_DISTANCE,
  HALLUCINATION_MIN_DISTANCE, HOME_REGAIN, LOW_SANITY_THRESHOLD, MAX_DREAD, MAX_HALLUCINATIONS, RITUAL_SITE_DRAIN,
  SHELTER_REGAIN, WHISPER_CHANCE_PER_MINUTE,
} from './tuning';

/** Shapes a figment may borrow. The large ones would give the game away. */
const HALLUCINATION_KINDS = ['fogwalker', 'thrall', 'gaunt_hound', 'whisperer'] as const;
const HALLUCINATION_PLACEMENT_ATTEMPTS = 12;

/** Applies the passing minutes to the player's mind, and lets a troubled one see and hear things. */
export function updateSanity(context: SimContext, minutes: number): void {
  adjustSanity(context, sanityChangePerMinute(context) * minutes); // the rate is already scaled
  if (context.state.player.sanity < LOW_SANITY_THRESHOLD && !isPlayerHome(context)) haveVisions(context, minutes);
}

/** Sanity gained (positive) or lost (negative) per game minute where the player stands. Useful for a HUD arrow. */
export function sanityChangePerMinute(context: SimContext): number {
  const { state } = context;
  return scaledSanityChange(state, comfortPerMinute(context)) + scaledSanityChange(state, -strainPerMinute(context));
}

function comfortPerMinute(context: SimContext): number {
  const shelter = isFullyFortified(context) ? SHELTER_REGAIN : 0;
  if (isPlayerHome(context)) return HOME_REGAIN + shelter;
  return (isNight(context.state) ? 0 : DAYLIGHT_REGAIN) + shelter;
}

function strainPerMinute(context: SimContext): number {
  return strainOfPlace(context) * (isOpeningGrace(context.state) ? GRACE_STRAIN_MULTIPLIER : 1);
}

function strainOfPlace(context: SimContext): number {
  if (isPlayerHome(context)) return dreadNearby(context);
  return dreadNearby(context)
    + (isInOutdoorDarkness(context) ? DARKNESS_DRAIN : 0)
    + (isAtRitualSite(context) ? RITUAL_SITE_DRAIN : 0);
}

function isInOutdoorDarkness(context: SimContext): boolean {
  const { state, island } = context;
  return isNight(state) && playerLightRadius(state) === 0 && buildingAtTile(island, state.player.tile) < 0;
}

function isAtRitualSite(context: SimContext): boolean {
  const site = context.island.sites[context.island.landmarks.ritualSite];
  return site !== undefined && distance(context.state.player.tile, site.centre) <= site.radius;
}

function dreadNearby(context: SimContext): number {
  let dread = 0;
  for (const monster of livingMonsters(context.state)) {
    if (monster.mood !== 'stalking' || distance(monster.tile, context.state.player.tile) > DREAD_RANGE_TILES) continue;
    dread += MONSTERS[monster.kind].dreadPerMinute;
  }
  return Math.min(dread, MAX_DREAD);
}

function haveVisions(context: SimContext, minutes: number): void {
  const { rng, events } = context;
  if (rng.chance(WHISPER_CHANCE_PER_MINUTE * minutes)) events.emit('log', { text: rng.pick(WHISPERS), tone: 'eerie' });
  if (!isOpeningGrace(context.state) && rng.chance(HALLUCINATION_CHANCE_PER_MINUTE * minutes)) imagineMonster(context);
}

function imagineMonster(context: SimContext): void {
  const { state, rng, events } = context;
  if (state.monsters.filter((monster) => monster.isHallucination).length >= MAX_HALLUCINATIONS) return;
  const tile = tileAtEdgeOfSight(context);
  if (!tile) return;
  spawnMonster(context, rng.pick(HALLUCINATION_KINDS), tile, { hallucination: true });
  events.emit('log', { text: rng.pick(HALLUCINATION_LINES), tone: 'eerie' });
}

function tileAtEdgeOfSight(context: SimContext): GridPoint | null {
  const { rng, state } = context;
  for (let attempt = 0; attempt < HALLUCINATION_PLACEMENT_ATTEMPTS; attempt++) {
    const angle = rng.range(0, Math.PI * 2);
    const range = rng.range(HALLUCINATION_MIN_DISTANCE, HALLUCINATION_MAX_DISTANCE);
    const tile = {
      x: Math.round(state.player.tile.x + Math.cos(angle) * range),
      y: Math.round(state.player.tile.y + Math.sin(angle) * range),
    };
    if (isWalkable(context, tile.x, tile.y) && !occupantOf(state, tile)) return tile;
  }
  return null;
}
