/** Using, equipping, storing and crafting items; the starting kit; and the item data itself. */
import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';
import { ITEM_IDS, ItemId, LOOT_TABLE_IDS, MONSTER_KINDS } from '../src/content/ids';
import { ITEMS } from '../src/content/items';
import { LOOT_TABLES, rollLoot } from '../src/content/lootTables';
import { MONSTERS } from '../src/content/monsters';
import { RECIPES } from '../src/content/recipes';
import { ATTACK_HIT_LINES, ATTACK_MISS_LINES } from '../src/sim/gameplay/narration';
import { countItem } from '../src/sim/inventory';
import {
  availableRecipes, craft, dropItem, equipWeapon, moveToStash, stashCapacity, takeFromStash, useItem,
} from '../src/sim/gameplay';
import { TestGame, beforeFindingHome, createTestGame, eventsNamed, placePlayer } from './helpers/gameplayFixture';

function carry(game: TestGame, item: ItemId, quantity = 1): void {
  game.context.state.player.inventory.push({ item, quantity });
}
const carried = (game: TestGame, item: ItemId) => countItem(game.context.state.player.inventory, item);

describe('content', () => {
  it('defines every item, monster and loot table under its own id', () => {
    for (const id of ITEM_IDS) expect(ITEMS[id].id).toBe(id);
    for (const kind of MONSTER_KINDS) expect(MONSTERS[kind].kind).toBe(kind);
    for (const id of LOOT_TABLE_IDS) expect(LOOT_TABLES[id].id).toBe(id);
  });

  it('never leaves keys or story objects to chance, fuses excepted', () => {
    for (const table of Object.values(LOOT_TABLES)) {
      for (const { item } of table.entries) {
        if (item !== 'fuse') expect(['key', 'story']).not.toContain(ITEMS[item].category);
      }
    }
  });

  it('gives every monster attack a line for landing and for missing', () => {
    for (const monster of Object.values(MONSTERS)) {
      for (const attack of monster.attacks) {
        expect(ATTACK_HIT_LINES[attack.name], attack.name).toBeDefined();
        expect(ATTACK_MISS_LINES[attack.name], attack.name).toBeDefined();
      }
    }
  });

  it('fits every recipe output in one stack, under a unique id', () => {
    expect(new Set(RECIPES.map((recipe) => recipe.id)).size).toBe(RECIPES.length);
    for (const { output } of RECIPES) expect(output.quantity).toBeLessThanOrEqual(ITEMS[output.item].stackSize);
  });

  it('rolls more loot in richer containers, and keeps ammunition scarce', () => {
    const rng = new Rng('loot');
    const totalStacks = (richness: number): number => {
      let total = 0;
      for (let i = 0; i < 400; i++) total += rollLoot('kitchen', richness, rng).length;
      return total;
    };
    expect(totalStacks(1)).toBeGreaterThan(totalStacks(0) * 1.3);
    let bedroomsWithAmmunition = 0;
    for (let i = 0; i < 1000; i++) {
      if (rollLoot('bedroom', 0.4, rng).some((stack) => ITEMS[stack.item].category === 'ammo')) bedroomsWithAmmunition++;
    }
    expect(bedroomsWithAmmunition).toBeGreaterThan(10);
    expect(bedroomsWithAmmunition).toBeLessThan(150);
  });
});

describe('the pack', () => {
  it('starts with the funeral kit', () => {
    const game = createTestGame();
    const { player } = game.context.state;
    expect(player).toMatchObject({ equippedWeapon: 'tire_iron', equippedLight: 'flashlight', health: 100, sanity: 100 });
    expect(carried(game, 'family_home_key')).toBe(1);
    expect(carried(game, 'batteries')).toBe(2);
    expect(carried(game, 'bandage')).toBe(2);
  });

  it('uses up a bandage only when hurt', () => {
    const game = createTestGame();
    expect(useItem(game.context, 'bandage').ok).toBe(false);
    game.context.state.player.health = 50;
    expect(useItem(game.context, 'bandage').ok).toBe(true);
    expect(game.context.state.player.health).toBe(50 + ITEMS.bandage.use!.heal!);
    expect(carried(game, 'bandage')).toBe(1);
    expect(eventsNamed(game, 'itemUsed')).toEqual([{ item: 'bandage' }]);
  });

  it('keeps the photograph, but it only helps now and then', () => {
    const game = createTestGame();
    game.context.state.player.sanity = 40;
    expect(useItem(game.context, 'family_photo').ok).toBe(true);
    expect(carried(game, 'family_photo')).toBe(1);
    expect(useItem(game.context, 'family_photo').ok).toBe(false);
    game.context.state.clockMinutes += 24 * 60;
    expect(useItem(game.context, 'family_photo').ok).toBe(true);
  });

  it('equips only weapons that are carried, and lets go of what is dropped', () => {
    const game = createTestGame();
    expect(equipWeapon(game.context, 'revolver').ok).toBe(false);
    expect(equipWeapon(game.context, 'bandage').ok).toBe(false);
    carry(game, 'hatchet');
    expect(equipWeapon(game.context, 'hatchet').ok).toBe(true);
    dropItem(game.context, 'hatchet');
    expect(game.context.state.player.equippedWeapon).toBe('tire_iron');
    expect(dropItem(game.context, 'family_home_key').ok).toBe(false);
  });
});

