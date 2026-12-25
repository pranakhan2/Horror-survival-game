/**
 * Connects a game to the audio director: creates the director for the game's
 * events and works out, each frame, what the player's surroundings should sound like.
 */
import { AudioConditions, AudioDirector, Bearing, TerrainUnderfoot, createAudioDirector } from '../audio';
import { MONSTER_KINDS, MonsterKind } from '../content/ids';
import { MONSTERS } from '../content/monsters';
import { type GridPoint, distance, tileIndex } from '../core/grid';
import { isShelterSecure } from '../sim/gameplay';
import { walkMood } from '../sim/omens';
import { buildingAtTile, minuteOfDay } from '../sim/queries';
import type { CombatantRef, GameState, MonsterState, Mover } from '../sim/types';
import { IslandData, Terrain } from '../world/types';
import { Game } from './game';

/** Beyond this many tiles from open water the sea can no longer be heard. */
const SEA_HEARING_DISTANCE = 14;
/** Beyond this many tiles the ritual site's presence fades from the sound. */
const RITUAL_HEARING_DISTANCE = 22;

/** The view's angle before the player turns it, in radians: from the south-east, as in src/render/view/cameraRig.ts. */
const USUAL_CAMERA_YAW = Math.PI / 4;
/** Sounds this far to one side of the player, in tiles, are as far over as they go; never wholly in one ear. */
const TILES_TO_WIDEST_PAN = 11;
const WIDEST_PAN = 0.85;

/** A hunter further off than this, in tiles, is not yet felt. */
const STALKED_DISTANCE = 20;

/**
 * How the music judges a fight, 0 (in hand) to 1 (desperate): what is there, how hurt
 * the player is, and how long it has gone on.
 */
const INTENSITY = { atStart: 0.12, fromEnemies: 0.45, fromInjury: 0.4, perRound: 0.02, mostFromRounds: 0.16 };
/** Combined strength of enemies that counts as overwhelming: about four of the changed. */
const OVERWHELMING_STRENGTH = 300;

/** A rough measure of how much each creature is to be feared: how much it takes, and how hard it hits. */
const STRENGTH = Object.fromEntries(MONSTER_KINDS.map((kind) => {
  const { maxHealth, attacks } = MONSTERS[kind];
  const worstBlow = Math.max(...attacks.map((attack) => attack.maxDamage + attack.sanityDamage));
  return [kind, maxHealth + worstBlow * 2];
})) as Record<MonsterKind, number>;

const SOUND_OF_TERRAIN: Record<Terrain, TerrainUnderfoot> = {
  [Terrain.DeepWater]: 'marsh',
  [Terrain.ShallowWater]: 'marsh',
  [Terrain.Beach]: 'sand',
  [Terrain.Grass]: 'grass',
  [Terrain.Forest]: 'wood',
  [Terrain.Marsh]: 'marsh',
  [Terrain.Rock]: 'stone',
  [Terrain.Cliff]: 'stone',
  [Terrain.Road]: 'road',
  [Terrain.Path]: 'road',
  [Terrain.Farmland]: 'grass',
  [Terrain.Planks]: 'floor',
  [Terrain.Floor]: 'floor',
  [Terrain.Pavement]: 'stone',
};

/**
 * For every tile, how many tiles away the nearest sea is (capped at the hearing
 * distance). Computed once per island with a breadth-first sweep from the water.
 */
function measureDistanceToSea(island: IslandData): Uint8Array {
  const { size, terrain } = island;
  const distanceToSea = new Uint8Array(size * size).fill(SEA_HEARING_DISTANCE);
  let frontier: number[] = [];
  for (let index = 0; index < terrain.length; index++) {
    if (terrain[index] === Terrain.DeepWater || terrain[index] === Terrain.ShallowWater) {
      distanceToSea[index] = 0;
      frontier.push(index);
    }
  }
  for (let steps = 1; steps < SEA_HEARING_DISTANCE && frontier.length > 0; steps++) {
    const next: number[] = [];
    for (const index of frontier) {
      const x = index % size;
      const y = (index - x) / size;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const neighbour = tileIndex(size, nx, ny);
        if (distanceToSea[neighbour]! <= steps) continue;
        distanceToSea[neighbour] = steps;
        next.push(neighbour);
      }
    }
    frontier = next;
  }
  return distanceToSea;
}

function isLivingMonster(monster: MonsterState): boolean {
  return monster.mood !== 'dead' && monster.health > 0;
}

/**
 * Writes who is hunting or fighting the player, and how badly it is going, into the
 * conditions. Runs every frame, so it uses plain loops and creates nothing.
 */
