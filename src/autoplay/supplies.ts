/**
 * Getting hold of things: from the house, by making them, or by searching the island.
 * Each function takes one step towards what is wanted and says whether there was one
 * to take; the player decides afresh after every step.
 */
import type { ItemStack } from '../content/defs';
import type { ItemId, StructureKind } from '../content/ids';
import { RECIPES } from '../content/recipes';
import { ITEMS } from '../content/items';
import { distance, inBounds } from '../core/grid';
import { craft, isPlayerHome, takeFromStash } from '../sim/gameplay';
import { baseSummary, buildOptions, buildStructure } from '../sim/story';
import type { Building, ContainerSpot, DeviceSpot, NoteSpot, Site } from '../world/types';
import { lookAtCurio } from './curios';
import { AutoPlayer, openContainer, use, walkTo } from './hands';
import { goHome, lightenPack, putThingsAway } from './survival';

/** A walk to somewhere unseen has to be this much shorter than one to a known box to be preferred (tiles). */
const UNSEEN_PENALTY = 12;
/** Raw materials bought dearly with others are only made when those are not needed themselves. */
const WORTH_MAKING: readonly ItemId[] = ['salt_ward', 'rope', 'nails', 'fuse', 'lockpick_set', 'molotov', 'bandage', 'herbal_poultice', 'batteries', 'torch'];

/** Notes what is wanting, for the report on shortages. */
function beShortOf(player: AutoPlayer, item: ItemId): void {
  const name = ITEMS[item].name.toLowerCase();
  player.recorder.setWaitingFor(name);
  player.lastShortage = item;
  player.shortages.set(name, (player.shortages.get(name) ?? 0) + 1);
}

/** Takes one step towards carrying `count` of something. True when a step was taken or none is needed. */
export function getIntoPack(player: AutoPlayer, item: ItemId, count: number, likelySiteId: number | null = null): boolean {
  if (player.inPack(item) >= count) return true;
  if (player.owned(item) >= count) return fetchFromStash(player, item, count - player.inPack(item));
  return obtain(player, item, count, likelySiteId);
}

/** Takes one step towards owning `count` of something, in the pack or at the house. */
export function obtain(player: AutoPlayer, item: ItemId, count: number, likelySiteId: number | null = null): boolean {
  if (player.owned(item) >= count) return true;
  player.intention = `looking for ${ITEMS[item].name.toLowerCase()} (${player.owned(item)}/${count})`;
  if (makeOne(player, item)) return true;
  beShortOf(player, item);
  const found = searchFor(player, likelySiteId);
  player.recorder.setWaitingFor(null);
  return found;
}

export function fetchFromStash(player: AutoPlayer, item: ItemId, quantity: number): boolean {
  if (!goHome(player)) return false;
  putThingsAway(player, [item]);
  if (!player.attempt(`take ${item} from the stash`, takeFromStash(player.ctx, item, quantity))) return false;
  player.chargeMenu(player.time.secondsPerInventoryAction);
  return true;
}

/** Makes one, at the house, if everything for it is to hand. */
export function makeOne(player: AutoPlayer, item: ItemId): boolean {
  if (!WORTH_MAKING.includes(item)) return false;
  const recipe = RECIPES.find((candidate) => candidate.output.item === item);
  if (!recipe) return false;
  const needed: ItemStack[] = [...recipe.inputs, ...(recipe.tool ? [{ item: recipe.tool, quantity: 1 }] : [])];
  if (needed.some((stack) => player.owned(stack.item) < stack.quantity)) return false;
  if (recipe.station && !player.state.base.structures.some((structure) => structure.kind === recipe.station)) return false;
  const isAllInPack = needed.every((stack) => player.inPack(stack.item) >= stack.quantity);
  if (recipe.station || !isAllInPack) {
    if (!goHome(player)) return false;
    putThingsAway(player, needed.map((stack) => stack.item));
    for (const stack of needed) {
      const short = stack.quantity - player.inPack(stack.item);
      if (short > 0 && !player.attempt(`take ${stack.item} from the stash`, takeFromStash(player.ctx, stack.item, short))) return false;
      if (short > 0) player.chargeMenu(player.time.secondsPerInventoryAction);
    }
  }
  return player.attempt(`make a ${item}`, craft(player.ctx, recipe.id));
}

// ---------------------------------------------------------------------------
// Searching
// ---------------------------------------------------------------------------

type Lead =
  | { type: 'container'; walk: number; container: ContainerSpot }
  | { type: 'building'; walk: number; building: Building }
  | { type: 'site'; walk: number; site: Site };

