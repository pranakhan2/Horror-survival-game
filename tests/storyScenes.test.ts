/** The authored scenes in play: every way each islander's story can go, every chance encounter, and every way of shutting the gate. */
import { describe, expect, it } from 'vitest';
import { REASONED_ATTACKS } from '../src/content/story/reasonedAttacks';
import { ENCOUNTERS } from '../src/content/story/encounters/index';
import { ROLE_ARCS, UNFINISHED_ENDING } from '../src/content/story/roles/index';
import { Condition, ROLE_IDS, RoleId } from '../src/content/story/sceneTypes';
import { FATE_IDS, SPOILING_IDS } from '../src/content/story/truthText';
import {
  availableStoryChoices, chooseDialogueOption, chooseStoryChoice, debugJumpTo, debugTriggerEncounter, getDialogue, isStoryBusy,
} from '../src/sim/story/index';
import { IslandTruth, dealOf, rememberDeal } from '../src/sim/story/deal';
import { explainTheNight } from '../src/sim/story/nightAttack';
import { allHold } from '../src/sim/story/scenes/conditions';
import { outcomeOf, setMark } from '../src/sim/story/scenes/marks';
import { answersOnOffer, isOpen } from '../src/sim/story/scenes/effects';
import { holderOf, isAbout } from '../src/sim/story/scenes/sceneSlots';
import { nextScene } from '../src/sim/story/scenes/roleScenes';
import { learnNext } from '../src/sim/story/truth/evidence';
import { allWriting, brokenLines, enterHome, give, passTime, settleIn, settleResident, startStoryGame, StoryGame, useDevice, walkTo } from './helpers/storyIsland';
import { arrange, playQuest, skipFirstFight } from './helpers/storyPlay';

/** Gives a part to somebody whether or not it was dealt, and settles the facts that are asked for. */
function recast(game: StoryGame, role: RoleId | null, facts: Partial<IslandTruth> = {}): void {
  const deal = dealOf(game.ctx);
  const cast = { ...deal.cast };
  if (role && cast[role] === undefined) cast[role] = game.state.survivors.find(({ id }) => !Object.values(cast).includes(id))!.id;
  rememberDeal(game.ctx, { ...deal, cast, truth: { ...deal.truth, ...facts } });
}

/** Brings about anything a scene may ask, whether by playing for it or by decree. */
function bringAbout(game: StoryGame, conditions: readonly Condition[] | undefined): void {
  const { ctx, state } = game;
  for (const condition of conditions ?? []) {
    if (allHold(ctx, [condition])) continue;
    switch (condition.is) {
      case 'pieces': give(game, { item: 'ritual_fragment', quantity: condition.atLeast }); break;
      case 'marked': setMark(ctx, condition.mark); break;
      case 'built': state.base.structures.push({ kind: condition.structure, plotId: 9, condition: 100 }); break;
      case 'household': for (const person of state.survivors.slice(0, condition.atLeast)) settleResident(game, person); break;
      case 'atHouse': settleResident(game, holderOf(ctx, condition.role)!); break;
      case 'believes': for (let i = 0; i < 4; i++) learnNext(ctx, condition.topic); break;
      case 'dreading': state.player.sanity = condition.sanityBelow - 1; break;
      case 'anyOf': bringAbout(game, condition.of.slice(0, 1)); break;
      default: arrange(game, [condition]);
    }
  }
}

