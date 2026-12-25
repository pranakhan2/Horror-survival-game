/** Omens at the house and through the rest of the game, what they give way to, and what is said of them. */
import { describe, expect, it } from 'vitest';
import type { DifficultyLevel } from '../src/sim/difficulty';
import type { Omen, OmenKind } from '../src/sim/events';
import { spawnMonster } from '../src/sim/gameplay';
import { OMEN_KINDS, debugOmenStatus, debugTriggerOmen, omenSystem, walkMood } from '../src/sim/omens';
import { OMEN_LINES, UNCLE_LINES } from '../src/sim/omens/lines';
import { note } from '../src/sim/omens/memory';
import { perform } from '../src/sim/omens/perform';
import {
  HERALD_MINUTES, HOLD_SECONDS, HOUSE_PEACE_SECONDS, LATER_LEAST_QUIET_SECONDS, LATER_QUIET_SECONDS, LATER_QUIET_TILES,
} from '../src/sim/omens/tuning';
import { FLAGS } from '../src/sim/story/flags';
import { TestGame, beforeFindingHome, createFixtureIsland, createTestGame, eventsNamed, placePlayer } from './helpers/gameplayFixture';

interface OmenGame extends TestGame {
  omens: Omen[];
}

/** Far from the house on the fixture island, and near it. */
const AWAY = { x: 8, y: 14 };
const IN_THE_YARD = { x: 34, y: 41 };

function omenGame(difficulty: DifficultyLevel = 'islander', at = AWAY): OmenGame {
  const island = createFixtureIsland();
  island.buildings.push({ ...island.buildings[1]!, id: 2, kind: 'church', footprint: { x: 50, y: 4, w: 6, h: 6 }, door: { x: 53, y: 9 } });
  const game = createTestGame('omens', island, difficulty);
  omenSystem.attach!(game.context);
  const omens: Omen[] = [];
  game.context.events.on('omen', (omen) => omens.push(omen));
  placePlayer(game, at.x, at.y);
  return { ...game, omens };
}

/** Lets only the omens run. */
function pass({ context }: OmenGame, seconds: number): void {
  for (let tick = 0; tick < seconds * 10; tick++) omenSystem.update!(context, 0.1);
}

/** Counts steps without taking them. */
function pace({ context }: OmenGame, tiles: number): void {
  for (let step = 0; step < tiles; step++) context.events.emit('playerArrived', { tile: context.state.player.tile });
}

/** Someone up and about: some seconds of play, with a step in most of them. */
function wander(game: OmenGame, seconds: number): void {
  for (let second = 0; second < seconds; second++) {
    pace(game, 1);
    pass(game, 1);
  }
}

const HOUR = 3600;

describe('at the house, before the first fight', () => {
  it('a bell tolls once, and then steps stop when the player does', () => {
    const game = omenGame('islander', IN_THE_YARD);
    pass(game, HOUSE_PEACE_SECONDS - 1);
    expect(game.omens).toHaveLength(0);
    pass(game, 20);
    expect(game.omens.map(({ kind }) => kind)).toEqual(['bell_tolls']);
    game.context.state.player.path = [{ x: 34, y: 42 }];
    pace(game, 8);
    pass(game, 30);
    expect(game.omens).toHaveLength(1);
    game.context.state.player.path = [];
    pass(game, 0.2);
    expect(game.omens.map(({ kind }) => kind)).toEqual(['bell_tolls', 'footsteps_behind']);
    wander(game, 200);
    expect(game.omens).toHaveLength(2);
  });
});

