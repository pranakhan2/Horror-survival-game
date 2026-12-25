/**
 * One game in progress: the island, its changing state, and the systems that run it.
 *
 * `Game` is the single object the presentation layer (renderer, UI, audio) talks to.
 * It owns the simulation context, advances the systems each frame, paces the
 * non-player turns of a fight so they can be watched, and translates the state into
 * what the renderer needs to draw.
 */
import type { BackgroundId } from '../content/ids';
import { EventBus } from '../core/events';
import type { GridPoint } from '../core/grid';
import { Rng, hashString } from '../core/rng';
import type { AnimationName, EntityView, SceneConditions } from '../render/api';
import type { SimContext, SimSystem } from '../sim/context';
import { DEFAULT_DIFFICULTY, DifficultyLevel } from '../sim/difficulty';
import type { GameEventMap } from '../sim/events';
import {
  createEmptyGameState, deserialiseGameState, gameplaySystem, isPlayerRunning, isPlayerTurn, playerLightRadius,
  serialiseGameState, stepCombat,
} from '../sim/gameplay';
import { omenSystem } from '../sim/omens';
import { buildingAtTile, minuteOfDay } from '../sim/queries';
import { FLAGS, storySystem } from '../sim/story';
import type { CombatantRef, GameState, Mover } from '../sim/types';
import type { IslandData } from '../world/types';
import { generateIsland } from '../worldgen';

/** Real seconds between successive actions of monsters and allies in a fight, so each can be seen. */
const SECONDS_PER_COMBAT_STEP = 0.4;
/** Longest stretch of time simulated in one frame; avoids a huge jump after the tab was in the background. */
const LONGEST_FRAME_SECONDS = 0.1;
/** How long one-shot animations keep overriding the walking/idle pose. */
const ATTACK_ANIMATION_SECONDS = 0.5;
const HURT_ANIMATION_SECONDS = 0.35;
/** How far outside the screen's reach creatures are still handed to the renderer, in tiles. */
const ENTITY_DRAW_DISTANCE = 45;

/** Fog thickness relative to normal (1). */
const FOG_SCALE_WITH_THE_LIGHT_LIT = 0.6;
const FOG_SCALE_IN_A_SURGE = 1.5;

/** Who the nephew was, when the player does not choose. */
const DEFAULT_BACKGROUND: BackgroundId = 'merchant_seaman';

/** Order matters: gameplay creates the player before the story reads it, and the omens hold off from whatever those two have just done. */
const SYSTEMS: readonly SimSystem[] = [gameplaySystem, storySystem, omenSystem];

/** The renderer's key for a combatant, matching `EntityView.key`. */
export function entityKey(combatant: CombatantRef): string {
  return combatant.type === 'player' ? 'player' : `${combatant.type}:${combatant.id}`;
}

export class Game {
  readonly events: EventBus<GameEventMap>;
  readonly context: SimContext;

  /** How many times over each frame is simulated: 1 is normal, 0 stands still. For debugging. */
  timeScale = 1;

  private secondsUntilCombatStep = 0;
  /** One-shot animations in progress, by entity key, with the game-clock second at which each ends. */
  private readonly oneShotAnimations = new Map<string, { animation: AnimationName; endsAt: number }>();
  private elapsedSeconds = 0;

  private constructor(island: IslandData, state: GameState) {
    this.events = new EventBus<GameEventMap>();
    this.context = { island, state, events: this.events, rng: new Rng(state.rngState) };
    this.events.on('attackResolved', (attack) => {
      this.playOneShot(entityKey(attack.attacker), 'attack', ATTACK_ANIMATION_SECONDS);
      if (attack.hit && !attack.killed) this.playOneShot(entityKey(attack.target), 'hurt', HURT_ANIMATION_SECONDS);
    });
  }

  /** Generates a fresh island from the seed and places the player, with his chosen past, on the dock. */
  static startNew(
    seed: string,
    difficulty: DifficultyLevel = DEFAULT_DIFFICULTY,
    background: BackgroundId = DEFAULT_BACKGROUND,
  ): Game {
    const island = generateIsland(seed);
    const state = createEmptyGameState(seed, island, difficulty, background);
    state.rngState = hashString(`${seed}/play`);
    const game = new Game(island, state);
    for (const system of SYSTEMS) system.populate?.(game.context);
    for (const system of SYSTEMS) system.attach?.(game.context);
    return game;
  }

  /** Rebuilds a saved game. The island is regenerated from the seed stored in the save. */
  static resume(savedJson: string): Game {
    const state = deserialiseGameState(savedJson);
    const game = new Game(generateIsland(state.seed), state);
    for (const system of SYSTEMS) system.attach?.(game.context);
    return game;
  }

  get state(): GameState { return this.context.state; }
  get island(): IslandData { return this.context.island; }
  get isOver(): boolean { return this.state.ending !== null; }

  /** The whole game as text, ready to store. */
  save(): string {
    this.state.rngState = this.context.rng.state;
    return serialiseGameState(this.state);
  }

