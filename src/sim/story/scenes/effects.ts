/** Carries out what comes of a scene. */
import type { Answer, Effect } from '../../../content/story/sceneTypes';
import type { MonsterKind } from '../../../content/ids';
import { distance } from '../../../core/grid';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { spawnMonster } from '../../gameplay/monsters';
import type { SurvivorState } from '../../types';
import { changeHouseholdMorale, changeSanity, changeTrust, giveItems, killSurvivor, revealSite, takeFromPack } from '../effects';
import { writeJournal } from '../journal';
import { fill } from '../phrases';
import { randomTileAround } from '../places';
import { NOWHERE, joinHousehold, leaveHousehold } from '../survivors';
import { learnNext } from '../truth/evidence';
import { GUARDIAN_DISTANCE } from '../tuning';
import { allHold } from './conditions';
import { setMark, settleOutcome } from './marks';
import { isAbout, sceneSlots, targetOf } from './sceneSlots';

/** Answers that can be given now, and those that say what they lack. */
export function answersOnOffer(ctx: SimContext, answers: readonly Answer[]): Answer[] {
  return answers.filter((answer) => answer.lacking !== undefined || isOpen(ctx, answer));
}

export function isOpen(ctx: SimContext, answer: Answer): boolean {
  return allHold(ctx, answer.when);
}

/** Everything an answer brings about, in order. */
export function carryOut(ctx: SimContext, effects: readonly Effect[] | undefined, self?: SurvivorState): void {
  for (const effect of effects ?? []) carryOutOne(ctx, effect, self);
}

function carryOutOne(ctx: SimContext, effect: Effect, self?: SurvivorState): void {
  switch (effect.does) {
    case 'sanity': return changeSanity(ctx, effect.by);
    case 'morale': return changeHouseholdMorale(ctx, effect.by);
    case 'give': return giveItems(ctx, [{ item: effect.item, quantity: effect.count ?? 1 }]);
    case 'take':
      takeFromPack(ctx, [{ item: effect.item, quantity: effect.count ?? 1 }]);
      return;
    case 'mark': return setMark(ctx, effect.mark);
    case 'journal': {
      const slots = sceneSlots(ctx, self);
      writeJournal(ctx, 'event', fill(effect.title, slots), fill(effect.text, slots));
      return;
    }
    case 'learn': return learnNext(ctx, effect.topic);
    case 'attack': return bringOut(ctx, effect.monster, effect.count);
    // The clock is moved by hand, not by a rest: whatever falls due is dealt with at the next tick.
    case 'pass':
      ctx.state.clockMinutes += effect.minutes;
      return;
    case 'reveal': return revealNearest(ctx, effect.place);
    case 'outcome': return settleOutcome(ctx, effect.role, effect.ending);
    case 'trust': case 'die': case 'leave': case 'join': {
      const target = targetOf(ctx, effect.who, self);
      if (isAbout(target)) befall(ctx, effect, target);
    }
  }
}

function befall(ctx: SimContext, effect: Extract<Effect, { who: unknown }>, target: SurvivorState): void {
  switch (effect.does) {
    case 'trust': return changeTrust(target, effect.by);
    case 'die': return killSurvivor(ctx, target);
    case 'join': return joinHousehold(ctx, target);
    case 'leave':
      leaveHousehold(ctx, target, 'has gone, and will not be back');
      target.tile = { ...NOWHERE };
  }
}

/** Something comes out of the fog near the player; at least one, whatever the difficulty. */
export function bringOut(ctx: SimContext, monster: MonsterKind, count: number): void {
  const wanted = Math.max(1, Math.round(count * difficultyOf(ctx.state).threatPressure));
  for (let i = 0; i < wanted; i++) {
    const tile = randomTileAround(ctx, ctx.rng, ctx.state.player.tile, GUARDIAN_DISTANCE);
    if (tile) spawnMonster(ctx, monster, tile, { mood: 'stalking' });
  }
}

function revealNearest(ctx: SimContext, kind: Extract<Effect, { does: 'reveal' }>['place']): void {
  const { player, discoveredSites } = ctx.state;
  const [nearest] = ctx.island.sites.filter((site) => site.kind === kind && !discoveredSites.includes(site.id))
    .sort((a, b) => distance(a.centre, player.tile) - distance(b.centre, player.tile));
  if (nearest) revealSite(ctx, nearest.id);
}