describe('what omens give way to', () => {
  /** Overdue in every respect. */
  function overdue(): OmenGame {
    const game = omenGame();
    pace(game, LATER_QUIET_TILES * 2);
    note(game.context.state, 'seconds', LATER_QUIET_SECONDS.max * 2);
    note(game.context.state, 'quietSeconds', 1);
    note(game.context.state, 'lastSeconds', 0);
    return game;
  }

  it('something overdue comes at once when the moment is free', () => {
    const game = overdue();
    pass(game, 1);
    expect(game.omens).toHaveLength(1);
  });

  it('a fight, and the time after it', () => {
    const game = overdue();
    game.context.state.combat = {} as NonNullable<typeof game.context.state.combat>;
    pass(game, 60);
    expect(game.omens).toHaveLength(0);
    expect(debugTriggerOmen(game.context, 'bell_tolls').ok).toBe(false);
    game.context.state.combat = null;
    game.context.events.emit('combatEnded', { outcome: 'victory' });
    pass(game, HOLD_SECONDS.combat - 1);
    expect(game.omens).toHaveLength(0);
    pass(game, 3);
    expect(game.omens).toHaveLength(1);
  });

  it('the scripted first fight', () => {
    const game = overdue();
    game.context.state.flags[FLAGS.firstFight] = true;
    pass(game, 60);
    expect(game.omens).toHaveLength(0);
  });

  it('a real monster in plain view, but not one lying in wait', () => {
    const game = overdue();
    const monster = spawnMonster(game.context, 'fogwalker', { x: AWAY.x + 7, y: AWAY.y + 2 });
    pass(game, 60);
    expect(game.omens).toHaveLength(0);
    monster.mood = 'dormant';
    pass(game, 1);
    expect(game.omens).toHaveLength(1);
  });

  it('a line of unease from elsewhere', () => {
    const game = overdue();
    game.context.events.emit('log', { text: 'Something drew back among the trees.', tone: 'eerie' });
    pass(game, HOLD_SECONDS.eerieLine - 1);
    expect(game.omens).toHaveLength(0);
  });
});

describe('the rest of the game', () => {
  const countInHours = (hours: number, prepare: (game: OmenGame) => void, level: DifficultyLevel = 'islander'): Omen[] => {
    const game = omenGame(level);
    prepare(game);
    wander(game, hours * HOUR);
    return game.omens;
  };
  const sane = (): void => undefined;
  const failing = ({ context: { state } }: OmenGame): void => { state.player.sanity = state.player.maxSanity * 0.2; };

  it('is seldom troubled, and rarely sharply', () => {
    const omens = countInHours(4, sane);
    const mostPerHour = HOUR / LATER_QUIET_SECONDS.min;
    expect(omens.length).toBeGreaterThan(12);
    expect(omens.length).toBeLessThanOrEqual(4 * mostPerHour);
    expect(omens.filter(({ intensity }) => intensity === 'sharp').length).toBeLessThan(omens.length / 3);
  });

  it('is troubled oftener as the mind goes, and as the island presses harder', () => {
    const usual = countInHours(4, sane).length;
    expect(countInHours(4, failing).length).toBeGreaterThan(usual * 1.8);
    expect(countInHours(8, sane, 'harrowed').length).toBeGreaterThanOrEqual(countInHours(8, sane).length);
  });

  it('shows the uncle only to a failing mind, and always says who it was', () => {
    const uncleSeen = (prepare: (game: OmenGame) => void): string[] => {
      const game = omenGame();
      prepare(game);
      wander(game, 2 * HOUR);
      return eventsNamed(game, 'log').map(({ text }) => text).filter((text) => UNCLE_LINES.includes(text));
    };
    expect(uncleSeen(sane)).toHaveLength(0);
    expect(uncleSeen(failing).length).toBeGreaterThan(0);
  });

  it('marks as unreal the uncle and the voices of a failing mind, and nothing a sound mind meets', () => {
    expect(countInHours(4, sane).some(({ unreal }) => unreal)).toBe(false);
    const game = omenGame();
    failing(game);
    let unclesNamed = 0;
    game.context.events.on('log', ({ text }) => {
      if (!UNCLE_LINES.includes(text)) return;
      unclesNamed++;
      expect(game.omens.at(-1)).toMatchObject({ kind: 'figure_in_fog', unreal: true });
    });
    wander(game, 2 * HOUR);
    const unreal = game.omens.filter((omen) => omen.unreal);
    expect(unclesNamed).toBeGreaterThan(0);
    expect(unreal.filter(({ kind }) => kind === 'figure_in_fog')).toHaveLength(unclesNamed);
    expect(new Set(unreal.map(({ kind }) => kind))).toEqual(new Set(['figure_in_fog', 'whisper_close']));
  });

  it('heralds a night attack once', () => {
    const game = omenGame('islander', IN_THE_YARD);
    const { state } = game.context;
    state.flags[FLAGS.firstFightOver] = true;
    pass(game, LATER_LEAST_QUIET_SECONDS);
    state.flags[FLAGS.attackAt] = state.clockMinutes + HERALD_MINUTES + 1;
    pass(game, 10);
    expect(game.omens).toHaveLength(0);
    state.clockMinutes += 2;
    pass(game, LATER_LEAST_QUIET_SECONDS * 3);
    expect(game.omens).toHaveLength(1);
  });

  it('marks a place found for the first time', () => {
    const game = omenGame();
    pass(game, LATER_LEAST_QUIET_SECONDS + 1);
    expect(game.omens).toHaveLength(0);
    game.context.events.emit('siteDiscovered', { siteId: 1 });
    pass(game, HOLD_SECONDS.placeFound - 1);
    expect(game.omens).toHaveLength(0);
    pass(game, 3);
    expect(game.omens).toHaveLength(1);
  });
});

