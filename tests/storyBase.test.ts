/** The house: building, work, food, sleep, barricades and bad nights. */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { STRUCTURES } from '../src/content/structures';
import type { SurvivorState } from '../src/sim/types';
import {
  assignJob, baseDefence, baseSummary, buildOptions, buildStructure, repairStructure, rest, restAtBase, chooseDialogueOption, getDialogue,
} from '../src/sim/story/index';
import { FLAGS } from '../src/sim/story/flags';
import { attackStrength, judgeAttack, planTheNight, runDueAttack } from '../src/sim/story/nightAttack';
import { allWriting, brokenLines, enterHome, give, settleResident, startStoryGame, StoryGame, walkTo } from './helpers/storyIsland';

const HOME = 0;
const SHOP = 1;

function household(seed: string, people: number, difficulty: Parameters<typeof startStoryGame>[1] = 'islander'): StoryGame {
  const game = startStoryGame(seed, difficulty);
  enterHome(game);
  game.state.survivors.slice(0, people).forEach((survivor) => settleResident(game, survivor));
  return game;
}

/** Sends an attack against the house while the player is away, and says what the journal called it. */
function attackWhileAway(game: StoryGame, day: number): string {
  walkTo(game, { x: 10, y: 50 });
  game.state.clockMinutes = (day - 1) * 1440 + 22 * 60;
  game.state.flags[FLAGS.attackAt] = game.state.clockMinutes;
  runDueAttack(game.ctx);
  return game.state.storyteller.history.at(-1)!;
}

describe('building', () => {
  it('needs materials and what comes before, and takes both from pack and stash', () => {
    const game = household('build', 0);
    const [plot, second] = game.ctx.island.buildPlots;
    const def = Object.values(STRUCTURES).find((d) => d.requires.length === 0 && d.cost.length > 0)!;
    expect(buildStructure(game.ctx, def.kind, plot!.id).ok).toBe(false);
    const [first, ...others] = def.cost;
    give(game, ...others.map((stack) => ({ ...stack })));
    game.state.base.stash.push({ ...first! });
    let announced = 0;
    game.ctx.events.on('structureBuilt', () => announced++);
    expect(buildStructure(game.ctx, def.kind, plot!.id).ok).toBe(true);
    expect(announced).toBe(1);
    expect(game.state.base.stash).toEqual([]);
    expect(buildStructure(game.ctx, def.kind, second!.id).ok, 'only one of each').toBe(false);
    const advanced = buildOptions(game.ctx).find((o) => o.unmetRequirements.length > 0)!;
    give(game, ...advanced.def.cost.map((stack) => ({ ...stack })));
    expect(buildStructure(game.ctx, advanced.def.kind, second!.id).ok).toBe(false);
  });

  it('happens at the house, on a free plot, and can be repaired', () => {
    const game = household('repair', 0);
    give(game, ...STRUCTURES.barricades.cost.map((stack) => ({ ...stack })), { item: 'scrap_wood', quantity: 5 }, { item: 'nails', quantity: 5 });
    walkTo(game, { x: 10, y: 50 });
    expect(buildStructure(game.ctx, 'barricades', 0).ok).toBe(false);
    enterHome(game);
    game.state.base.structures.push({ kind: 'campfire', plotId: 1, condition: 100 });
    expect(buildStructure(game.ctx, 'barricades', 0).ok).toBe(true);
    expect(buildStructure(game.ctx, 'storage', 0).ok, 'plot taken').toBe(false);
    const barricades = game.state.base.structures.find((s) => s.kind === 'barricades')!;
    barricades.condition = 30;
    expect(repairStructure(game.ctx, 'barricades').ok).toBe(true);
    expect(barricades.condition).toBe(100);
  });

  it('costs less wood in practised hands', () => {
    const wood = (perks: ('carpenter')[]): number => {
      const game = household('perks', 0);
      game.state.player.perks = perks;
      return buildOptions(game.ctx).find((o) => o.def.kind === 'barricades')!.cost.find((s) => s.item === 'scrap_wood')!.quantity;
    };
    expect(wood(['carpenter'])).toBeLessThan(wood([]));
  });
});

