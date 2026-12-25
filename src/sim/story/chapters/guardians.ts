/**
 * What waits near the end of each chapter, and comes only when the player is there to meet it.
 * He is told what is there, and chooses: to fight, or one of the other ways past it.
 */
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { spawnMonster } from '../../gameplay/monsters';
import type { QuestState } from '../../types';
import { showCard } from '../cards';
import { IntentResult, OK, refuse } from '../effects';
import { FLAGS, flagFor, flagSet, flagText } from '../flags';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { FACING_FLAG } from '../pending';
import { isAtSite, randomTileAround } from '../places';
import { currentObjective, currentStepId, refreshQuest, setStepProgress } from '../quests/engine';
import { StoryChoice, answerChoices, giveAnswer } from '../scenes/choosing';
import { setMark } from '../scenes/marks';
import { raiseTension } from '../tension';
import { GUARDIAN_DISTANCE, TENSION } from '../tuning';
import { Ground, chapterLayouts } from './layout';
import { chapterQuest } from './progress';
import { chapterSlots, guardianSite } from './steps';
import { tellingOf } from './telling';

const FIGHT = 'fight';

/** Shows the guardian if the chapter has come to that point and the player is at the place. */
export function meetGuardian(ctx: SimContext, ground: Ground, quest: QuestState): void {
  // It is not to come out while the debug tools are holding back the card that says what it is.
  if (flagSet(ctx.state, FLAGS.cardsHeld)) return;
  const { guardian } = tellingOf(ctx, ground.id);
  if (!guardian || !flagSet(ctx.state, flagFor.guardianAwaited(quest.id)) || currentStepId(ctx, quest) !== 'guardian') return;
  if (ctx.state.combat || flagText(ctx.state, FACING_FLAG) === ground.id || !isAtSite(ctx, guardianSite(ground))) return;
  ctx.state.flags[FACING_FLAG] = ground.id;
  const slots = chapterSlots(ctx, ground);
  const seen = `guardianSeen:${ground.id}`;
  if (!flagSet(ctx.state, seen)) {
    ctx.state.flags[seen] = true;
    raiseTension(ctx, TENSION.frighteningIncident);
    writeJournal(ctx, 'event', fill(guardian.card.title, slots), fill(guardian.card.text, slots));
  }
  showCard(ctx, `guardian:${ground.id}`, guardian.card, slots);
}

/** The ground whose guardian stands before the player, while he stays to face it. */
function facedGround(ctx: SimContext): Ground | null {
  const id = flagText(ctx.state, FACING_FLAG);
  const ground = chapterLayouts(ctx.island).find((layout) => layout.id === id);
  if (!ground) return null;
  if (isAtSite(ctx, guardianSite(ground)) && currentStepId(ctx, chapterQuest(ctx, ground.id)!) === 'guardian') return ground;
  // He has walked away from it. It will be there when he comes back.
  delete ctx.state.flags[FACING_FLAG];
  return null;
}

export function guardianChoices(ctx: SimContext): StoryChoice[] {
  const ground = facedGround(ctx);
  if (!ground) return [];
  const { guardian } = tellingOf(ctx, ground.id);
  const prefix = `guardian:${ground.id}`;
  return [
    ...answerChoices(ctx, prefix, guardian!.answers, chapterSlots(ctx, ground)),
    { id: `${prefix}:${FIGHT}`, label: guardian!.fight.label, description: 'Starts a fight.' },
  ];
}

export function chooseAtGuardian(ctx: SimContext, choiceId: string): IntentResult {
  const ground = facedGround(ctx);
  const [kind, id, answerId] = choiceId.split(':');
  if (!ground || kind !== 'guardian' || id !== ground.id) return refuse('There is nothing like that to be done here.');
  const { guardian } = tellingOf(ctx, ground.id);
  const quest = chapterQuest(ctx, ground.id)!;
  const tell = (then: string): void => showCard(ctx, `guardian_answer:${ground.id}`, { title: guardian!.card.title, text: then }, chapterSlots(ctx, ground));
  if (answerId === FIGHT) {
    tell(guardian!.fight.then);
    standAside(ctx, quest);
    setMark(ctx, `fought:${ground.id}`);
    bringOutGuardian(ctx, ground, quest);
    return OK;
  }
  return giveAnswer(ctx, guardian!.answers, answerId ?? '', (then) => {
    tell(then);
    standAside(ctx, quest);
    setMark(ctx, `spared:${ground.id}`);
    setStepProgress(ctx, quest, 'guardian', currentObjective(quest)!.count);
  });
}

function standAside(ctx: SimContext, quest: QuestState): void {
  delete ctx.state.flags[FACING_FLAG];
  delete ctx.state.flags[flagFor.guardianAwaited(quest.id)];
}

/** Numbers are for the middle difficulty; one of each kind always comes. Something of which there is only the one is weaker instead of fewer. */
function bringOutGuardian(ctx: SimContext, ground: Ground, quest: QuestState): void {
  const siteId = guardianSite(ground);
  const { monsters } = tellingOf(ctx, ground.id).guardian!;
  const { threatPressure, singleGuardianHealth } = difficultyOf(ctx.state);
  let spawned = 0;
  for (const { kind, count } of monsters) {
    const isOneOfAKind = count === 1;
    const wanted = isOneOfAKind ? 1 : Math.max(1, Math.round(count * threatPressure));
    for (let i = 0; i < wanted; i++) {
      const tile = randomTileAround(ctx, ctx.rng, ctx.state.player.tile, GUARDIAN_DISTANCE);
      if (!tile) continue;
      const monster = spawnMonster(ctx, kind, tile, { mood: 'stalking', siteId });
      if (isOneOfAKind) monster.health = Math.round(monster.health * singleGuardianHealth);
      spawned++;
    }
  }
  if (spawned > 0) currentObjective(quest)!.count = spawned;
  refreshQuest(ctx, quest);
}

/** Whether something stands before the player and waits for his answer. */
export function isFacingGuardian(ctx: SimContext): boolean {
  return facedGround(ctx) !== null;
}
