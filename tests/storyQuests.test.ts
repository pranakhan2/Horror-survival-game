/** The generated quests: each can be drafted, carried through by ordinary play, and failed. */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { QUEST_TEMPLATE_IDS, QuestTemplateId } from '../src/content/text/questText';
import { chooseDialogueOption, getDialogue } from '../src/sim/story/index';
import { currentObjective, startQuest } from '../src/sim/story/quests/engine';
import { draftQuest } from '../src/sim/story/quests/templates';
import { fallIll } from '../src/sim/story/illness';
import { killSurvivor } from '../src/sim/story/effects';
import { findSurvivor } from '../src/sim/queries';
import type { QuestState, SurvivorState } from '../src/sim/types';
import {
  allWriting, brokenLines, enterHome, give, goToSite, lootContainer, passTime, settleIn, settleResident, startStoryGame, StoryGame, walkTo,
} from './helpers/storyIsland';

/** Arranges the circumstances a template needs, and returns someone who could ask. */
function giverFor(game: StoryGame, templateId: QuestTemplateId): SurvivorState {
  const [giver, patient] = game.state.survivors as [SurvivorState, SurvivorState];
  giver.status = 'met';
  settleIn(game);
  if (templateId === 'raise_structure') settleResident(game, giver);
  if (templateId === 'fetch_medicine') game.state.flags[`ill:${patient.id}`] = true;
  return giver;
}

/** Does whatever the quest's current step asks, by the events ordinary play would produce. */
function takeNextStep(game: StoryGame, quest: QuestState): void {
  const { ctx, state } = game;
  const step = currentObjective(quest)!;
  const target = step.targetId ?? -1;
  switch (step.kind) {
    case 'reach_site': return goToSite(game, target);
    case 'acquire_item': return give(game, { item: step.item!, quantity: step.count });
    case 'deliver_item': {
      const held = state.player.inventory.find((stack) => stack.item === step.item)?.quantity ?? 0;
      if (held < step.count) give(game, { item: step.item!, quantity: step.count - held });
      expect(getDialogue(ctx, target).options.some((o) => o.id === `deliver:${quest.id}` && !o.disabledReason)).toBe(true);
      chooseDialogueOption(ctx, target, `deliver:${quest.id}`);
      return;
    }
    case 'kill_monsters': {
      const victim = state.monsters.find((m) => m.mood !== 'dead' && m.kind === step.monsterKind && (step.targetId === undefined || m.siteId === target))!;
      victim.mood = 'dead';
      ctx.events.emit('monsterKilled', { monsterId: victim.id, kind: victim.kind, tile: victim.tile, siteId: victim.siteId });
      return;
    }
    case 'talk_to': {
      walkTo(game, findSurvivor(state, target)!.tile);
      getDialogue(ctx, target);
      return;
    }
    case 'use_device':
      state.interactables[target] = { activated: true };
      ctx.events.emit('deviceActivated', { interactableId: target });
      return;
    case 'search_container': return lootContainer(game, target);
    case 'build_structure':
      state.base.structures.push({ kind: step.structure!, plotId: 0, condition: 100 });
      ctx.events.emit('structureBuilt', { kind: step.structure!, plotId: 0 });
      return;
    case 'survive_until': return passTime(game, target - state.clockMinutes + 5);
    case 'recruit': throw new Error('No generated quest recruits');
  }
}

