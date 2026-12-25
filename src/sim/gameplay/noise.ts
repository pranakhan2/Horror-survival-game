/**
 * Sound carries in fog. Loud acts wake monsters and set them searching.
 */
import { GridPoint, distance } from '../../core/grid';
import { MONSTERS } from '../../content/monsters';
import type { SimContext } from '../context';
import { difficultyOf } from '../difficulty';
import { livingMonsters } from '../queries';
import { isDebugOptionOn } from './debugOptions';
import { isWaitingToBeFaced } from './monsterSenses';
import { isOpeningGrace, isSettlingIn } from './pacing';
import { NOISE_MEMORY_SECONDS, SETTLING_IN_AWARENESS } from './tuning';

/**
 * Everything awake enough to hear within about `radius` tiles starts towards the player, and
 * keeps looking for at least `memorySeconds`. Ambushers keep still.
 */
export function makeNoise(context: SimContext, source: GridPoint, radius: number, memorySeconds = NOISE_MEMORY_SECONDS): void {
  if (isOpeningGrace(context.state)) return; // heard, no doubt, but nothing comes
  if (isDebugOptionOn(context.state, 'unseen')) return;
  const settlingIn = isSettlingIn(context.state) ? SETTLING_IN_AWARENESS : 1;
  const hearingRange = radius * difficultyOf(context.state).monsterAwareness * settlingIn;
  for (const monster of livingMonsters(context.state)) {
    if (monster.isHallucination || MONSTERS[monster.kind].ambusher || isWaitingToBeFaced(monster)) continue;
    if (monster.mood === 'fleeing' || distance(monster.tile, source) > hearingRange) continue;
    monster.mood = 'stalking';
    monster.thinkTimer = Math.max(monster.thinkTimer, memorySeconds);
  }
}