/** Searches one more place: the likely one first, then whatever is nearest, then somewhere new. False when there is nothing left on the island to look in. */
export function searchFor(player: AutoPlayer, likelySiteId: number | null = null): boolean {
  if (likelySiteId !== null) {
    if (searchSite(player, likelySiteId)) return true;
    if (!player.recorder.sitesVisited.has(likelySiteId) && goToSite(player, likelySiteId)) return true;
    if (lookRound(player, likelySiteId)) return true;
  }
  const nearest = leads(player).sort((a, b) => a.walk - b.walk)[0];
  return nearest ? followLead(player, nearest) : explore(player);
}

function leads(player: AutoPlayer, isWanted: (siteId: number) => boolean = () => true): Lead[] {
  const { knowledge } = player;
  return [
    ...knowledge.containersToSearch().filter((c) => isWanted(c.siteId)).map((container): Lead => ({ type: 'container', walk: player.distanceTo(container.tile), container })),
    ...knowledge.buildingsToEnter().filter((b) => isWanted(b.siteId)).map((building): Lead => ({ type: 'building', walk: player.distanceTo(building.door) + 1, building })),
    ...knowledge.placesToVisit().filter((s) => isWanted(s.id)).map((site): Lead => ({ type: 'site', walk: player.distanceTo(site.centre) + UNSEEN_PENALTY, site })),
  ];
}

function followLead(player: AutoPlayer, lead: Lead): boolean {
  switch (lead.type) {
    case 'container': return search(player, lead.container);
    case 'building': return enter(player, lead.building);
    case 'site': return goToSite(player, lead.site.id);
  }
}

/** Opens a container; one that will not open is not tried again until something changes. */
export function search(player: AutoPlayer, container: ContainerSpot): boolean {
  const isFinished = openContainer(player, container) && (player.state.combat !== null || !player.knowledge.hasLeftSomethingIn(container));
  if (!isFinished) player.knowledge.giveUpOnThing(container.id);
  return true;
}

export function read(player: AutoPlayer, note: NoteSpot): boolean {
  if (!use(player, note.id)) player.knowledge.giveUpOnThing(note.id);
  return true;
}

/** Looks at a curio, for its own sake. */
function examine(player: AutoPlayer, curio: DeviceSpot): boolean {
  if (!lookAtCurio(player, curio)) player.knowledge.giveUpOnThing(curio.id);
  return true;
}

export function enter(player: AutoPlayer, building: Building): boolean {
  const middle = { x: building.footprint.x + (building.footprint.w >> 1), y: building.footprint.y + (building.footprint.h >> 1) };
  walkTo(player, middle, 1);
  // Furniture may fill the middle of a small room: having crossed the threshold will do.
  if (!player.recorder.buildingsEntered.has(building.id)) walkTo(player, building.door, 0);
  if (!player.recorder.buildingsEntered.has(building.id)) player.knowledge.giveUpOn(`building:${building.id}`);
  return true;
}

/** Walks to a place on the map. */
export function goToSite(player: AutoPlayer, siteId: number): boolean {
  const site = player.island.sites[siteId]!;
  player.recorder.charge('menus', player.time.secondsPerDestination);
  walkTo(player, site.centre, Math.max(2, Math.floor(site.radius / 2)));
  if (player.recorder.sitesVisited.has(siteId)) return true;
  player.knowledge.giveUpOn(`site:${siteId}`);
  return false;
}

/** Walks round the outskirts of a place he was sent to, where not everything lies at the middle of it. One stop at a time; false when he has been all round. */
function lookRound(player: AutoPlayer, siteId: number): boolean {
  const { centre, radius } = player.island.sites[siteId]!;
  const STOPS = 8;
  const TILES_BEYOND = [6, 18, 30];
  for (const beyond of TILES_BEYOND) {
    for (let stop = 0; stop < STOPS; stop++) {
      const key = `round:${siteId}:${beyond}:${stop}`;
      if (!player.knowledge.canReach(key)) continue;
      player.knowledge.giveUpOn(key);
      const angle = (stop / STOPS) * Math.PI * 2;
      const tile = { x: Math.round(centre.x + Math.cos(angle) * (radius + beyond)), y: Math.round(centre.y + Math.sin(angle) * (radius + beyond)) };
      if (inBounds(player.island.size, tile.x, tile.y) && !player.knowledge.isNearRitual(tile)) {
        walkTo(player, tile, 2);
        return true;
      }
    }
  }
  return false;
}

