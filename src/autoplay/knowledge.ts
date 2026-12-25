/**
 * What the automated player may know. Everything he decides on is asked for here, so
 * that this file is the whole answer to "does he cheat?". He knows of a thing when he
 * has been near enough to see it, been told of it, or has it marked on his map.
 *
 * Where he knows more than a person would, the comment says "KNOWS MORE".
 */
import { ITEMS } from '../content/items';
import { GridPoint, NEIGHBOUR_STEPS, distance, inBounds, tileIndex } from '../core/grid';
import type { Game } from '../game/game';
import { findPlayerPath, hasPerk, playerWalkCost } from '../sim/gameplay';
import { countItem } from '../sim/inventory';
import type { SurvivorState } from '../sim/types';
import { Building, ContainerSpot, DeviceSpot, Interactable, NoteSpot, Site, Terrain } from '../world/types';
import type { PlayRecorder } from './recorder';

/** Tiles kept clear of the gate until there is a reason to go. Its air alone wears the mind away. */
const RITUAL_BERTH = 8;

export class Knowledge {
  /** Things that turned out to be out of reach. */
  private readonly unreachable = new Set<string>();

  constructor(private readonly game: Game, private readonly recorder: PlayRecorder) {}

  private get island() { return this.game.island; }
  private get state() { return this.game.state; }

  isExplored(tile: GridPoint): boolean {
    return this.state.explored[tileIndex(this.island.size, tile.x, tile.y)] === 1;
  }

  /** The place has a name on the map. */
  isOnMap(siteId: number): boolean {
    return this.state.discoveredSites.includes(siteId);
  }

  /** Out of doors, whatever has been in view; indoors, only what is in buildings he has been in. KNOWS MORE: he need not open every room to learn which hold anything. */
  hasSeen(thing: Interactable): boolean {
    return this.isExplored(thing.tile) && (thing.buildingId === null || this.recorder.buildingsEntered.has(thing.buildingId));
  }

  /**
   * Containers seen and not yet opened that he has some way into. KNOWS MORE: a piece of the
   * seal is left alone until the story sends him to it, where a person might try it sooner.
   */
  containersToSearch(): ContainerSpot[] {
    return this.island.interactables.filter((thing): thing is ContainerSpot => thing.type === 'container'
      && (!this.state.interactables[thing.id]?.opened || this.hasLeftSomethingIn(thing)) && this.hasSeen(thing) && this.canReach(`thing:${thing.id}`)
      && !this.isNearRitual(thing.tile) && this.canOpen(thing) && !this.isPieceOfTheSeal(thing));
  }

  /** Whether something the story needs was left lying in a box he has looked into, as when a fight broke out over it. */
  hasLeftSomethingIn(container: ContainerSpot): boolean {
    const progress = this.state.interactables[container.id];
    return progress?.opened === true && (progress.contents ?? []).some(({ item }) => ITEMS[item].category === 'key' || ITEMS[item].category === 'story');
  }

  notesToRead(): NoteSpot[] {
    return this.island.interactables.filter((thing): thing is NoteSpot => thing.type === 'note'
      && !this.state.interactables[thing.id]?.read && this.hasSeen(thing) && this.canReach(`thing:${thing.id}`)
      && !this.isNearRitual(thing.tile) && this.isBuildingOpenTo(thing.buildingId));
  }

  /** Buildings whose door he has seen but not been through, and which would open to him. */
  buildingsToEnter(): Building[] {
    return this.island.buildings.filter((building) => !this.recorder.buildingsEntered.has(building.id) && this.isExplored(building.door)
      && this.canReach(`building:${building.id}`) && this.isBuildingOpenTo(building.id) && !this.isNearRitual(building.door));
  }

  /** Places on the map that he has not stood in. */
  placesToVisit(): Site[] {
    return this.island.sites.filter((site) => this.isOnMap(site.id) && !this.recorder.sitesVisited.has(site.id)
      && site.id !== this.island.landmarks.ritualSite && this.canReach(`site:${site.id}`));
  }

  /**
   * People he has seen, or has been to the hiding place of. KNOWS MORE: once he has come to the
   * place where someone is hiding he goes straight to them, without trying each door.
   */
  isWhereaboutsKnown(survivor: SurvivorState): boolean {
    if (survivor.status === 'dead' || survivor.status === 'missing') return false;
    return survivor.status !== 'stranger' || this.recorder.sitesVisited.has(survivor.homeSiteId);
  }

  /** The digits of a lock, once he has read every paper that gives part of them. */
  lockCode(container: ContainerSpot): string | null {
    if (container.lock?.type !== 'code') return null;
    const { lock } = container;
    const papers = this.island.interactables.filter((thing) => thing.id === lock.clueNoteId || (thing.type === 'note' && thing.revealsCodeFor === container.id));
    return papers.length > 0 && papers.every((paper) => this.state.interactables[paper.id]?.read) ? lock.digits : null;
  }

