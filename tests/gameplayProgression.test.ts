/** Backgrounds, experience, levels, and what every perk is worth. */
import { describe, expect, it } from 'vitest';
import { BACKGROUND_IDS, PERK_IDS, BackgroundId, PerkId } from '../src/content/ids';
import { ITEMS } from '../src/content/items';
import { countItem } from '../src/sim/inventory';
import {
  BACKGROUNDS, PERKS, attackableTargets, availablePerks, barDoor, changeSanity, choosePerk, combatAttack, combatMove, craft,
  deserialiseGameState, experienceProgress, fleeChance, fortificationOptions, interactWith, inventoryCapacity,
  movementOptions, restBonus, serialiseGameState, spawnMonster, startCombat, useItem, woodCostMultiplier, hurtPlayer, shoveChance,
} from '../src/sim/gameplay';
import { FIXTURE_SIZE,
  SPOTS, TestGame, createTestGame, eventsNamed, monsterRef, placePlayer, runFor,
} from './helpers/gameplayFixture';

const as = (background: BackgroundId): TestGame => createTestGame('test', undefined, 'islander', background);
const experience = (game: TestGame): number => game.context.state.player.experience;

describe('backgrounds', () => {
  it.each(BACKGROUND_IDS)('%s starts with what its text promises', (id) => {
    const { inventory } = as(id).context.state.player;
    expect(BACKGROUNDS[id].id).toBe(id);
    for (const { item, quantity } of BACKGROUNDS[id].startingItems) expect(countItem(inventory, item)).toBeGreaterThanOrEqual(quantity);
  });

  it('each have a lasting edge', () => {
    expect(as('merchant_seaman').context.state.player.maxHealth).toBe(110);
    expect(woodCostMultiplier(as('mechanic').context.state)).toBeLessThan(1);
    const sanityLeft = (id: BackgroundId): number => { const game = as(id); changeSanity(game.context, -20); return game.context.state.player.sanity; };
    expect(sanityLeft('librarian')).toBeGreaterThan(sanityLeft('drifter'));
    const healed = (id: BackgroundId): number => {
      const game = as(id);
      game.context.state.player.health = 20;
      useItem(game.context, 'bandage');
      return game.context.state.player.health;
    };
    expect(healed('army_medic')).toBeGreaterThan(healed('drifter'));
    const mapped = (id: BackgroundId): number => as(id).context.state.explored.reduce((sum, tile) => sum + tile, 0);
    expect(mapped('reporter')).toBeGreaterThan(mapped('drifter'));
    const isNoticed = (id: BackgroundId): boolean => noticedAt(as(id), 7);
    expect([isNoticed('reporter'), isNoticed('drifter')]).toEqual([true, false]);
  });
});

function noticedAt(game: TestGame, range: number): boolean {
  const monster = spawnMonster(game.context, 'fogwalker', { x: 20, y: 20 + range }, { mood: 'roaming' });
  monster.thinkTimer = 1000;
  runFor(game, 0.1);
  return monster.mood === 'stalking';
}