/** One more box, paper or building at a place already come to. False when it has been gone through. */
export function searchSite(player: AutoPlayer, siteId: number, alsoPapers = true): boolean {
  if (!player.recorder.sitesVisited.has(siteId)) return false;
  const note = alsoPapers ? nearest(player, player.knowledge.notesToRead().filter((n) => n.siteId === siteId)) : undefined;
  const lead = leads(player, (id) => id === siteId).filter((l) => l.type !== 'site').sort((a, b) => a.walk - b.walk)[0];
  if (note && (!lead || player.distanceTo(note.tile) <= lead.walk)) return read(player, note);
  const curio = alsoPapers ? nearest(player, player.knowledge.curiosToLookAt(player.curiosLookedAt).filter((c) => c.siteId === siteId)) : undefined;
  if (curio && (!lead || player.distanceTo(curio.tile) <= lead.walk)) return examine(player, curio);
  return lead ? followLead(player, lead) : false;
}

function nearest<Thing extends { tile: { x: number; y: number } }>(player: AutoPlayer, things: readonly Thing[]): Thing | undefined {
  return [...things].sort((a, b) => player.distanceTo(a.tile) - player.distanceTo(b.tile))[0];
}

/** Containers and papers close at hand, seen in passing. */
export function lookInPassing(player: AutoPlayer): boolean {
  const reach = player.profile.passingReach;
  const container = nearest(player, player.knowledge.containersToSearch().filter((c) => distance(c.tile, player.state.player.tile) <= reach));
  if (container) return search(player, container);
  if (!player.profile.searchesPlaces) return false;
  const note = nearest(player, player.knowledge.notesToRead().filter((n) => distance(n.tile, player.state.player.tile) <= reach));
  if (note) return read(player, note);
  const curio = nearest(player, player.knowledge.curiosToLookAt(player.curiosLookedAt).filter((c) => distance(c.tile, player.state.player.tile) <= reach));
  return curio ? examine(player, curio) : false;
}

/** Goes to the edge of what he has seen. False when he has seen everything he can get to. */
export function explore(player: AutoPlayer): boolean {
  const edge = player.knowledge.nearestUnknownGround();
  if (!edge) return false;
  const exploredBefore = player.knowledge.isExplored(edge);
  if (!walkTo(player, edge, 1) || exploredBefore) player.knowledge.giveUpOn(`ground:${edge.x},${edge.y}`);
  return true;
}

// ---------------------------------------------------------------------------
// Building
// ---------------------------------------------------------------------------

/** Takes one step towards a structure standing at the house, whatever has to be built before it. */
export function build(player: AutoPlayer, kind: StructureKind): boolean {
  const options = buildOptions(player.ctx);
  const option = options.find(({ def }) => def.kind === kind)!;
  if (option.alreadyBuilt) return true;
  const first = option.unmetRequirements[0];
  if (first) return build(player, first);
  const lacking = option.missing[0];
  player.intention = `building the ${kind}`;
  if (lacking) {
    const needed = option.cost.find(({ item }) => item === lacking.item)!.quantity;
    return obtain(player, lacking.item, needed);
  }
  const plot = baseSummary(player.ctx).freePlotIds[0];
  if (plot === undefined || !goHome(player)) return false;
  return player.attempt(`build the ${kind}`, buildStructure(player.ctx, kind, plot));
}

/** Whether the makings of a structure, and everything it rests on, are already at hand. */
export function canBuildNow(player: AutoPlayer, kind: StructureKind): boolean {
  return buildOptions(player.ctx).find(({ def }) => def.kind === kind)!.canBuild;
}

/** With the pack nearly full: takes it all home if that is near, or else throws out what he can best spare. */
export function unburden(player: AutoPlayer): boolean {
  const FEWEST_FREE_SLOTS = 2;
  const SLOTS_WANTED = 5;
  /** Going home with a full pack is worth a walk of this many tiles, half a minute at most. */
  const WORTH_GOING_HOME = 40;
  if (player.freeSlots >= FEWEST_FREE_SLOTS || !player.state.base.established) return false;
  const home = player.island.buildings[player.island.familyHomeBuildingId]!;
  const isNearHome = isPlayerHome(player.ctx) || player.distanceTo(home.door) <= WORTH_GOING_HOME;
  if (!isNearHome) return lightenPack(player, SLOTS_WANTED);
  if (!goHome(player)) return false;
  putThingsAway(player);
  return player.freeSlots >= FEWEST_FREE_SLOTS || lightenPack(player, SLOTS_WANTED);
}