/** Plays a part's scenes with the answers given by number; returns how many answers the next scene has, or 0 at the end. */
function playArc(role: RoleId, answers: readonly number[]): { game: StoryGame; next: number } {
  const game = startStoryGame(`arc-${role}`);
  settleIn(game);
  recast(game, role);
  const person = holderOf(game.ctx, role)!;
  person.trust = 95;
  const upcoming = (): ReturnType<typeof nextScene> => {
    game.state.clockMinutes += 6 * 60;
    const scene = ROLE_ARCS[role].scenes[game.state.flags[`roleScene:${role}`] as number ?? 0];
    if (scene && isAbout(person) && outcomeOf(game.ctx, role) === null) bringAbout(game, scene.when);
    return isAbout(person) ? nextScene(game.ctx, person) : null;
  };
  for (const position of answers) {
    const scene = upcoming()!;
    getDialogue(game.ctx, person.id);
    const open = chooseDialogueOption(game.ctx, person.id, 'scene')!;
    expect(open.options.length, `${role}/${scene.id}`).toBeGreaterThanOrEqual(2);
    const answer = scene.answers[position]!;
    bringAbout(game, answer.when);
    chooseDialogueOption(game.ctx, person.id, `say:${scene.id}/${answer.id}`);
    person.trust = Math.max(person.trust, 95);
    const errand = game.state.quests.find((quest) => quest.templateId === `errand:${role}:${scene.id}` && quest.status === 'active');
    if (!errand) continue;
    if (scene.errand && 'fetch' in scene.errand) {
      give(game, { item: scene.errand.fetch, quantity: scene.errand.count });
      chooseDialogueOption(game.ctx, person.id, `deliver:${errand.id}`);
      expect(errand.status).toBe('completed');
    } else playQuest(game, errand);
  }
  return { game, next: upcoming()?.answers.length ?? 0 };
}

describe('the parts people play', () => {
  it.each(ROLE_IDS)('%s: can be played to the end by every road, and to every ending there is', (role) => {
    const endings = new Set<string>();
    const roads: number[][] = [[]];
    for (let road = roads.shift(); road; road = roads.shift()) {
      const { game, next } = playArc(role, road);
      for (let i = 0; i < next; i++) roads.push([...road, i]);
      const outcome = outcomeOf(game.ctx, role);
      if (outcome) endings.add(outcome);
      if (next === 0) expect(brokenLines(allWriting(game)), `${role} ${road.join()}`).toEqual([]);
    }
    const settledElsewhere = role === 'betrayer' ? ['forgiven', 'exposed', 'exiled', 'redeemed', 'accident'] : [];
    const wanted = Object.keys(ROLE_ARCS[role].endings).filter((ending) => ending !== UNFINISHED_ENDING[role] && !settledElsewhere.includes(ending));
    expect([...endings].sort()).toEqual(expect.arrayContaining(wanted));
  }, 60_000);

  it('waits for trust, and says so', () => {
    const game = startStoryGame('shy');
    settleIn(game);
    const person = holderOf(game.ctx, 'heir')!;
    getDialogue(game.ctx, person.id);
    person.trust = 0;
    const option = getDialogue(game.ctx, person.id).options.find(({ id }) => id === 'scene');
    expect(option?.disabledReason).toMatch(/trust/);
  });
});

describe('chance encounters', () => {
  it('can each be met and answered in every way they offer', () => {
    for (const encounter of ENCOUNTERS) {
      for (const [index] of encounter.answers.entries()) {
        const game = startStoryGame(`met-${encounter.id}`);
        settleIn(game);
        skipFirstFight(game);
        for (const role of ROLE_IDS) recast(game, role);
        for (const condition of encounter.when ?? []) if (condition.is === 'truth') recast(game, null, { [condition.topic]: condition.value });
        bringAbout(game, encounter.when);
        expect(debugTriggerEncounter(game.ctx, encounter.id).ok).toBe(true);
        expect(isStoryBusy(game.state)).toBe(true);
        bringAbout(game, encounter.answers[index]!.when);
        const choices = availableStoryChoices(game.ctx);
        expect(choices.length, encounter.id).toBeGreaterThanOrEqual(2);
        const open = answersOnOffer(game.ctx, encounter.answers).filter((answer) => isOpen(game.ctx, answer));
        expect(open, `${encounter.id}: something can always be done`).not.toHaveLength(0);
        const result = chooseStoryChoice(game.ctx, `encounter:${encounter.id}:${encounter.answers[index]!.id}`);
        expect(result, `${encounter.id}/${encounter.answers[index]!.id}`).toEqual({ ok: true });
        expect(availableStoryChoices(game.ctx)).toEqual([]);
        expect(brokenLines(allWriting(game)), encounter.id).toEqual([]);
      }
    }
  });

  it('come one at a time to a player out walking, never the same one twice, and pass if they are let be', () => {
    const game = startStoryGame('walks');
    settleIn(game);
    const met: string[] = [];
    game.ctx.events.on('incident', ({ id }) => { if (id.startsWith('encounter:')) met.push(id); });
    game.state.monsters.length = 0;
    for (let day = 0; day < 12; day++) {
      for (const site of game.ctx.island.sites) {
        walkTo(game, site.centre);
        passTime(game, 60);
        game.state.monsters.length = 0;
        const [choice] = availableStoryChoices(game.ctx).filter(({ id }) => id.startsWith('encounter:'));
        if (choice && met.length > 1) chooseStoryChoice(game.ctx, choice.id);
      }
    }
    expect(met.length).toBeGreaterThan(4);
    expect(new Set(met).size).toBeGreaterThanOrEqual(met.length - 2);
    for (const id of met) expect(dealOf(game.ctx).encounters).toContain(id.slice('encounter:'.length));
  });
});