function assessDanger(state: GameState, conditions: AudioConditions): void {
  const { player, combat, monsters } = state;
  let totalStrength = 0;
  let greatestStrength = 0;
  let stalked = false;
  let threatKind: MonsterKind | null = null;
  for (const monster of monsters) {
    if (!isLivingMonster(monster)) continue;
    const isThreat = combat
      ? isFighting(combat.order, monster.id)
      : !monster.isHallucination && monster.mood === 'stalking' && distance(player.tile, monster.tile) <= STALKED_DISTANCE;
    if (!isThreat) continue;
    stalked ||= combat === null;
    const strength = STRENGTH[monster.kind];
    totalStrength += strength;
    if (strength <= greatestStrength) continue;
    greatestStrength = strength;
    threatKind = monster.kind;
  }
  conditions.stalked = stalked;
  conditions.threatKind = threatKind;
  conditions.combatIntensity = combat === null ? 0 : Math.min(1, INTENSITY.atStart
    + INTENSITY.fromEnemies * Math.min(1, totalStrength / OVERWHELMING_STRENGTH)
    + INTENSITY.fromInjury * (1 - player.health / player.maxHealth)
    + Math.min(INTENSITY.mostFromRounds, INTENSITY.perRound * combat.round));
}

function isFighting(order: readonly CombatantRef[], monsterId: number): boolean {
  for (const combatant of order) {
    if (combatant.type === 'monster' && combatant.id === monsterId) return true;
  }
  return false;
}

/** Where a tile is heard from: left or right as the screen shows it, whichever way the camera has been turned. */
export function bearingFrom(listener: Mover, tile: GridPoint, cameraQuarterTurns: number): Bearing {
  const { x, y } = Game.positionOf(listener);
  const east = tile.x + 0.5 - x;
  const south = tile.y + 0.5 - y;
  // Seen from above, a clockwise turn of the camera decreases its yaw.
  const yaw = USUAL_CAMERA_YAW - cameraQuarterTurns * (Math.PI / 2);
  const rightward = east * Math.cos(yaw) - south * Math.sin(yaw);
  return { pan: Math.max(-WIDEST_PAN, Math.min(WIDEST_PAN, rightward / TILES_TO_WIDEST_PAN)), distanceTiles: Math.hypot(east, south) };
}

export interface GameAudio {
  director: AudioDirector;
  /** Call once per frame, before the simulation advances, so footsteps use the ground the player is on. */
  update(deltaSeconds: number): void;
}

/** @param cameraQuarterTurns how far the view has been turned from its usual angle, clockwise, so that left and right are those of the screen */
export function createGameAudio(game: Game, cameraQuarterTurns: () => number = () => 0): GameAudio {
  const { island } = game;
  const distanceToSea = measureDistanceToSea(island);
  const ritualCentre = island.sites[island.landmarks.ritualSite]!.centre;

  const director = createAudioDirector(game.events, {
    deviceKind: (interactableId) => {
      const interactable = island.interactables[interactableId];
      return interactable?.type === 'device' ? interactable.kind : null;
    },
    bearingOf: (tile) => bearingFrom(game.state.player, tile, cameraQuarterTurns()),
    siteKind: (siteId) => island.sites[siteId]?.kind,
  });

  /** One object, rewritten each frame. */
  const conditions: AudioConditions = {
    hourOfDay: 12, sanity: 1, inCombat: false, indoors: false, nearSea: 0, nearRitualSite: 0, moving: false, terrainUnderfoot: 'grass',
    stalked: false, combatIntensity: 0, threatKind: null, siteKind: null, atHomeBase: false, inShelter: false,
    dread: 0, hushed: false,
  };

  const readConditions = (): void => {
    const { player, combat, base } = game.state;
    const here = tileIndex(island.size, player.tile.x, player.tile.y);
    const buildingId = buildingAtTile(island, player.tile);
    const siteId = island.siteAt[here] ?? -1;
    conditions.hourOfDay = minuteOfDay(game.state) / 60;
    conditions.sanity = player.sanity / player.maxSanity;
    conditions.inCombat = combat !== null;
    conditions.indoors = buildingId >= 0;
    conditions.nearSea = 1 - distanceToSea[here]! / SEA_HEARING_DISTANCE;
    conditions.nearRitualSite = Math.max(0, 1 - distance(player.tile, ritualCentre) / RITUAL_HEARING_DISTANCE);
    conditions.moving = player.path.length > 0;
    conditions.terrainUnderfoot = SOUND_OF_TERRAIN[island.terrain[here] as Terrain];
    conditions.siteKind = siteId >= 0 ? island.sites[siteId]?.kind ?? null : null;
    conditions.atHomeBase = base.established && buildingId === island.familyHomeBuildingId;
    conditions.inShelter = isShelterSecure(game.context);
    const { dread, hush } = walkMood(game.context);
    conditions.dread = dread;
    conditions.hushed = hush;
    assessDanger(game.state, conditions);
  };

  return {
    director,
    update: (deltaSeconds) => {
      readConditions();
      director.update(conditions, deltaSeconds);
    },
  };
}