  /** Whether a lock would give way to what he carries. */
  canOpen(container: ContainerSpot): boolean {
    if (!this.isBuildingOpenTo(container.buildingId)) return false;
    const { lock } = container;
    if (!lock || this.state.interactables[container.id]?.unlocked) return true;
    if (lock.type === 'code') return this.lockCode(container) !== null;
    if (lock.type === 'key') return this.carries(lock.item);
    return this.canBreakIn();
  }

  isBuildingOpenTo(buildingId: number | null): boolean {
    if (buildingId === null) return true;
    const building = this.island.buildings[buildingId]!;
    return building.keyItem === null || this.state.unlockedBuildings.includes(buildingId) || this.carries(building.keyItem) || this.canBreakIn();
  }

  private canBreakIn(): boolean {
    return hasPerk(this.state, 'locksmith') || this.carries('lockpick_set') || this.carries('crowbar');
  }

  private carries(item: Parameters<typeof countItem>[1]): boolean {
    return countItem(this.state.player.inventory, item) > 0;
  }

  private isPieceOfTheSeal(container: ContainerSpot): boolean {
    return container.guaranteed.some((stack) => stack.item === 'ritual_fragment');
  }

  /** Set once everywhere else has been searched: he will go through what lies about the gate as well. */
  daresTheGate = false;

  /** KNOWS MORE: he keeps clear of the gate from the first, where a person would find out what it does to him. */
  isNearRitual(tile: GridPoint): boolean {
    if (this.daresTheGate) return false;
    const site = this.island.sites[this.island.landmarks.ritualSite]!;
    return distance(tile, site.centre) <= site.radius + RITUAL_BERTH;
  }

  /** Curios he has seen and not laid a hand on. */
  curiosToLookAt(lookedAt: ReadonlySet<number>): DeviceSpot[] {
    return this.island.interactables.filter((thing): thing is DeviceSpot => thing.type === 'device' && thing.kind === 'curio'
      && !lookedAt.has(thing.id) && this.hasSeen(thing) && this.canReach(`thing:${thing.id}`)
      && !this.isNearRitual(thing.tile) && this.isBuildingOpenTo(thing.buildingId));
  }

  /** Open ground, or a room door he could open. */
  private canStandOn({ x, y }: GridPoint): boolean {
    return Number.isFinite(playerWalkCost(this.game.context, x, y));
  }

  /** Having found one thing shut in behind a door that will not open, leaves whatever is in there with it until some door does. */
  giveUpOnThing(id: number): void {
    this.giveUpOn(`thing:${id}`);
    const { buildingId } = this.island.interactables[id]!;
    if (buildingId === null) return;
    for (const other of this.island.interactables) {
      if (other.buildingId !== buildingId || !this.canReach(`thing:${other.id}`)) continue;
      if (!findPlayerPath(this.game.context, this.state.player.tile, other.tile, 1)) this.giveUpOn(`thing:${other.id}`);
    }
  }

  giveUpOn(key: string): void {
    this.unreachable.add(key);
  }

  canReach(key: string): boolean {
    return !this.unreachable.has(key);
  }

  /** After a new key or a new skill, doors that were shut are worth another look. */
  reconsider(): void {
    this.unreachable.clear();
  }

  /**
   * The nearest edge of what he has seen: along a road or path if there is one to follow,
   * otherwise over open ground. Null when there is nowhere left to go.
   */
  nearestUnknownGround(): GridPoint | null {
    const { size, terrain } = this.island;
    const start = this.state.player.tile;
    const visited = new Uint8Array(size * size);
    visited[tileIndex(size, start.x, start.y)] = 1;
    const queue: GridPoint[] = [start];
    let openGround: GridPoint | null = null;
    for (let head = 0; head < queue.length; head++) {
      const current = queue[head]!;
      if (this.bordersTheUnknown(current) && this.canReach(`ground:${current.x},${current.y}`) && !this.isNearRitual(current)) {
        const ground = terrain[tileIndex(size, current.x, current.y)];
        if (ground === Terrain.Road || ground === Terrain.Path) return current;
        openGround ??= current;
      }
      for (const step of NEIGHBOUR_STEPS.slice(0, 4)) {
        const next = { x: current.x + step.x, y: current.y + step.y };
        if (!inBounds(size, next.x, next.y)) continue;
        const index = tileIndex(size, next.x, next.y);
        if (visited[index] || !this.isExplored(next) || !this.canStandOn(next)) continue;
        visited[index] = 1;
        queue.push(next);
      }
    }
    return openGround;
  }

  private bordersTheUnknown(tile: GridPoint): boolean {
    return NEIGHBOUR_STEPS.slice(0, 4).some((step) => {
      const next = { x: tile.x + step.x, y: tile.y + step.y };
      return inBounds(this.island.size, next.x, next.y) && !this.isExplored(next) && this.canStandOn(next);
    });
  }
}