  /** Advances the simulation by one frame of real time, or by several at once when time is sped up. */
  update(frameSeconds: number): void {
    const seconds = Math.min(frameSeconds, LONGEST_FRAME_SECONDS);
    const { playSeconds } = this.state;
    for (let step = 0; step < this.timeScale && !this.isOver; step++) this.advance(seconds);
    // The time played is the player's own, however fast the island's runs.
    if (this.timeScale > 1) this.state.playSeconds = playSeconds + seconds;
  }

  private advance(seconds: number): void {
    this.elapsedSeconds += seconds;
    for (const system of SYSTEMS) system.update?.(this.context, seconds);
    this.paceCombat(seconds);
  }

  /** Lets monsters and allies act one step at a time, with a pause between steps. */
  private paceCombat(seconds: number): void {
    if (!this.state.combat || isPlayerTurn(this.context)) {
      this.secondsUntilCombatStep = SECONDS_PER_COMBAT_STEP;
      return;
    }
    this.secondsUntilCombatStep -= seconds;
    if (this.secondsUntilCombatStep > 0) return;
    this.secondsUntilCombatStep = SECONDS_PER_COMBAT_STEP;
    stepCombat(this.context);
  }

  private playOneShot(key: string, animation: AnimationName, seconds: number): void {
    this.oneShotAnimations.set(key, { animation, endsAt: this.elapsedSeconds + seconds });
  }

  // -------------------------------------------------------------------------
  // What the renderer needs
  // -------------------------------------------------------------------------

  /** Where a walking creature is right now, between its tile and the next one on its path. */
  static positionOf(mover: Mover): { x: number; y: number } {
    const next: GridPoint | undefined = mover.path[0];
    const towardsX = next ? (next.x - mover.tile.x) * mover.progress : 0;
    const towardsY = next ? (next.y - mover.tile.y) * mover.progress : 0;
    return { x: mover.tile.x + 0.5 + towardsX, y: mover.tile.y + 0.5 + towardsY };
  }

  /** The player's pose: he runs only while he has something to run from and somewhere to go. */
  private playerAnimation(): AnimationName {
    const { player } = this.state;
    const animation = this.animationFor('player', player);
    return animation === 'walk' && isPlayerRunning(this.context) ? 'run' : animation;
  }

  private animationFor(key: string, mover: Mover, resting: AnimationName = 'idle'): AnimationName {
    const oneShot = this.oneShotAnimations.get(key);
    if (oneShot && oneShot.endsAt > this.elapsedSeconds) return oneShot.animation;
    return mover.path.length > 0 ? 'walk' : resting;
  }

  /** Every creature near the player, described for drawing. */
  entityViews(): EntityView[] {
    const { player, monsters, survivors } = this.state;
    const isNear = (mover: Mover): boolean =>
      Math.abs(mover.tile.x - player.tile.x) <= ENTITY_DRAW_DISTANCE &&
      Math.abs(mover.tile.y - player.tile.y) <= ENTITY_DRAW_DISTANCE;

    const views: EntityView[] = [{
      key: 'player',
      model: { type: 'player' },
      ...Game.positionOf(player),
      facing: player.facing,
      animation: this.playerAnimation(),
      carriesLight: playerLightRadius(this.state) > 0,
      ghostly: false,
    }];

    for (const monster of monsters) {
      if (!isNear(monster)) continue;
      const key = `monster:${monster.id}`;
      const animation: AnimationName =
        monster.mood === 'dead' ? 'die' : this.animationFor(key, monster, monster.mood === 'dormant' ? 'dormant' : 'idle');
      views.push({
        key,
        model: { type: 'monster', kind: monster.kind },
        ...Game.positionOf(monster),
        facing: monster.facing,
        animation,
        carriesLight: false,
        ghostly: monster.isHallucination,
      });
    }

    for (const survivor of survivors) {
      if (survivor.status === 'missing' || !isNear(survivor)) continue;
      const key = `survivor:${survivor.id}`;
      views.push({
        key,
        model: { type: 'survivor', appearanceSeed: survivor.appearanceSeed },
        ...Game.positionOf(survivor),
        facing: survivor.facing,
        animation: survivor.status === 'dead' ? 'die' : this.animationFor(key, survivor),
        carriesLight: false,
        ghostly: false,
      });
    }
    return views;
  }

  /** How thick the fog is just now: thinner once the lighthouse is lit, thicker while a fog surge lasts. */
  private fogDensityScale(): number {
    const { flags, clockMinutes } = this.state;
    const surging = Number(flags[FLAGS.fogSurgeUntil] ?? 0) > clockMinutes;
    if (surging) return FOG_SCALE_IN_A_SURGE;
    return flags[FLAGS.lighthouseLit] === true ? FOG_SCALE_WITH_THE_LIGHT_LIT : 1;
  }

  /** The time, mood and place that colour the scene. */
  sceneConditions(): SceneConditions {
    const { player } = this.state;
    const buildingId = buildingAtTile(this.island, player.tile);
    return {
      hourOfDay: minuteOfDay(this.state) / 60,
      sanity: player.sanity / player.maxSanity,
      playerLightRadius: playerLightRadius(this.state),
      insideBuildingId: buildingId >= 0 ? buildingId : null,
      inCombat: this.state.combat !== null,
      fogDensityScale: this.fogDensityScale(),
    };
  }
}