describe('experience', () => {
  it('comes from finding things out, once each', () => {
    const game = as('drifter');
    const { events } = game.context;
    const before = experience(game);
    const gainFrom = (announce: () => void): number => { const start = experience(game); announce(); return experience(game) - start; };
    const note = (): void => events.emit('noteRead', { interactableId: SPOTS.note, title: '', text: '' });
    const kill = (): void => events.emit('monsterKilled', { monsterId: 99, kind: 'fogwalker', tile: { x: 0, y: 0 }, siteId: null });
    const quest = (): void => events.emit('questCompleted', { questId: 1 });
    const [read, killed, kept] = [gainFrom(note), gainFrom(kill), gainFrom(quest)];
    expect(killed).toBeLessThan(read);
    expect(read).toBeLessThan(kept);
    for (const again of [note, kill, quest]) expect(gainFrom(again)).toBe(0);
    expect(experience(game)).toBe(before + read + killed + kept);
    expect(eventsNamed(game, 'experienceGained').every(({ reason }) => reason.length > 0)).toBe(true);
  });

  it('is not awarded twice after loading', () => {
    const game = as('drifter');
    game.context.events.emit('questCompleted', { questId: 1 });
    const saved = serialiseGameState(game.context.state);
    const loaded = as('drifter');
    Object.assign(loaded.context.state, deserialiseGameState(saved, FIXTURE_SIZE));
    const before = experience(loaded);
    loaded.context.events.emit('questCompleted', { questId: 1 });
    expect(experience(loaded)).toBe(before);
  });

  it('comes from a place only on reaching it', () => {
    const game = as('drifter');
    const start = experience(game);
    game.context.state.discoveredSites.push(2);
    game.context.events.emit('siteDiscovered', { siteId: 2 });
    expect(experience(game)).toBe(start);
    placePlayer(game, 57, 57);
    game.context.events.emit('playerArrived', { tile: { x: 57, y: 57 } });
    expect(experience(game)).toBe(start + 40);
  });

  it('raises levels on a gentle curve, up to twelve', () => {
    const game = as('drifter');
    const { state, events } = game.context;
    expect(experienceProgress(state)).toEqual({ level: 1, experience: 0, neededForNextLevel: 60 });
    changeSanity(game.context, -30);
    const { sanity } = state.player;
    // Two or three places, a few notes, some cupboards and one of the changed: about what the village holds.
    for (let quest = 0; quest < 3; quest++) events.emit('questCompleted', { questId: quest });
    expect(state.player.level).toBe(3);
    expect(state.player.unspentPerkPoints).toBe(2);
    expect(state.player.sanity).toBeGreaterThan(sanity);
    for (let quest = 3; quest < 80; quest++) events.emit('questCompleted', { questId: quest });
    expect(state.player.level).toBe(12);
    expect(experienceProgress(state).neededForNextLevel).toBeNull();
    expect(eventsNamed(game, 'levelGained').map(({ level }) => level)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
});

/** The same measurement, without and then with one perk. */
function withAndWithout<Result>(perk: PerkId, measure: (game: TestGame) => Result): [without: Result, having: Result] {
  const run = (hasIt: boolean): Result => {
    const game = as('drifter');
    if (hasIt) {
      game.context.state.player.unspentPerkPoints = 1;
      expect(choosePerk(game.context, perk).ok).toBe(true);
    }
    return measure(game);
  };
  return [run(false), run(true)];
}

function carry(game: TestGame, item: keyof typeof ITEMS, quantity = 1): void {
  game.context.state.player.inventory.push({ item, quantity });
}

function fightBeside(game: TestGame, x = 21): ReturnType<typeof spawnMonster> {
  const monster = spawnMonster(game.context, 'fogwalker', { x, y: 20 });
  startCombat(game.context, [monster.id]);
  return monster;
}

describe('perks', () => {
  it('cost a point each, and cannot be taken twice', () => {
    const game = as('drifter');
    expect(choosePerk(game.context, 'hardy').ok).toBe(false);
    game.context.state.player.unspentPerkPoints = 2;
    expect(availablePerks(game.context).every((option) => option.canChoose)).toBe(true);
    expect(choosePerk(game.context, 'hardy').ok).toBe(true);
    expect(choosePerk(game.context, 'hardy').ok).toBe(false);
    expect(game.context.state.player.unspentPerkPoints).toBe(1);
    expect(availablePerks(game.context).find(({ perk }) => perk.id === 'hardy')).toMatchObject({ owned: true, canChoose: false });
    expect(eventsNamed(game, 'perkChosen')).toEqual([{ perk: 'hardy' }]);
  });

  /** Each measurement must be larger with the perk than without it. */
  const MEASURES: Record<PerkId, (game: TestGame) => number> = {
    hardy: ({ context }) => context.state.player.maxHealth,
    pack_mule: ({ context }) => inventoryCapacity(context.state),
    field_medicine: ({ context }) => {
      context.state.player.health = 20;
      useItem(context, 'bandage');
      return context.state.player.health;
    },
    fleet_footed: (game) => { fightBeside(game); return fleeChance(game.context); },
    second_wind: (game) => { fightBeside(game); hurtPlayer(game.context, 80); return game.context.state.player.health; },
    steady_nerves: ({ context }) => { changeSanity(context, -20); return context.state.player.sanity; },
    scholar: (game) => { game.context.events.emit('noteRead', { interactableId: SPOTS.note, title: '', text: '' }); return experience(game); },
    elder_lore: (game) => {
      carry(game, 'salt', 2);
      carry(game, 'candle');
      const before = countItem(game.context.state.player.inventory, 'salt_ward');
      expect(craft(game.context, 'salt_ward').ok).toBe(true);
      return countItem(game.context.state.player.inventory, 'salt_ward') - before;
    },
    keen_eye: () => 0, // measured below, over many containers
    light_sleeper: ({ context }) => restBonus(context.state),
    brawler: (game) => {
      const monster = fightBeside(game);
      game.context.rng.chance = () => true;
      game.context.rng.next = () => 0.5;
      game.context.rng.int = (min) => min;
      const { health } = monster;
      combatAttack(game.context, monsterRef(monster));
      return health - monster.health;
    },
    marksman: (game) => {
      carry(game, 'revolver');
      carry(game, 'revolver_rounds', 3);
      game.context.state.player.equippedWeapon = 'revolver';
      fightBeside(game, 24);
      return attackableTargets(game.context)[0]!.hitChance;
    },
    quiet_step: (game) => (noticedAt(game, 6) ? 0 : 1),
    locksmith: (game) => {
      game.context.state.player.inventory = [];
      placePlayer(game, 28, 25);
      interactWith(game.context, SPOTS.pickableChest);
      runFor(game, 1);
      return eventsNamed(game, 'log').some(({ text }) => text.includes('without a sound')) ? 1 : 0;
    },
    carpenter: ({ context }) => 1 / woodCostMultiplier(context.state),
    tinkerer: (game) => {
      carry(game, 'cloth', 10);
      game.context.rng.chance = () => true;
      craft(game.context, 'bandage');
      return countItem(game.context.state.player.inventory, 'bandage');
    },
  };

  it.each(PERK_IDS.filter((id) => id !== 'keen_eye'))('%s makes a difference', (perk) => {
    expect(PERKS[perk].id).toBe(perk);
    const [without, having] = withAndWithout(perk, MEASURES[perk]);
    expect(having).toBeGreaterThan(without);
  });

  it('keen_eye finds more in the same cupboards', () => {
    const found = (hasIt: boolean): number => {
      let total = 0;
      for (let seed = 0; seed < 60; seed++) {
        const game = createTestGame(`search-${seed}`, undefined, 'islander', 'drifter');
        if (hasIt) game.context.state.player.perks.push('keen_eye');
        placePlayer(game, 24, 21);
        interactWith(game.context, SPOTS.openCrate);
        runFor(game, 1);
        total += (game.context.state.interactables[SPOTS.openCrate]?.contents ?? []).reduce((sum, stack) => sum + stack.quantity, 0);
      }
      return total;
    };
    expect(found(true)).toBeGreaterThan(found(false));
  });

  it('fleet_footed walks away from claws, and brawlers shove harder', () => {
    const provoking = (game: TestGame): number => { fightBeside(game); return movementOptions(game.context).filter(({ provokes }) => provokes).length; };
    const [without, having] = withAndWithout('fleet_footed', provoking);
    expect(without).toBeGreaterThan(0);
    expect(having).toBe(0);
    const [weak, strong] = withAndWithout('brawler', (game) => shoveChance(game.context, monsterRef(fightBeside(game))));
    expect(strong).toBeGreaterThan(weak);
  });

  it('second wind comes once a fight', () => {
    const game = as('drifter');
    game.context.state.player.perks.push('second_wind');
    fightBeside(game);
    hurtPlayer(game.context, 80);
    expect(game.context.state.player.health).toBe(40);
    hurtPlayer(game.context, 25);
    expect(game.context.state.player.health).toBe(15);
  });

  it('a carpenter\'s door holds longer, costs less and goes up quietly', () => {
    const [plain, skilled] = withAndWithout('carpenter', (game) => {
      placePlayer(game, 34, 34);
      carry(game, 'scrap_wood', 5);
      carry(game, 'nails', 10);
      const listener = spawnMonster(game.context, 'thrall', { x: 34, y: 43 }, { mood: 'roaming' });
      const { maxDoorStrength, doorCost } = fortificationOptions(game.context)!;
      expect(barDoor(game.context).ok).toBe(true);
      return { maxDoorStrength, wood: doorCost[0]!.quantity, heard: listener.path.length > 0 || listener.mood === 'stalking' };
    });
    expect(plain).toEqual({ maxDoorStrength: 100, wood: 4, heard: true });
    expect(skilled).toEqual({ maxDoorStrength: 150, wood: 3, heard: false });
  });

  it('marksmen aim for nothing extra', () => {
    const [without, having] = withAndWithout('marksman', (game) => {
      carry(game, 'revolver');
      carry(game, 'revolver_rounds', 3);
      game.context.state.player.equippedWeapon = 'revolver';
      fightBeside(game, 24);
      game.context.state.combat!.actionPointsLeft = ITEMS.revolver.weapon!.actionCost;
      return attackableTargets(game.context)[0]!.canAim;
    });
    expect([without, having]).toEqual([false, true]);
  });
});

describe('older saves', () => {
  it('load with sensible defaults', () => {
    const game = as('librarian');
    fightBeside(game);
    combatMove(game.context, { x: 20, y: 21 });
    const old = JSON.parse(serialiseGameState(game.context.state)) as { fortifications?: unknown; player: Record<string, unknown>; combat: Record<string, unknown> };
    delete old.fortifications;
    for (const field of ['background', 'level', 'experience', 'unspentPerkPoints', 'perks']) delete old.player[field];
    for (const field of ['stances', 'conditions', 'burningTiles']) delete old.combat[field];
    const state = deserialiseGameState(JSON.stringify(old));
    expect(state).toMatchObject({
      fortifications: {},
      player: { background: 'merchant_seaman', level: 1, experience: 0, unspentPerkPoints: 0, perks: [] },
      combat: { stances: [], conditions: [], burningTiles: [] },
    });
  });
});
