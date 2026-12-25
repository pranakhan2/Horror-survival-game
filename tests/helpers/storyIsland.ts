/**
 * A small hand-made island for the story tests: open grass with every landmark on
 * it, one of each device, and enough containers, notes and people for any quest.
 */
import { EventBus } from '../../src/core/events';
import { Rng } from '../../src/core/rng';
import type { GridPoint } from '../../src/core/grid';
import type { ItemStack } from '../../src/content/defs';
import type { DifficultyLevel } from '../../src/sim/difficulty';
import type { GameEventMap } from '../../src/sim/events';
import type { SimContext } from '../../src/sim/context';
import type { GameState, SurvivorState } from '../../src/sim/types';
import { createEmptyGameState } from '../../src/sim/gameplay/newGame';
import { spawnMonster } from '../../src/sim/gameplay/monsters';
import { storySystem } from '../../src/sim/story/index';
import { partOf } from '../../src/sim/story/scenes/sceneSlots';
import {
  Building, BuildingKind, ContainerKind, ContainerSpot, CurioLook, DeviceSpot, Interactable, IslandData, NoteSpot, Site, SiteKind, Terrain,
} from '../../src/world/types';

const SIZE = 100;
export const SAFE_DIGITS = '4817';
export const RUNE_ORDER = [2, 0, 4, 1, 3];

/** Every site with its place on the map; the index is the site id. */
const SITES: readonly [SiteKind, string, number, number][] = [
  ['ferry_dock', 'Kingsport Landing', 10, 50], ['village', 'Old Harbor', 25, 50], ['family_home', 'The Homestead', 50, 50],
  ['church', 'The Third Oath Chapel', 25, 30], ['cemetery', 'The Old Burying Ground', 30, 15], ['lighthouse', "Orne's Light", 90, 10],
  ['ritual_site', 'The Gate', 85, 50], ['standing_stones', 'The First Ring', 70, 25], ['radio_tower', 'The Signal Station', 70, 85],
  ['farm', 'Hoag Farm', 40, 80], ['marsh_shrine', 'The Low Shrine', 20, 85], ['shipwreck', 'Wreck of the Hetty', 90, 90],
];
/** One of each thing that a chapter may want to be there. */
const CURIO_LOOKS_THERE = ['machine', 'loose_boards', 'grandfather_clock', 'mirror', 'map_table', 'ship_bell', 'lever', 'portrait', 'altar_niche'] as const satisfies readonly CurioLook[];
const siteId = (kind: SiteKind): number => SITES.findIndex(([candidate]) => candidate === kind);

/** Builds the fixture; the seed changes only names, texts and people. */
export function makeStoryIsland(seed: string): IslandData {
  const cells = SIZE * SIZE;
  const island: IslandData = {
    seed, size: SIZE, name: 'Marrow Island',
    elevation: new Float32Array(cells).fill(1), terrain: new Uint8Array(cells).fill(Terrain.Grass),
    blocked: new Uint8Array(cells), opaque: new Uint8Array(cells),
    siteAt: new Int16Array(cells).fill(-1), buildingAt: new Int16Array(cells).fill(-1),
    sites: SITES.map(([kind, name, x, y], id): Site => ({ id, kind, name, centre: { x, y }, radius: 7, danger: 0.4 })),
    buildings: [], props: [], interactables: [], monsterSpawns: [], survivorSpawns: [],
    buildPlots: Array.from({ length: 11 }, (_, id) => ({ id, tile: { x: 40 + (id % 6) * 3, y: id < 6 ? 57 : 60 } })),
    landmarks: {
      ferryDock: 0, village: 1, familyHome: 2, church: 3, cemetery: 4, lighthouse: 5, ritualSite: 6, standingStones: 7, radioTower: 8,
    },
    familyHomeBuildingId: 0, playerStart: { x: 10, y: 50 }, ferryBerth: { x: 6, y: 50, rotation: 0 }, innerDoors: [], playerCar: { x: 10.5, y: 53.5, rotation: 0 }, runeOrder: [...RUNE_ORDER],
  };
  addBuilding(island, 'family_home', { x: 45, y: 46, w: 10, h: 9 }, siteId('family_home'));
  addBuilding(island, 'shop', { x: 20, y: 46, w: 6, h: 5 }, siteId('village'));
  addBuilding(island, 'barn', { x: 37, y: 76, w: 6, h: 5 }, siteId('farm'));
  furnish(island);
  for (const kind of ['village', 'village', 'farm', 'cemetery', 'radio_tower', 'shipwreck', 'church', 'lighthouse', 'marsh_shrine'] as const) {
    const site = island.sites[siteId(kind)]!;
    island.survivorSpawns.push({ tile: { x: site.centre.x + island.survivorSpawns.length - 3, y: site.centre.y + 5 }, siteId: site.id, buildingId: null });
  }
  return island;
}

