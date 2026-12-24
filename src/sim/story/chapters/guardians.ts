/** What waits at the end of each chapter, and comes only when the player is there to meet it. */
import { CHAPTER_TEXT, ChapterId } from '../../../content/text/chapterText';
import type { MonsterKind } from '../../../content/ids';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { spawnMonster } from '../../gameplay/monsters';
import type { QuestState } from '../../types';
import { flagFor, flagSet } from '../flags';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { isAtSite, randomTileAround } from '../places';
import { currentObjective, currentStepId, refreshQuest } from '../quests/engine';
import { showCard } from '../cards';
import { raiseTension } from '../tension';
import { GUARDIAN_DISTANCE, TENSION } from '../tuning';
import type { ChapterLayout } from './layout';
import { chapterSlots } from './steps';

/** Numbers on the middle difficulty. One of each kind always comes. */
const GUARDIANS: Record<ChapterId, readonly { kind: MonsterKind; count: number }[]> = {
  light: [{ kind: 'tide_horror', count: 1 }],
  chapel: [{ kind: 'gaunt_hound', count: 4 }],
  wreck: [{ kind: 'fogwalker', count: 5 }],
  marsh: [{ kind: 'mire_lurker', count: 3 }, { kind: 'whisperer', count: 1 }],
};

/** Brings out the guardian if the chapter has come to that point and the player is at the place. */
export function rouseGuardian(ctx: SimContext, layout: ChapterLayout, quest: QuestState): void {
  const awaited = flagFor.guardianAwaited(quest.id);
  if (!flagSet(ctx.state, awaited) || currentStepId(ctx, quest) !== 'guardian') return;
  const step = currentObjective(quest)!;
  if (ctx.state.combat || !isAtSite(ctx, step.targetId!)) return;
  let spawned = 0;
  for (const { kind, count } of GUARDIANS[layout.id]) {
    const wanted = Math.max(1, Math.round(count * difficultyOf(ctx.state).threatPressure));
    for (let i = 0; i < wanted; i++) {
      const tile = randomTileAround(ctx, ctx.rng, ctx.state.player.tile, GUARDIAN_DISTANCE);
      if (!tile) continue;
      spawnMonster(ctx, kind, tile, { mood: 'stalking', siteId: step.targetId! });
      spawned++;
    }
  }
  delete ctx.state.flags[awaited];
  if (spawned > 0) {
    step.count = spawned;
    const { guardian } = CHAPTER_TEXT[layout.id];
    const slots = chapterSlots(ctx, layout);
    raiseTension(ctx, TENSION.frighteningIncident);
    writeJournal(ctx, 'event', guardian.title, fill(guardian.text, slots));
    showCard(ctx, `guardian:${layout.id}`, guardian, slots);
  }
  refreshQuest(ctx, quest);
}
