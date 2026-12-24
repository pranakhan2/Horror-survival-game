/**
 * Bringing monsters into the world and taking them out of it.
 * The story system imports `spawnMonster` from here for its incidents.
 */
import type { GridPoint } from '../../core/grid';
import type { MonsterKind } from '../../content/ids';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { isWalkable, nearestFreeTile } from '../queries';
import type { MonsterMood, MonsterState } from '../types';
import { DISPEL_LINES } from './narration';
import { setRecoiling } from './scratchState';
import { HALLUCINATION_LIFETIME_SECONDS, NOISE_MEMORY_SECONDS, STARTING_MOOD } from './tuning';

export interface SpawnOptions {
  /** A figment: looks real, harms only sanity, vanishes when touched. */
  hallucination?: boolean;
  /** Defaults to how its kind usually waits; `stalking` sends it straight after the player. */
  mood?: MonsterMood;
  siteId?: number | null;
}

/** Creates a monster at a tile (or the nearest standable one) and announces it. */
export function spawnMonster(
  context: SimContext, kind: MonsterKind, tile: GridPoint, options: SpawnOptions = {},
): MonsterState {
  const { state } = context;
  const isHallucination = options.hallucination ?? false;
  const mood = options.mood ?? (isHallucination ? 'stalking' : STARTING_MOOD[kind]);
  const standingTile = isWalkable(context, tile.x, tile.y) ? tile : nearestFreeTile(context, tile) ?? tile;
  const monster: MonsterState = {
    id: state.nextEntityId++,
    kind,
    health: MONSTERS[kind].maxHealth,
    mood,
    tile: { ...standingTile },
    path: [],
    progress: 0,
    facing: context.rng.range(-Math.PI, Math.PI),
    home: { ...standingTile },
    siteId: options.siteId ?? null,
    isHallucination,
    thinkTimer: startingTimer(isHallucination, mood),
  };
  state.monsters.push(monster);
  context.events.emit('monsterSpawned', { monsterId: monster.id });
  return monster;
}

/**
 * The think timer means different things by mood: time until the next wander when
 * roaming, memory of the player when stalking, remaining lifetime for a figment.
 */
function startingTimer(isHallucination: boolean, mood: MonsterMood): number {
  if (isHallucination) return HALLUCINATION_LIFETIME_SECONDS;
  return mood === 'stalking' ? NOISE_MEMORY_SECONDS : 0;
}

/** Removes a hallucination, with a line about what was really there. */
export function dispelHallucination(context: SimContext, monster: MonsterState): void {
  context.events.emit('log', { text: context.rng.pick(DISPEL_LINES), tone: 'eerie' });
  vanishQuietly(context, monster);
}

/** Removes a hallucination that nobody was looking at any more. */
export function vanishQuietly(context: SimContext, monster: MonsterState): void {
  context.events.emit('hallucinationDispelled', { monsterId: monster.id });
  setRecoiling(context.state, monster.id, false);
  context.state.monsters = context.state.monsters.filter((other) => other !== monster);
}