function addBuilding(island: IslandData, kind: BuildingKind, footprint: Building['footprint'], site: number): void {
  const { x, y, w, h } = footprint;
  const door = { x: x + Math.floor(w / 2), y: y + h - 1 };
  const id = island.buildings.length;
  island.buildings.push({ id, siteId: site, kind, footprint, door, doorFacing: 'south', keyItem: null, styleSeed: 0, ruined: false });
  for (let ty = y; ty < y + h; ty++) {
    for (let tx = x; tx < x + w; tx++) {
      const index = ty * SIZE + tx;
      const wall = tx === x || ty === y || tx === x + w - 1 || ty === y + h - 1;
      island.buildingAt[index] = id;
      island.terrain[index] = Terrain.Floor;
      if (wall && !(tx === door.x && ty === door.y)) island.blocked[index] = 1;
    }
  }
}

type WithoutId<T> = T extends Interactable ? Omit<T, 'id' | 'rotation'> : never;

function furnish(island: IslandData): void {
  const add = (thing: WithoutId<Interactable>): number => {
    const id = island.interactables.length;
    island.interactables.push({ ...thing, id, rotation: 0 } as Interactable);
    island.blocked[thing.tile.y * SIZE + thing.tile.x] = 1;
    return id;
  };
  const at = (kind: SiteKind, dx: number, dy: number): GridPoint => {
    const { centre } = island.sites[siteId(kind)]!;
    return { x: centre.x + dx, y: centre.y + dy };
  };
  const container = (site: SiteKind, kind: ContainerKind, dx: number, dy: number, extra: Partial<ContainerSpot> = {}): number =>
    add({ type: 'container', kind, tile: at(site, dx, dy), siteId: siteId(site), buildingId: null, lootTable: 'junk', richness: 0.5, lock: null, guaranteed: [], ...extra });
  const device = (site: SiteKind, kind: DeviceSpot['kind'], dx: number, dy: number, glyph?: number): number =>
    add({ type: 'device', kind, tile: at(site, dx, dy), siteId: siteId(site), buildingId: null, glyph });
  const note = (site: SiteKind, theme: NoteSpot['theme'], dx: number, dy: number, revealsCodeFor: number | null = null): number =>
    add({ type: 'note', theme, tile: at(site, dx, dy), siteId: siteId(site), buildingId: null, revealsCodeFor });

  device('family_home', 'uncle_desk', -3, -2);
  device('lighthouse', 'generator', -2, 0);
  device('lighthouse', 'lighthouse_lamp', 2, 0);
  device('radio_tower', 'generator', -2, 0);
  device('radio_tower', 'radio_transmitter', 2, 0);
  device('ritual_site', 'ritual_altar', 0, 0);
  device('ferry_dock', 'ferry_ramp', -2, 0);
  device('cemetery', 'grave', 0, 0);
  device('marsh_shrine', 'shrine', 0, 0);
  RUNE_ORDER.map((_, glyph) => device('standing_stones', 'rune_stone', Math.round(Math.sin(glyph * 1.26) * 4), Math.round(-Math.cos(glyph * 1.26) * 4), glyph));

  const holding = (...guaranteed: ItemStack[]): Partial<ContainerSpot> => ({ guaranteed });
  for (const site of ['lighthouse', 'cemetery', 'shipwreck', 'marsh_shrine'] as const) container(site, 'chest', 3, 3, holding({ item: 'ritual_fragment', quantity: 1 }));
  for (const site of ['village', 'church', 'farm'] as const) container(site, 'crate', -5, -5, holding({ item: 'journal_page', quantity: 1 }));
  container('ferry_dock', 'crate', -4, 4, holding({ item: 'fuse', quantity: 2 }, { item: 'fuel_can', quantity: 2 }, { item: 'radio_part', quantity: 1 }));
  const barn = island.buildings[2]!;
  const shop = island.buildings[1]!;
  container('village', 'cupboard', -3, -1, { buildingId: shop.id, tile: { x: 22, y: 48 } });
  container('village', 'desk', -1, -1, { buildingId: shop.id, tile: { x: 24, y: 48 } });
  container('farm', 'cupboard', 0, 0, { buildingId: barn.id, tile: { x: 39, y: 78 } });
  for (let x = 47; x <= 52; x++) container('family_home', 'locker', 0, 0, { buildingId: 0, tile: { x, y: 47 } });
  container('village', 'medicine_cabinet', 4, 4, { lootTable: 'medical' });
  container('cemetery', 'corpse', -4, 3);
  container('shipwreck', 'corpse', -4, 0);
  container('shipwreck', 'washed_up_debris', -4, 3);
  container('lighthouse', 'crate', 4, 4);
  const safe = container('village', 'safe', 5, 0);
  const codeNote = note('village', 'villager', 5, 5, safe);
  (island.interactables[safe] as ContainerSpot).lock = { type: 'code', digits: SAFE_DIGITS, clueNoteId: codeNote };

  const curio = (site: SiteKind, look: CurioLook, dx: number, dy: number, extra: Partial<DeviceSpot> = {}): number =>
    add({ type: 'device', kind: 'curio', look, tile: at(site, dx, dy), siteId: siteId(site), buildingId: null, ...extra });
  for (const site of ['lighthouse', 'church', 'shipwreck', 'marsh_shrine'] as const) {
    CURIO_LOOKS_THERE.forEach((look, index) => curio(site, look, -5 + index, -6));
  }
  (['machine', 'writing_desk', 'loose_boards'] as const).forEach((look, index) => curio('family_home', look, 0, 0, { buildingId: 0, tile: { x: 47 + index * 2, y: 51 } }));
  (['machine', 'lever'] as const).forEach((look, index) => curio('radio_tower', look, index, -4));
  for (const site of ['village', 'farm', 'cemetery', 'standing_stones'] as const) {
    (['mirror', 'strongbox', 'gravestone', 'bookshelf', 'loose_boards'] as const).forEach((look, index) => curio(site, look, -6, -2 + index));
  }

  const themes: readonly NoteSpot['theme'][] = ['villager', 'cult', 'uncle', 'official', 'warning'];
  const papersAt: readonly SiteKind[] = ['church', 'farm', 'lighthouse', 'shipwreck', 'marsh_shrine', 'radio_tower'];
  for (let i = 0; i < 60; i++) note(papersAt[i % papersAt.length]!, themes[i % themes.length]!, -5 + Math.floor(i / 6), 6);
}