describe('quest templates', () => {
  it.each(QUEST_TEMPLATE_IDS)('%s can be drafted, begun and completed', (templateId) => {
    for (const seed of ['one', 'two', 'three']) {
      const game = startStoryGame(`${templateId}-${seed}`);
      const giver = giverFor(game, templateId);
      const before = JSON.stringify([game.state.survivors, game.state.quests, game.state.flags, game.state.nextEntityId]);
      const drafted = draftQuest(game.ctx, templateId, giver, new Rng(seed));
      expect(drafted, 'the fixture island supports every template').not.toBeNull();
      expect(JSON.stringify([game.state.survivors, game.state.quests, game.state.flags, game.state.nextEntityId]), 'drafting changes nothing').toBe(before);
      expect(brokenLines(Object.values(drafted!.spoken))).toEqual([]);
      const seen: string[] = [];
      game.ctx.events.on('questStarted', () => seen.push('started'));
      game.ctx.events.on('questCompleted', () => seen.push('completed'));
      const trust = giver.trust;
      const quest = startQuest(game.ctx, drafted!.draft);
      for (let turn = 0; turn < 8 && quest.status === 'active'; turn++) takeNextStep(game, quest);
      expect(quest.status).toBe('completed');
      expect(seen).toContain('started');
      expect(seen).toContain('completed');
      expect(giver.trust).toBeGreaterThan(trust);
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it.each(QUEST_TEMPLATE_IDS)('%s fails when the giver is lost', (templateId) => {
    const game = startStoryGame(`${templateId}-fail`);
    const giver = giverFor(game, templateId);
    const quest = startQuest(game.ctx, draftQuest(game.ctx, templateId, giver, new Rng(5))!.draft);
    getDialogue(game.ctx, giver.id);
    killSurvivor(game.ctx, giver);
    expect(quest.status).toBe('failed');
    expect(brokenLines(allWriting(game))).toEqual([]);
  });
});

describe('asking and being asked', () => {
  it('offers, accepts, reminds and thanks in conversation', () => {
    for (let i = 0; i < 12; i++) {
      const game = startStoryGame(`offer-${i}`);
      expect(chooseDialogueOption(game.ctx, game.state.survivors[i % 6]!.id, 'need')!.options.some((o) => o.id === 'accept'), 'not before there is a house').toBe(false);
      settleIn(game);
      const giver = game.state.survivors[i % 6]!;
      const offer = chooseDialogueOption(game.ctx, giver.id, 'need')!;
      expect(offer.options.map((o) => o.id)).toEqual(['accept', 'decline']);
      expect(chooseDialogueOption(game.ctx, giver.id, 'need')!.text, 'the same offer in the same words').toBe(offer.text);
      chooseDialogueOption(game.ctx, giver.id, 'accept');
      const quest = game.state.quests.find((q) => q.giverSurvivorId === giver.id)!;
      expect(quest.status).toBe('active');
      const reminder = getDialogue(game.ctx, giver.id).options.find((o) => o.id.startsWith('remind:'));
      if (reminder) expect(brokenLines([chooseDialogueOption(game.ctx, giver.id, reminder.id)!.text])).toEqual([]);
    }
  });

  it('is not asked again for a while after refusing', () => {
    const game = startStoryGame('refuse');
    settleIn(game);
    const giver = game.state.survivors[0]!;
    chooseDialogueOption(game.ctx, giver.id, 'need');
    const view = chooseDialogueOption(game.ctx, giver.id, 'decline')!;
    expect(view.options.some((o) => o.id === 'need')).toBe(false);
    game.state.clockMinutes += 7 * 60;
    expect(getDialogue(game.ctx, giver.id).options.some((o) => o.id === 'need')).toBe(true);
  });
});

describe('illness', () => {
  it('is cured by medicine; untreated, it passes slowly, or ends at the water where loss is final', () => {
    for (const [cured, level] of [[true, 'islander'], [false, 'islander'], [false, 'wanderer'], [false, 'harrowed']] as const) {
      const game = startStoryGame(`ill-${String(cured)}-${level}`, level);
      enterHome(game);
      const [patient, other] = game.state.survivors as [SurvivorState, SurvivorState];
      settleResident(game, patient);
      settleResident(game, other);
      expect(fallIll(game.ctx, patient)).toBe(true);
      const quest = game.state.quests.find((q) => q.templateId === 'fetch_medicine')!;
      if (cured) {
        give(game, { item: 'medicine', quantity: 1 });
        chooseDialogueOption(game.ctx, patient.id, `deliver:${quest.id}`);
        expect(quest.status).toBe('completed');
        expect(patient.status).toBe('resident');
        expect(game.state.flags[`ill:${patient.id}`]).toBeUndefined();
      } else {
        game.state.clockMinutes = quest.deadlineMinute! + 10;
        passTime(game, 5);
        expect(quest.status).toBe('failed');
        expect(patient.status).toBe(level === 'harrowed' ? 'missing' : 'resident');
        expect(game.state.flags[`ill:${patient.id}`]).toBeUndefined();
      }
    }
  });

  it('allows more time on gentler difficulties and less on the harshest', () => {
    const allowance = (level: 'wanderer' | 'islander' | 'harrowed'): number => {
      const game = startStoryGame('deadline', level);
      const giver = giverFor(game, 'fetch_medicine');
      return draftQuest(game.ctx, 'fetch_medicine', giver, new Rng(1))!.draft.deadlineMinute! - game.state.clockMinutes;
    };
    expect(allowance('wanderer')).toBeGreaterThan(allowance('islander'));
    expect(allowance('harrowed')).toBeLessThan(allowance('islander'));
  });
});