describe('the household', () => {
  it('works, eats and is written about each morning', () => {
    const game = household('dawn', 2);
    const [gardener, scavenger] = game.state.survivors as [SurvivorState, SurvivorState];
    expect(assignJob(game.ctx, gardener.id, 'garden').ok, 'no garden yet').toBe(false);
    game.state.base.structures.push({ kind: 'garden', plotId: 0, condition: 100 });
    expect(assignJob(game.ctx, gardener.id, 'garden').ok).toBe(true);
    expect(assignJob(game.ctx, scavenger.id, 'scavenge').ok).toBe(true);
    game.state.base.stash.push({ item: 'canned_food', quantity: 4 });
    const morale = gardener.morale;
    game.ctx.events.emit('dayBegan', { day: 2 });
    expect(game.state.base.stash.find((s) => s.item === 'herbs')?.quantity).toBeGreaterThan(0);
    expect(gardener.morale).toBeGreaterThan(morale);
    expect(game.state.journal.some((entry) => entry.title === 'Morning, day 2')).toBe(true);
    game.state.base.stash.length = 0;
    const fedMorale = gardener.morale;
    game.state.base.structures.length = 0;
    gardener.job = scavenger.job = 'guard';
    game.ctx.events.emit('dayBegan', { day: 3 });
    expect(gardener.morale, 'hungry').toBeLessThan(fedMorale);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });

  it('may lose someone whose spirits have gone', () => {
    let left = 0;
    for (let i = 0; i < 20; i++) {
      const game = household(`despair-${i}`, 1);
      game.state.survivors[0]!.morale = 5;
      game.ctx.events.emit('dayBegan', { day: 2 });
      if (game.state.survivors[0]!.status === 'missing') left++;
    }
    expect(left).toBeGreaterThan(3);
    expect(left).toBeLessThan(18);
  });

  it('mends a barred front door, but never bars an open one', () => {
    const game = household('door', 1);
    assignJob(game.ctx, game.state.survivors[0]!.id, 'guard');
    game.state.fortifications[HOME] = { doorStrength: 30, windowsBoarded: true };
    game.ctx.events.emit('dayBegan', { day: 2 });
    expect(game.state.fortifications[HOME]!.doorStrength).toBe(70);
    game.state.fortifications[HOME]!.doorStrength = 0;
    game.ctx.events.emit('dayBegan', { day: 3 });
    expect(game.state.fortifications[HOME]!.doorStrength).toBe(0);
  });
});