/** How many people live on the fixture island. */
export const FIXTURE_PEOPLE = 9;

export interface StoryGame {
  ctx: SimContext;
  state: GameState;
  /** Every card shown so far. */
  incidents: GameEventMap['incident'][];
  notes: GameEventMap['noteRead'][];
  logs: string[];
  /** How the scripted player gets past what waits at the end of a chapter; it fights unless told otherwise. */
  guardianWay?: 'spare';
}

/** A new game on the fixture island with the story attached. Defaults to the difficulty whose multipliers are all 1. */
export function startStoryGame(seed: string, difficulty: DifficultyLevel = 'islander'): StoryGame {
  return startStoryGameOn(makeStoryIsland(seed), seed, difficulty, stockWithMonsters);
}

function stockWithMonsters(ctx: SimContext): void {
  const { island } = ctx;
  for (const [kind, site] of [['fogwalker', 'village'], ['fogwalker', 'village'], ['fogwalker', 'cemetery'], ['gaunt_hound', 'cemetery'], ['gaunt_hound', 'cemetery'], ['gaunt_hound', 'cemetery']] as const) {
    const { centre, id } = island.sites[siteId(site)]!;
    spawnMonster(ctx, kind, { x: centre.x + 6, y: centre.y - 6 }, { siteId: id });
  }
  const { centre } = island.sites[siteId('ritual_site')]!;
  spawnMonster(ctx, 'unraveled', { x: centre.x + 4, y: centre.y }, { siteId: siteId('ritual_site') });
}

/** The same on any island, such as a generated one. */
export function startStoryGameOn(
  island: IslandData, seed: string, difficulty: DifficultyLevel = 'islander', addMonsters: (ctx: SimContext) => void = () => {},
): StoryGame {
  const state = createEmptyGameState(seed, island);
  state.difficulty = difficulty;
  state.fortifications = {};
  Object.assign(state.player, { background: 'reporter', level: 1, experience: 0, unspentPerkPoints: 0, perks: [] });
  const ctx: SimContext = { state, island, events: new EventBus<GameEventMap>(), rng: new Rng(`${seed}:play`) };
  addMonsters(ctx);
  storySystem.populate!(ctx);
  storySystem.attach!(ctx);
  const game: StoryGame = { ctx, state, incidents: [], notes: [], logs: [] };
  ctx.events.on('incident', (card) => game.incidents.push(card));
  ctx.events.on('noteRead', (read) => game.notes.push(read));
  ctx.events.on('log', ({ text }) => game.logs.push(text));
  return game;
}

/** Puts the player on a tile and announces the step. */
export function walkTo({ ctx, state }: StoryGame, tile: GridPoint): void {
  state.player.tile = { ...tile };
  ctx.events.emit('playerArrived', { tile });
}

export function goToSite(game: StoryGame, id: number): void {
  const { centre } = game.ctx.island.sites[id]!;
  walkTo(game, { x: centre.x + 1, y: centre.y + 1 });
}

