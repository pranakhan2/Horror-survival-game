/**
 * Questions about where things are: sites, directions, the family home, and tiles
 * and containers a story can safely use.
 */
import { GridPoint, chebyshevDistance, distance, rectCentre, rectContains, sameTile, tileIndex } from '../../core/grid';
import type { Rng } from '../../core/rng';
import type { Building, ContainerSpot, DeviceSpot, Site } from '../../world/types';
import type { SimContext } from '../context';
import { isWalkable, nearestFreeTile, occupantOf } from '../queries';
import { flagFor } from './flags';
import { AT_BASE_RADIUS } from './tuning';

/** Tiles beyond a site's radius that still count as being there. */
const SITE_MARGIN = 1;
const COMPASS = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'] as const;

export function siteById(ctx: SimContext, siteId: number): Site {
  const site = ctx.island.sites[siteId];
  if (!site) throw new Error(`No site with id ${siteId}`);
  return site;
}

export function isAtSite(ctx: SimContext, siteId: number, tile: GridPoint = ctx.state.player.tile): boolean {
  const site = siteById(ctx, siteId);
  return ctx.island.siteAt[tileIndex(ctx.island.size, tile.x, tile.y)] === siteId
    || distance(tile, site.centre) <= site.radius + SITE_MARGIN;
}

/** The compass word for the way from one tile to another (north is up the map). */
export function compassDirection(from: GridPoint, to: GridPoint): string {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  return COMPASS[(Math.round(angle / (Math.PI / 4)) + 8) % 8]!;
}

/** "a short walk south": how someone standing at `from` would put it. */
export function whereabouts(from: GridPoint, to: GridPoint): string {
  const tiles = distance(from, to);
  if (tiles < 8) return 'right here';
  const direction = compassDirection(from, to);
  if (tiles < 40) return `a short walk ${direction}`;
  if (tiles < 90) return `some way ${direction}`;
  if (tiles < 150) return `a long walk ${direction}`;
  return `right across the island to the ${direction}`;
}

export function familyHome(ctx: SimContext): Building {
  return ctx.island.buildings[ctx.island.familyHomeBuildingId]!;
}

export function distanceFromHome(ctx: SimContext, tile: GridPoint): number {
  return distance(tile, rectCentre(familyHome(ctx).footprint));
}

export function isInsideHome(ctx: SimContext, tile: GridPoint): boolean {
  return rectContains(familyHome(ctx).footprint, tile.x, tile.y);
}

export function isPlayerAtBase(ctx: SimContext): boolean {
  return distanceFromHome(ctx, ctx.state.player.tile) <= AT_BASE_RADIUS;
}

/** The player is close enough to use a thing. */
export function isWithinReach(ctx: SimContext, tile: GridPoint, reach: number): boolean {
  return chebyshevDistance(ctx.state.player.tile, tile) <= reach;
}

export function devicesOfKind(ctx: SimContext, kind: DeviceSpot['kind']): DeviceSpot[] {
  return ctx.island.interactables.filter((i): i is DeviceSpot => i.type === 'device' && i.kind === kind);
}

export function deviceById(ctx: SimContext, interactableId: number): DeviceSpot | null {
  const found = ctx.island.interactables[interactableId];
  return found?.type === 'device' ? found : null;
}

export function allContainers(ctx: SimContext): ContainerSpot[] {
  return ctx.island.interactables.filter((i): i is ContainerSpot => i.type === 'container');
}

/** Whether a door bars the way into the building a thing stands in. */
export function isBehindLockedDoor(ctx: SimContext, buildingId: number | null): boolean {
  if (buildingId === null) return false;
  return ctx.island.buildings[buildingId]!.keyItem !== null && !ctx.state.unlockedBuildings.includes(buildingId);
}

/** A container the player can certainly get into, that is unsearched and that no other story is using. */
export function isFreeToUse(ctx: SimContext, container: ContainerSpot): boolean {
  return container.lock === null
    && !isBehindLockedDoor(ctx, container.buildingId)
    && !ctx.state.interactables[container.id]?.opened
    && ctx.state.flags[flagFor.stowed(container.id)] === undefined
    && !container.guaranteed.some((stack) => stack.item === 'ritual_fragment');
}

export function freeContainers(ctx: SimContext, accept: (container: ContainerSpot) => boolean = () => true): ContainerSpot[] {
  return allContainers(ctx).filter((container) => isFreeToUse(ctx, container) && accept(container));
}

/** A free tile to stand someone on near a site's centre. */
export function standingTileAt(ctx: SimContext, siteId: number): GridPoint | null {
  const site = siteById(ctx, siteId);
  return nearestFreeTile(ctx, site.centre, Math.max(4, Math.min(10, Math.ceil(site.radius))));
}

/** A free outdoor tile between two distances of a point that also passes `accept`, or null. */
export function randomTileAround(
  ctx: SimContext, rng: Rng, centre: GridPoint, range: { min: number; max: number },
  accept: (tile: GridPoint) => boolean = () => true,
): GridPoint | null {
  const attempts = 60;
  for (let attempt = 0; attempt < attempts; attempt++) {
    const angle = rng.range(0, Math.PI * 2);
    const radius = rng.range(range.min, range.max);
    const tile = { x: Math.round(centre.x + Math.cos(angle) * radius), y: Math.round(centre.y + Math.sin(angle) * radius) };
    if (isOpenGround(ctx, tile) && accept(tile)) return tile;
  }
  return null;
}

function isOpenGround(ctx: SimContext, tile: GridPoint): boolean {
  return isWalkable(ctx, tile.x, tile.y)
    && ctx.island.buildingAt[tileIndex(ctx.island.size, tile.x, tile.y)]! < 0
    && !occupantOf(ctx.state, tile)
    && !sameTile(tile, ctx.state.player.tile);
}