describe('night attacks', () => {
  it('are judged more kindly the better the defence', () => {
    const outcomes = (defence: number): number => {
      const rng = new Rng('judge');
      const severity = { repelled: 0, damaged: 1, robbed: 2, terrible: 3 };
      let total = 0;
      for (let i = 0; i < 200; i++) total += severity[judgeAttack(attackStrength(rng, 6, false), defence)];
      return total;
    };
    expect(outcomes(4)).toBeGreaterThan(outcomes(12));
    expect(outcomes(12)).toBeGreaterThan(outcomes(20));
    expect(outcomes(40)).toBe(0);
  });

  it('count guards, structures, and the bars and boards of the house itself', () => {
    const game = household('defence', 1);
    const bare = baseDefence(game.ctx);
    game.state.fortifications[HOME] = { doorStrength: 0, windowsBoarded: true };
    const boarded = baseDefence(game.ctx);
    game.state.fortifications[HOME]!.doorStrength = 100;
    const barred = baseDefence(game.ctx);
    game.state.survivors[0]!.job = 'guard';
    const guarded = baseDefence(game.ctx);
    game.state.base.structures.push({ kind: 'barricades', plotId: 0, condition: 100 });
    const full = baseDefence(game.ctx);
    expect([bare, boarded, barred, guarded, full]).toEqual([...new Set([bare, boarded, barred, guarded, full])].sort((a, b) => a - b));
    expect(baseSummary(game.ctx)).toMatchObject({ defence: full, fortification: { doorStrength: 100, windowsBoarded: true } });
  });

  it('spend themselves on a barred door before anything behind it', () => {
    const game = household('battered', 1);
    game.state.base.structures.push({ kind: 'storage', plotId: 0, condition: 100 });
    game.state.fortifications[HOME] = { doorStrength: 200, windowsBoarded: false };
    const heard: string[] = [];
    game.ctx.events.on('barricadeBattered', () => heard.push('battered'));
    game.ctx.events.on('barricadeBroken', () => heard.push('broken'));
    expect(attackWhileAway(game, 9)).toBe('night_attack:repelled');
    expect(heard).toEqual(['battered']);
    expect(game.state.base.structures[0]!.condition).toBe(100);
    game.state.fortifications[HOME]!.doorStrength = 1;
    attackWhileAway(game, 12);
    expect(heard).toEqual(['battered', 'battered', 'broken']);
    expect(brokenLines(allWriting(game))).toEqual([]);
  });

  it('never kill anyone on the gentlest level, and sometimes do on the others', () => {
    const deaths = (level: 'wanderer' | 'harrowed'): number => {
      let count = 0;
      for (let i = 0; i < 30; i++) {
        const game = household(`deaths-${i}`, 2, level);
        attackWhileAway(game, 25);
        count += game.state.survivors.filter((s) => s.status === 'dead').length;
      }
      return count;
    };
    expect(deaths('wanderer')).toBe(0);
    expect(deaths('harrowed')).toBeGreaterThan(5);
  });

  it('come oftener and stronger as the difficulty rises', () => {
    const nights = (level: 'wanderer' | 'islander' | 'harrowed'): number => {
      let planned = 0;
      for (let i = 0; i < 150; i++) {
        const game = household(`nights-${i}`, 0, level);
        planTheNight(game.ctx, 5);
        if (game.state.flags[FLAGS.attackAt]) planned++;
      }
      return planned;
    };
    expect(nights('wanderer')).toBeLessThan(nights('islander'));
    expect(nights('islander')).toBeLessThan(nights('harrowed'));
    expect(attackStrength(new Rng(1), 5, false, 0.5)).toBeLessThan(attackStrength(new Rng(1), 5, false, 1.4));
  });

  it('put attackers in the yard when the player is home, and the breach ends with them or with the dawn', () => {
    const breached = (): StoryGame => {
      for (let i = 0; i < 40; i++) {
        const game = household(`breach-${i}`, 0);
        game.state.clockMinutes = 19 * 1440 + 22 * 60;
        game.state.flags[FLAGS.attackAt] = game.state.clockMinutes;
        runDueAttack(game.ctx);
        if (game.state.flags[FLAGS.homeBreached]) return game;
      }
      throw new Error('No attack ever broke in');
    };
    const byDeath = breached();
    const besiegers = byDeath.state.monsters.filter((m) => m.siteId === byDeath.ctx.island.landmarks.familyHome);
    expect(besiegers.length).toBeGreaterThan(0);
    besiegers.forEach((monster, index) => {
      expect(byDeath.state.flags[FLAGS.homeBreached], `still ${besiegers.length - index} left`).toBe(true);
      monster.mood = 'dead';
      byDeath.ctx.events.emit('monsterKilled', { monsterId: monster.id, kind: monster.kind, tile: monster.tile, siteId: monster.siteId });
    });
    expect(byDeath.state.flags[FLAGS.homeBreached]).toBeUndefined();
    const byDawn = breached();
    byDawn.ctx.events.emit('dayBegan', { day: 21 });
    expect(byDawn.state.flags[FLAGS.homeBreached]).toBeUndefined();
  });
});