describe('what is said', () => {
  it('has several ways of saying each thing, and nothing for a whisper', () => {
    for (const kind of OMEN_KINDS) {
      const lines = OMEN_LINES[kind];
      expect(new Set(lines).size, kind).toBe(lines.length);
      if (kind !== 'whisper_close') expect(lines.length, kind).toBeGreaterThanOrEqual(2);
    }
  });

  it('is said of some omens only, and never the same twice running', () => {
    const game = omenGame();
    const performed = 300;
    for (let time = 0; time < performed; time++) perform(game.context, 'bell_tolls', 'faint');
    const said = eventsNamed(game, 'log').map(({ text }) => text);
    expect(said.length).toBeGreaterThan(performed * 0.1);
    expect(said.length).toBeLessThan(performed * 0.5);
    said.forEach((text, index) => expect(text).not.toBe(said[index - 1]));
  });
});

describe('the tools and the music', () => {
  it('a trigger refuses what does not suit the place, and otherwise obeys', () => {
    const game = omenGame();
    expect(debugTriggerOmen(game.context, 'shape_in_water')).toMatchObject({ ok: false });
    for (const kind of ['bell_tolls', 'whisper_close', 'crossing', 'footsteps_behind', 'distant_cry'] satisfies OmenKind[]) {
      expect(debugTriggerOmen(game.context, kind), kind).toEqual({ ok: true });
    }
    expect(debugOmenStatus(game.context)).toMatchObject({ phase: 'afterwards', opening: { count: 0 } });
    expect(debugOmenStatus(game.context).recentKinds.at(-1)).toBe('distant_cry');
  });

  it('footsteps asked for in mid-step come once, when the step ends', () => {
    const game = omenGame();
    const { events, state } = game.context;
    const next = { x: AWAY.x + 1, y: AWAY.y };
    state.player.path = [next, { x: AWAY.x + 2, y: AWAY.y }];
    state.player.progress = 0.5;
    state.player.facing = Math.PI / 2;
    expect(debugTriggerOmen(game.context, 'footsteps_behind')).toEqual({ ok: true });
    expect(game.omens).toHaveLength(0);
    Object.assign(state.player, { tile: next, path: [], progress: 0 });
    events.emit('playerArrived', { tile: next });
    events.emit('playerArrived', { tile: next });
    expect(game.omens.map(({ kind }) => kind)).toEqual(['footsteps_behind']);
  });

  it('dread rises along the way, and gives place to a hush near the house', () => {
    const game = omenGame();
    beforeFindingHome(game);
    note(game.context.state, 'furthestShare', 0.05);
    expect(walkMood(game.context)).toEqual({ dread: 0, hush: false });
    note(game.context.state, 'furthestShare', 0.6);
    expect(walkMood(game.context).dread).toBeGreaterThan(0.5);
    placePlayer(game, IN_THE_YARD.x, IN_THE_YARD.y);
    expect(walkMood(game.context)).toEqual({ dread: 0, hush: true });
  });
});