describe('the stash', () => {
  function atHome(): TestGame {
    const game = createTestGame();
    game.context.state.base.established = true;
    placePlayer(game, 33, 33);
    return game;
  }

  it('is only within reach inside the established home', () => {
    const game = createTestGame();
    beforeFindingHome(game);
    expect(moveToStash(game.context, 'bandage').ok).toBe(false);
    placePlayer(game, 33, 33);
    expect(moveToStash(game.context, 'bandage').ok).toBe(false);
    game.context.state.base.established = true;
    expect(moveToStash(game.context, 'bandage').ok).toBe(true);
    expect(game.context.state.base.stash).toEqual([{ item: 'bandage', quantity: 2 }]);
    expect(takeFromStash(game.context, 'bandage', 1).ok).toBe(true);
    expect(carried(game, 'bandage')).toBe(1);
    expect(game.context.state.base.stash).toEqual([{ item: 'bandage', quantity: 1 }]);
  });

  it('fills up, and grows with storage', () => {
    const game = atHome();
    const { base } = game.context.state;
    for (let slot = 0; slot < 30; slot++) base.stash.push({ item: 'toolbox', quantity: 1 });
    expect(moveToStash(game.context, 'bandage').ok).toBe(false);
    base.structures.push({ kind: 'storage', plotId: 0, condition: 100 });
    expect(stashCapacity(game.context)).toBe(60);
    expect(moveToStash(game.context, 'bandage').ok).toBe(true);
  });
});

describe('crafting', () => {
  const availability = (game: TestGame, id: string) => availableRecipes(game.context).find(({ recipe }) => recipe.id === id)!;

  it('turns materials into something better, anywhere', () => {
    const game = createTestGame();
    expect(craft(game.context, 'bandage').ok).toBe(false);
    expect(availability(game, 'bandage').missing).toEqual(['Cloth 0/2']);
    carry(game, 'cloth', 2);
    expect(availability(game, 'bandage').canCraft).toBe(true);
    expect(craft(game.context, 'bandage')).toEqual({ ok: true });
    expect(carried(game, 'cloth')).toBe(0);
    expect(carried(game, 'bandage')).toBe(3);
    expect(eventsNamed(game, 'itemCrafted')).toEqual([{ item: 'bandage', quantity: 1 }]);
  });

  it('needs the station standing, and nearby', () => {
    const game = createTestGame();
    carry(game, 'scrap_metal', 1);
    placePlayer(game, 34, 42);
    expect(craft(game.context, 'nails').ok).toBe(false);
    game.context.state.base.structures.push({ kind: 'workbench', plotId: 0, condition: 100 });
    placePlayer(game, 5, 60);
    expect(craft(game.context, 'nails').ok).toBe(false);
    placePlayer(game, 34, 42);
    expect(craft(game.context, 'nails').ok).toBe(true);
    expect(carried(game, 'nails')).toBe(10);
  });

  it('needs the right tool but does not use it up', () => {
    const game = createTestGame('test', undefined, 'islander', 'drifter');
    carry(game, 'wire', 2);
    carry(game, 'scrap_metal', 1);
    expect(craft(game.context, 'lockpick_set').ok).toBe(false);
    carry(game, 'toolbox');
    expect(craft(game.context, 'lockpick_set').ok).toBe(true);
    expect(carried(game, 'toolbox')).toBe(1);
  });

  it('uses nothing up when there is no room for the result', () => {
    const game = createTestGame();
    const { player } = game.context.state;
    player.inventory = [{ item: 'cloth', quantity: 9 }];
    while (player.inventory.length < 20) player.inventory.push({ item: 'toolbox', quantity: 1 });
    expect(craft(game.context, 'bandage').ok).toBe(false);
    expect(carried(game, 'cloth')).toBe(9);
  });
});