export function enterHome(game: StoryGame): void {
  const { island } = game.ctx;
  const { x, y, w, h } = island.buildings[island.familyHomeBuildingId]!.footprint;
  walkTo(game, { x: x + Math.floor(w / 2), y: y + Math.floor(h / 2) });
  game.ctx.events.emit('buildingEntered', { buildingId: island.familyHomeBuildingId });
}

/** Arranges things as they are once the first evening is over: a house, and a fire in the yard to come home to. */
export function settleIn(game: StoryGame): void {
  enterHome(game);
  game.state.base.structures.push({ kind: 'campfire', plotId: 10, condition: 100 });
  game.state.flags['tutorial.firstFightOver'] = true;
}

/** Walks up to a device and uses it. */
export function useDevice(game: StoryGame, kind: DeviceSpot['kind'], accept: (device: DeviceSpot) => boolean = () => true): DeviceSpot {
  const found = game.ctx.island.interactables.find((i): i is DeviceSpot => i.type === 'device' && i.kind === kind && accept(i));
  if (!found) throw new Error(`No ${kind} on the fixture island`);
  walkTo(game, { x: found.tile.x + 1, y: found.tile.y });
  game.ctx.events.emit('interactableUsed', { interactableId: found.id });
  return found;
}

/** Uses a particular thing from beside it. */
export function useThing(game: StoryGame, interactableId: number): void {
  const { tile } = game.ctx.island.interactables[interactableId]!;
  walkTo(game, { x: tile.x + 1, y: tile.y });
  game.ctx.events.emit('interactableUsed', { interactableId });
}

/** Puts things in the pack as gameplay would. */
export function give({ ctx, state }: StoryGame, ...stacks: ItemStack[]): void {
  for (const { item, quantity } of stacks) {
    const held = state.player.inventory.find((stack) => stack.item === item);
    if (held) held.quantity += quantity;
    else state.player.inventory.push({ item, quantity });
    ctx.events.emit('itemAcquired', { item, quantity });
  }
}

/** Opens a container as gameplay would, and takes everything out of it. */
export function lootContainer(game: StoryGame, interactableId: number): void {
  const spot = game.ctx.island.interactables[interactableId];
  if (spot?.type !== 'container') throw new Error('Not a container');
  const progress = (game.state.interactables[interactableId] ??= {});
  if (!progress.opened) progress.contents = spot.guaranteed.map((stack) => ({ ...stack }));
  progress.opened = true;
  game.ctx.events.emit('containerOpened', { interactableId });
  const contents = progress.contents ?? [];
  progress.contents = [];
  give(game, ...contents);
}

/** Lets game time pass in small steps, announcing dawns and dusks as the gameplay clock does. */
export function passTime({ ctx, state }: StoryGame, minutes: number, step = 5): void {
  for (let passed = 0; passed < minutes; passed += step) {
    const before = state.clockMinutes;
    state.clockMinutes += step;
    const crossed = (minuteOfDay: number): boolean =>
      Math.floor((before - minuteOfDay) / 1440) < Math.floor((state.clockMinutes - minuteOfDay) / 1440);
    const day = Math.floor(state.clockMinutes / 1440) + 1;
    if (crossed(6 * 60)) ctx.events.emit('dayBegan', { day });
    if (crossed(20 * 60)) ctx.events.emit('nightFell', { day });
    storySystem.update!(ctx, step);
  }
}

/** Gives someone a bed at the house without the conversation. */
export function settleResident(game: StoryGame, survivor: SurvivorState): void {
  survivor.status = 'resident';
  survivor.toldTopics.push('greeted', 'lives-at-house');
  survivor.tile = { x: 50, y: 57 };
}

/** Everything written in this game that a player could read, for scanning. */
export function allWriting(game: StoryGame): string[] {
  const { state } = game;
  return [
    ...state.journal.flatMap((entry) => [entry.title, entry.text]),
    ...state.quests.flatMap((quest) => [quest.title, quest.description, ...quest.objectives.map((o) => o.description)]),
    ...state.survivors.flatMap((s) => [s.name, s.backstory]),
    ...game.incidents.flatMap((card) => [card.title, card.text]),
    ...game.notes.flatMap((read) => [read.title, read.text]),
    ...game.logs,
  ];
}

/** Lines that are empty or betray the machinery behind them. */
export function brokenLines(lines: readonly string[]): string[] {
  return lines.filter((line) => line.trim() === '' || /[{}]|undefined|NaN|\bnull\b|\[object| {2}/.test(line));
}

/** Somebody who was given no part in the island's story this time, and so has only their own affairs to talk of. */
export function someoneUncast({ ctx, state }: StoryGame): SurvivorState {
  return state.survivors.find((survivor) => partOf(ctx, survivor.id) === undefined)!;
}
