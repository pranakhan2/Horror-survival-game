/**
 * What taps and keys mean while exploring: walk there, use that, talk to them,
 * go for it. Also draws the route and carries out "walk up to someone, then speak".
 */
import { NEIGHBOUR_STEPS, type GridPoint, distance } from '../core/grid';
import { Game } from '../game/game';
import type { PickResult } from '../render/api';
import { engageMonster, interactWith, playerWalkCost, setPlayerDestination, stopPlayer } from '../sim/gameplay';
import { findMonster, findSurvivor } from '../sim/queries';
import type { ActionResult } from '../sim/gameplay';
import type { Stage } from './stage';

/** How close the player comes before speaking, in tiles. */
const TALKING_DISTANCE = 1.6;
/** Times the route is renewed when the other person has wandered off. */
const MOST_REROUTES = 6;
/** Steering keys lead the player by this many tiles, so he walks without pausing at each. */
const STEERING_LEAD = 2;

/** Which way the player is being steered on screen: right and down are positive. */
export interface Steering { x: number; y: number }

export interface ExplorerOptions {
  game: Game;
  stage: Stage;
  /** Shows a refusal; returns whether the intent succeeded. */
  attempt: (result: ActionResult) => boolean;
  startConversation: (survivorId: number) => void;
}

export class Explorer {
  private approach: { survivorId: number; reroutesLeft: number } | null = null;
  private shownRoute = '';

  constructor(private readonly options: ExplorerOptions) {}

  /** Acts on whatever was tapped. */
  tap(picked: PickResult): void {
    if (!picked) return;
    const { game, attempt } = this.options;
    this.approach = null;
    if (picked.type === 'interactable') attempt(interactWith(game.context, picked.id));
    else if (picked.type === 'tile') this.walkTo(picked.tile);
    else this.tapCreature(picked.key, picked.tile);
  }

  walkTo(tile: GridPoint): void {
    this.approach = null;
    this.options.attempt(setPlayerDestination(this.options.game.context, tile));
  }

  /** Walks a step or two in a direction on the screen, whichever way the camera is turned. */
  steer(direction: Steering): void {
    const { game, stage } = this.options;
    const { player } = game.state;
    if (game.state.combat || player.path.length > 1) return;
    const from = stage.view.project(player.tile.x + 0.5, player.tile.y + 0.5);
    const alignment = (step: GridPoint): number => {
      const to = stage.view.project(player.tile.x + 0.5 + step.x, player.tile.y + 0.5 + step.y);
      const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
      return ((to.x - from.x) * direction.x + (to.y - from.y) * direction.y) / length;
    };
    const best = [...NEIGHBOUR_STEPS].sort((a, b) => alignment(b) - alignment(a))[0]!;
    this.approach = null;
    for (let lead = STEERING_LEAD; lead > 0; lead--) {
      const tile = { x: player.tile.x + best.x * lead, y: player.tile.y + best.y * lead };
      // Refusals are not announced: a held key would repeat them endlessly.
      if (playerWalkCost(game.context, tile.x, tile.y) < Infinity && setPlayerDestination(game.context, tile).ok) return;
    }
  }

  /** Call every frame. */
  update(): void {
    this.continueApproach();
    this.showRoute();
  }

  private tapCreature(key: string, tile: GridPoint): void {
    const { game, attempt } = this.options;
    const [type, id] = key.split(':');
    const monster = type === 'monster' ? findMonster(game.state, Number(id)) : undefined;
    const survivor = type === 'survivor' ? findSurvivor(game.state, Number(id)) : undefined;
    if (monster && monster.mood !== 'dead') attempt(engageMonster(game.context, monster.id));
    else if (survivor && survivor.status !== 'dead') this.approach = { survivorId: survivor.id, reroutesLeft: MOST_REROUTES };
    else if (key !== 'player') this.walkTo(tile);
  }

  private continueApproach(): void {
    const { game, attempt, startConversation } = this.options;
    if (!this.approach) return;
    const survivor = findSurvivor(game.state, this.approach.survivorId);
    if (!survivor || survivor.status === 'dead' || game.state.combat) {
      this.approach = null;
      return;
    }
    if (distance(Game.positionOf(game.state.player), Game.positionOf(survivor)) <= TALKING_DISTANCE) {
      this.approach = null;
      stopPlayer(game.context);
      startConversation(survivor.id);
      return;
    }
    if (game.state.player.path.length > 0) return;
    if (this.approach.reroutesLeft-- <= 0 || !attempt(setPlayerDestination(game.context, survivor.tile))) this.approach = null;
  }

  private showRoute(): void {
    const { game, stage } = this.options;
    if (game.state.combat) {
      this.shownRoute = '';
      return;
    }
    const { tile, path } = game.state.player;
    const route = path.length > 1 ? [tile, ...path] : [];
    const signature = route.map(({ x, y }) => `${x},${y}`).join(' ');
    if (signature === this.shownRoute) return;
    this.shownRoute = signature;
    stage.view.setHighlights({ path: route });
  }
}