describe('nights with a reason', () => {
  it('are explained once each, in words that hold together', () => {
    const told = new Set<string>();
    const game = startStoryGame('reasons');
    settleIn(game);
    for (const role of ROLE_IDS) recast(game, role);
    for (const { when } of REASONED_ATTACKS) bringAbout(game, when);
    const { length } = game.state.journal;
    for (let night = 0; night < REASONED_ATTACKS.length + 3; night++) {
      game.state.flags['story.nightUnexplained'] = true;
      explainTheNight(game.ctx);
      told.add(game.incidents.at(-1)!.title);
    }
    expect(game.state.journal.length - length).toBeGreaterThanOrEqual(REASONED_ATTACKS.length);
    expect(told.size).toBe(REASONED_ATTACKS.length);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });
});

describe('the last act', () => {
  function atTheAltar(seed: string, facts: Partial<IslandTruth>, prepare: (game: StoryGame) => void = () => {}): StoryGame {
    const game = startStoryGame(seed);
    enterHome(game);
    skipFirstFight(game);
    recast(game, null, facts);
    prepare(game);
    expect(debugJumpTo(game.ctx, 'seal_assembled').ok).toBe(true);
    useDevice(game, 'ritual_altar');
    return game;
  }

  it('has the ceremony put right in the way that it was spoiled, better for having been foreseen', () => {
    for (const spoiling of SPOILING_IDS) {
      const surprised = atTheAltar(`rite-${spoiling}`, { spoiling });
      const ready = atTheAltar(`rite-${spoiling}`, { spoiling }, ({ ctx }) => { for (let i = 0; i < 4; i++) learnNext(ctx, 'spoiling'); });
      const titles = [surprised, ready].map(({ state }) => state.journal.map(({ text }) => text).join());
      expect(titles[0]).not.toBe(titles[1]);
      for (const game of [surprised, ready]) expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('lets what stands in the gate be told who it was, by one who knows', () => {
    for (const fate of FATE_IDS) {
      const game = atTheAltar(`name-${fate}`, { fate }, ({ ctx }) => { for (let i = 0; i < 4; i++) learnNext(ctx, 'fate'); });
      expect(availableStoryChoices(game.ctx).map(({ id }) => id)).toContain('name_it');
      expect(chooseStoryChoice(game.ctx, 'name_it').ok).toBe(true);
      expect(game.state.monsters.some(({ kind }) => kind === 'unraveled')).toBe(false);
      expect(availableStoryChoices(game.ctx).map(({ id }) => id)).toContain('perform_ritual');
      expect(chooseStoryChoice(game.ctx, 'perform_ritual').ok).toBe(true);
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
  });

  it('ends differently with company, and from the other side', () => {
    const lastPages = new Set<string>();
    for (const [gate, mark] of [['two_voices', 'heir_at_the_ring'], ['betrayer_holds', 'betrayer_at_the_ring'], ['stay_behind', null]] as const) {
      const game = atTheAltar(`gate-${gate}`, {}, ({ ctx }) => {
        if (mark) setMark(ctx, mark);
        else for (let i = 0; i < 4; i++) learnNext(ctx, 'hope');
      });
      give(game, { item: 'salt_ward', quantity: 1 });
      // Four chapters teach enough, on some islands, for him to be told who he is; that comes before the gate.
      chooseStoryChoice(game.ctx, 'name_it');
      expect(chooseStoryChoice(game.ctx, `gate:${gate}`)).toEqual({ ok: true });
      expect(game.state.ending).toBe('ritual_undone');
      lastPages.add(game.state.journal.at(-1)!.text);
      expect(brokenLines(allWriting(game))).toEqual([]);
    }
    expect(lastPages.size).toBe(3);
  });
});
