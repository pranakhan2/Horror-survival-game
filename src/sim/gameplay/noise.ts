/**
 * Sound carries in fog. Loud acts wake monsters and set them searching.
 */
import { GridPoint, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { livingMonsters } from '../queries';
import { NOISE_MEMORY_SECONDS } from './tuning';

/** Everything awake enough to hear within about `radius` tiles starts towards the player. Ambushers keep still. */
export function makeNoise(context: SimContext, source: GridPoint, radius: number): void {
  const hearingRange = radius * difficultyOf(context.state).monsterAwareness;
  for (const monster of livingMonsters(context.state)) {
    if (monster.isHallucination || MONSTERS[monster.kind].ambusher) continue;
    if (monster.mood === 'fleeing' || distance(monster.tile, source) > hearingRange) continue;
    monster.mood = 'stalking';
    monster.thinkTimer = Math.max(monster.thinkTimer, NOISE_MEMORY_SECONDS);
  }
}
