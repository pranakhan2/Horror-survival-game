/** Whether a thing lies where its site is shown on the map: the rule that quest marks depend on. */
import { GridPoint, distance } from '../core/grid';
import type { Site } from './types';

/** Tiles beyond a site's radius where a searcher who has gone to the mark would still look. */
export const SITE_SEARCH_MARGIN = 3;

/**
 * True when someone sent to a thing's site would find it there. Things beside the road
 * belong to whichever site is nearest, which can be a long way off; nothing that a quest
 * sends the player to look for may be one of those.
 */
export function liesInItsSite(sites: readonly Site[], thing: { siteId: number; tile: GridPoint }): boolean {
  const site = sites[thing.siteId];
  return site !== undefined && distance(thing.tile, site.centre) <= site.radius + SITE_SEARCH_MARGIN;
}