describe('rest', () => {
  const wear = (game: StoryGame): void => { game.state.player.health = 20; game.state.player.sanity = 20; };
  /** Shuts the player up in the shop by daylight. */
  const shelter = (seed: string, difficulty: Parameters<typeof startStoryGame>[1] = 'islander', windowsBoarded = false): StoryGame => {
    const game = startStoryGame(seed, difficulty);
    walkTo(game, { x: 23, y: 49 });
    game.state.fortifications[SHOP] = { doorStrength: 100, windowsBoarded };
    wear(game);
    return game;
  };

  it('is refused out of doors and behind an open door', () => {
    const game = startStoryGame('refused');
    expect(rest(game.ctx, 4).ok).toBe(false);
    walkTo(game, { x: 23, y: 49 });
    expect(rest(game.ctx, 4).ok).toBe(false);
  });

  it('mends more at home than in a shelter', () => {
    const home = household('rest', 0);
    wear(home);
    expect(restAtBase(home.ctx, 5)).toEqual({ ok: true, hoursRested: 5, interrupted: false });
    const field = shelter('rest');
    expect(rest(field.ctx, 5)).toEqual({ ok: true, hoursRested: 5, interrupted: false });
    expect(field.state.player.health).toBeGreaterThan(20);
    expect(field.state.player.health).toBeLessThan(home.state.player.health);
    expect(field.state.player.sanity).toBeLessThan(home.state.player.sanity);
    expect(field.state.clockMinutes).toBe(home.state.clockMinutes);
  });

  it('mends more on gentler difficulties, scaled once', () => {
    const healed = (level: 'wanderer' | 'islander' | 'harrowed'): number => {
      const game = household('recovery', 0, level);
      wear(game);
      rest(game.ctx, 10);
      return game.state.player.health - 20;
    };
    expect(healed('wanderer') / healed('islander')).toBeCloseTo(1.4, 1);
    expect(healed('harrowed') / healed('islander')).toBeCloseTo(0.8, 1);
  });

  it('in a shelter at night is sometimes disturbed, less often behind boards, and never fatally for the bar on the gentlest level', () => {
    const disturbed = (difficulty: 'wanderer' | 'islander', windowsBoarded: boolean): number => {
      let count = 0;
      for (let i = 0; i < 80; i++) {
        const game = shelter(`tried-${i}`, difficulty, windowsBoarded);
        game.state.clockMinutes = 21 * 60;
        game.state.fortifications[SHOP]!.doorStrength = 20;
        const result = rest(game.ctx, 8);
        const tried = game.state.storyteller.history.find((entry) => entry.startsWith('door_tried'));
        if (tried) count++;
        if (tried === 'door_tried:broken') expect(result).toMatchObject({ interrupted: true });
        if (difficulty === 'wanderer') expect(game.state.fortifications[SHOP]!.doorStrength).toBeGreaterThan(0);
        expect(brokenLines(allWriting(game))).toEqual([]);
      }
      return count;
    };
    const lit = disturbed('islander', false);
    expect(lit).toBeGreaterThan(20);
    expect(lit).toBeLessThan(60);
    expect(disturbed('islander', true)).toBeLessThan(lit);
    expect(disturbed('wanderer', false)).toBeLessThan(lit);
  });

  it('is cut short by an attack on the house', () => {
    const game = household('woken', 0);
    game.state.clockMinutes = 5 * 1440 + 21 * 60;
    game.state.flags[FLAGS.attackAt] = game.state.clockMinutes + 120;
    expect(rest(game.ctx, 8)).toMatchObject({ ok: true, hoursRested: 2, interrupted: true });
    expect(game.state.storyteller.history).toContain('night_attack:player_home');
  });
});

describe('the player\'s old trade', () => {
  it('earns a little trust, once, from someone who knows it', () => {
    const game = startStoryGame('kinship');
    const fisher = game.state.survivors[0]!;
    fisher.profession = 'fisher';
    game.state.player.background = 'merchant_seaman';
    const before = fisher.trust;
    getDialogue(game.ctx, fisher.id);
    const after = fisher.trust;
    getDialogue(game.ctx, fisher.id);
    expect(after).toBeGreaterThan(before);
    expect(fisher.trust).toBe(after);
  });

  it('is told, by whoever is met first, to board the windows before dark', () => {
    const game = startStoryGame('advice');
    const [first, second] = game.state.survivors as [SurvivorState, SurvivorState];
    expect(getDialogue(game.ctx, first.id).text).toMatch(/windows before dark/);
    expect(getDialogue(game.ctx, second.id).text).not.toMatch(/windows before dark/);
    expect(chooseDialogueOption(game.ctx, second.id, 'ask:boards')!.text.length).toBeGreaterThan(20);
  });
});
