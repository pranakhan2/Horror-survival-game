/**
 * What the player learns by being somewhere: explored tiles, named sites, and
 * which building they have stepped into.
 */
import { GridPoint, distance, inBounds, tileIndex } from '../../core/grid';
import type { SimContext } from '../context';
import { buildingAtTile } from '../queries';
import { EXPLORE_RADIUS } from '../types';

/** Everything that follows from the player standing on a new tile. Used in exploration and combat alike. */
export function onPlayerSteppedFrom(context: SimContext, previous: GridPoint): void {
  const { tile } = context.state.player;
  context.events.emit('playerArrived', { tile: { ...tile } });
  revealAround(context, tile);
  discoverNearbySites(context);
  announceBuildingChange(context, previous, tile);
}

/** Marks tiles within sight of `centre` as explored on the map. */
export function revealAround(context: SimContext, centre: GridPoint): void {
  const { island, state } = context;
  for (let dy = -EXPLORE_RADIUS; dy <= EXPLORE_RADIUS; dy++) {
    for (let dx = -EXPLORE_RADIUS; dx <= EXPLORE_RADIUS; dx++) {
      const x = centre.x + dx;
      const y = centre.y + dy;
      if (dx * dx + dy * dy > EXPLORE_RADIUS * EXPLORE_RADIUS || !inBounds(island.size, x, y)) continue;
      state.explored[tileIndex(island.size, x, y)] = 1;
    }
  }
}

/** Names any site the player has come within, once each. */
export function discoverNearbySites(context: SimContext): void {
  const { state, island, events } = context;
  for (const site of island.sites) {
    if (state.discoveredSites.includes(site.id)) continue;
    if (distance(state.player.tile, site.centre) > site.radius) continue;
    state.discoveredSites.push(site.id);
    events.emit('log', { text: `You have come to ${site.name}.`, tone: 'story' });
    events.emit('siteDiscovered', { siteId: site.id });
  }
}

function announceBuildingChange(context: SimContext, from: GridPoint, to: GridPoint): void {
  const left = buildingAtTile(context.island, from);
  const entered = buildingAtTile(context.island, to);
  if (left === entered) return;
  if (left >= 0) context.events.emit('buildingLeft', { buildingId: left });
  if (entered >= 0) context.events.emit('buildingEntered', { buildingId: entered });
}
