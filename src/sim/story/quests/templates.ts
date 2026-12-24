/**
 * The generated quests: for each, whether this island and these people can support
 * it now, and the steps it would take. Drafting is free of side effects; anything a
 * quest puts into the world happens in its `begin`. The writing is in
 * src/content/text/questText.ts.
 */
import type { Rng } from '../../../core/rng';
import type { ItemStack } from '../../../content/defs';
import type { ItemId, MonsterKind, StructureKind } from '../../../content/ids';
import { ITEMS } from '../../../content/items';
import { STRUCTURES } from '../../../content/structures';
import {
  CREATURE_NOTES, CREATURE_PLURALS, OBJECTIVE_TEXT, QUEST_TEMPLATE_IDS, QUEST_TEXT, QuestTemplateId, SPOKEN_GOODS, WANTED_GOODS,
} from '../../../content/text/questText';
import { GridPoint, distance, rectCentre, rectContains } from '../../../core/grid';
import type { Building, ContainerSpot } from '../../../world/types';
import { countItem } from '../../inventory';
import type { SimContext } from '../../context';
import { difficultyOf } from '../../difficulty';
import { isDoorBarred, livingMonsters, nearestFreeTile } from '../../queries';
import { DAWN_MINUTE, MINUTES_PER_DAY, QuestObjective, QuestState, SurvivorState } from '../../types';
import { inventoryCapacity } from '../../gameplay/talents';
import { hasCampfire } from '../base/settled';
import { chapterLayouts } from '../chapters/layout';
import { nextShrine } from '../chapters/steps';
import { giveItems, stowInContainer } from '../effects';
import { flagFor } from '../flags';
import { Slots, capitalise, fill, firstName, listInProse, otherPersonSlots, personSlots, siteName, withArticle, worldSlots } from '../phrases';
import { devicesOfKind, freeContainers, isAtSite, isBehindLockedDoor, siteById, standingTileAt, whereabouts } from '../places';
import { createSurvivor, hasRoomForAnother, isIll, livesAtHouse } from '../survivors';
import { MEDICINE_DEADLINE_MINUTES } from '../tuning';
import { QuestDraft, objective } from './engine';

/** What a template decides; the wording is filled in from its text entry. */
interface Plan {
  slots?: Slots;
  steps: QuestObjective[];
  siteId?: number;
  reward: Partial<QuestState['reward']>;
  deadlineMinute?: number;
  begin?: QuestDraft['begin'];
}

interface QuestTemplate {
  /** Relative likelihood of being offered. */
  weight: number;
  /** Works out the quest for this giver, or null when the island cannot support it. */
  plan: (ctx: SimContext, giver: SurvivorState, rng: Rng) => Plan | null;
}

/** What an ordinary person might reasonably be asked to put down. */
const HUNTABLE: readonly MonsterKind[] = ['fogwalker', 'thrall', 'gaunt_hound', 'mire_lurker'];
const MATERIALS_WANTED: readonly ItemStack[] = [
  { item: 'scrap_wood', quantity: 6 }, { item: 'cloth', quantity: 4 }, { item: 'nails', quantity: 8 },
  { item: 'salt', quantity: 3 }, { item: 'candle', quantity: 3 }, { item: 'lamp_oil', quantity: 2 },
];
const STRUCTURES_WANTED: readonly StructureKind[] = ['campfire', 'barricades', 'storage', 'bunks', 'rain_collector', 'watch_lamp', 'ward_circle'];

const TEMPLATES: Record<QuestTemplateId, QuestTemplate> = {
  fetch_medicine: {
    weight: 6,
    plan(ctx, giver, rng) {
      // The sick do not ask for themselves in conversation, but the household may start this on their behalf.
      const patient = isIll(ctx, giver) ? giver : rng.shuffled(ctx.state.survivors.filter((s) => isPresent(s) && isIll(ctx, s)))[0];
      const cabinet = pickContainer(ctx, rng, (c) => c.lootTable === 'medical') ?? pickContainer(ctx, rng);
      return patient && cabinet ? medicinePlan(ctx, patient, cabinet) : null;
    },
  },
  missing_alive: {
    weight: 4,
    plan(ctx, giver, rng) {
      if (!hasRoomForAnother(ctx)) return null;
      const siteId = pickSite(ctx, rng, (id) => id !== giver.homeSiteId && standingTileAt(ctx, id) !== null);
      if (siteId === null) return null;
      // The lost person is imagined now, for the telling, and made real only if the quest begins.
      const imagined = imaginePerson(ctx, rng, siteId);
      return {
        siteId, slots: otherPersonSlots(imagined),
        steps: [
          objective('talk_to', '', { targetId: imagined.id }),
          report(giver),
        ],
        reward: { trust: 25, sanity: 8, items: [{ item: 'tea_tin', quantity: 1 }] },
        begin: (context, quest) => { bringIntoBeing(context, quest, imagined, 'missing'); },
      };
    },
  },
  missing_dead: {
    weight: 4,
    plan(ctx, giver, rng) {
      const corpse = pickContainer(ctx, rng, (c) => c.kind === 'corpse');
      if (!corpse) return null;
      return {
        siteId: corpse.siteId, slots: otherPersonSlots(imaginePerson(ctx, rng, corpse.siteId)),
        steps: [search(ctx, corpse), bring(giver, 'keepsake', 1)],
        reward: { trust: 22, sanity: 4, items: [{ item: 'whiskey', quantity: 1 }] },
        begin: (context) => stowInContainer(context, corpse.id, [{ item: 'keepsake', quantity: 1 }]),
      };
    },
  },
  clear_site: {
    weight: 4,
    plan(ctx, giver, rng) {
      const haunted = ctx.island.sites.filter((site) => site.id !== ctx.island.landmarks.ritualSite && huntableAt(ctx, site.id).length > 0);
      if (haunted.length === 0) return null;
      const site = rng.pick(haunted);
      const quarry = huntableAt(ctx, site.id);
      const kind = quarry[0]!.kind;
      const count = Math.min(3, quarry.filter((m) => m.kind === kind).length);
      const slots = { creatures: CREATURE_PLURALS[kind], creatureNote: CREATURE_NOTES[kind], count: numberWord(count) };
      return {
        siteId: site.id, slots,
        steps: [
          objective('kill_monsters', fill(OBJECTIVE_TEXT.clear, { ...slots, site: siteName(site) }), { targetId: site.id, monsterKind: kind, count }),
          report(giver),
        ],
        reward: { trust: 20, sanity: 5, items: rng.pick([[{ item: 'revolver_rounds', quantity: 6 }], [{ item: 'shotgun_shells', quantity: 4 }], [{ item: 'first_aid_kit', quantity: 1 }]] as ItemStack[][]) },
      };
    },
  },
  old_home_keepsake: {
    weight: 4,
    plan(ctx, giver, rng) {
      const spot = pickContainer(ctx, rng, (c) => c.buildingId !== null && ['cupboard', 'chest', 'desk'].includes(c.kind) && c.siteId !== ctx.island.landmarks.familyHome);
      if (!spot) return null;
      return {
        siteId: spot.siteId, steps: [search(ctx, spot), bring(giver, 'keepsake', 1)],
        reward: { trust: 24, sanity: 6, items: [{ item: 'preserves', quantity: 2 }] },
        begin: (context) => stowInContainer(context, spot.id, [{ item: 'keepsake', quantity: 1 }]),
      };
    },
  },
  sealed_letter: {
    weight: 4,
    plan(ctx, giver, rng) {
      const others = ctx.state.survivors.filter((s) => s.id !== giver.id && isPresent(s) && s.homeSiteId !== giver.homeSiteId && !livesAtHouse(s));
      if (others.length === 0 || !hasPackSpace(ctx) || countItem(ctx.state.player.inventory, 'sealed_letter') > 0) return null;
      const addressee = rng.pick(others);
      const slots = otherPersonSlots(addressee);
      return {
        siteId: addressee.homeSiteId, slots,
        steps: [objective('deliver_item', fill(OBJECTIVE_TEXT.deliver, { ...slots, item: 'the letter' }), { targetId: addressee.id, item: 'sealed_letter' })],
        reward: { trust: 18, sanity: 6, items: [{ item: 'candle', quantity: 3 }, { item: 'matches', quantity: 1 }] },
        begin: (context) => giveItems(context, [{ item: 'sealed_letter', quantity: 1 }]),
      };
    },
  },
  scout_site: {
    weight: 4,
    plan(ctx, giver, rng) {
      const siteId = pickSite(ctx, rng, (id) => !ctx.state.discoveredSites.includes(id) && id !== giver.homeSiteId);
      if (siteId === null) return null;
      return {
        siteId, steps: [reach(ctx, siteId), report(giver)],
        reward: { trust: 14, sanity: 3, items: [{ item: 'batteries', quantity: 2 }] },
      };
    },
  },
  gather_materials: {
    weight: 3,
    plan(ctx, giver, rng) {
      const wanted = rng.pick(MATERIALS_WANTED);
      const { name, amount } = WANTED_GOODS[wanted.item]!;
      const slots = { item: name, Item: capitalise(name), count: amount };
      return {
        slots,
        steps: [
          objective('acquire_item', fill(OBJECTIVE_TEXT.gather, { item: goodsLabel(wanted.item, wanted.quantity) }), { item: wanted.item, count: wanted.quantity }),
          bring(giver, wanted.item, wanted.quantity),
        ],
        reward: { trust: 15, sanity: 2, items: rng.pick([[{ item: 'canned_food', quantity: 3 }], [{ item: 'bandage', quantity: 2 }], [{ item: 'batteries', quantity: 3 }]] as ItemStack[][]) },
      };
    },
  },
  cleanse_shrine: {
    weight: 4,
    plan(ctx, giver, rng) {
      // Shrines that belong to the marsh chapter have to be taken in their order.
      const inOrder = chapterLayouts(ctx.island).find((layout) => layout.id === 'marsh')?.shrines ?? [];
      const next = nextShrine(ctx);
      const shrines = devicesOfKind(ctx, 'shrine').filter((d) =>
        !ctx.state.interactables[d.id]?.activated && (d.id === next?.id || !inOrder.includes(d)));
      if (shrines.length === 0) return null;
      const shrine = rng.pick(shrines);
      const site = siteName(siteById(ctx, shrine.siteId));
      return {
        siteId: shrine.siteId,
        steps: [objective('use_device', fill(OBJECTIVE_TEXT.cleanse, { site }), { targetId: shrine.id }), report(giver)],
        reward: { trust: 20, sanity: 8, items: [{ item: 'salt_ward', quantity: 1 }] },
        // Whoever asks for it to be done with salt and a candle supplies them.
        begin: (context) => giveItems(context, [{ item: 'salt', quantity: 1 }, { item: 'candle', quantity: 1 }]),
      };
    },
  },
  escort: {
    weight: 3,
    plan(ctx, giver, rng) {
      if (ctx.state.player.followerId !== null || livesAtHouse(giver) || !hasCampfire(ctx)) return null;
      const { church, cemetery, village, ferryDock } = ctx.island.landmarks;
      const destinations = [church, cemetery, village, ferryDock].filter((id) => id !== giver.homeSiteId && !isAtSite(ctx, id));
      if (destinations.length === 0) return null;
      const siteId = rng.pick(destinations);
      const site = siteName(siteById(ctx, siteId));
      return {
        siteId,
        steps: [
          objective('reach_site', fill(OBJECTIVE_TEXT.walk, { giver: firstName(giver), site }), { targetId: siteId }),
          objective('talk_to', fill(OBJECTIVE_TEXT.report, { giver: firstName(giver) }), { targetId: giver.id, hidden: true }),
        ],
        reward: { trust: 30, sanity: 5, items: [{ item: 'laudanum', quantity: 1 }] },
        begin(context, quest) {
          giver.status = 'follower';
          context.state.player.followerId = giver.id;
          context.state.flags[flagFor.questEscort(quest.id)] = giver.id;
        },
      };
    },
  },
  constables_revolver: {
    weight: 2,
    plan(ctx, giver, rng) {
      if (hasHappened(ctx, 'constables_revolver')) return null;
      const drawer = pickContainer(ctx, rng, (c) => ['desk', 'locker', 'cupboard'].includes(c.kind) && c.buildingId !== null);
      if (!drawer) return null;
      return {
        siteId: drawer.siteId, steps: [search(ctx, drawer), report(giver)],
        reward: { trust: 12, sanity: 0, items: [{ item: 'revolver_rounds', quantity: 6 }] },
        begin: (context) => stowInContainer(context, drawer.id, [{ item: 'revolver', quantity: 1 }, { item: 'revolver_rounds', quantity: 6 }]),
      };
    },
  },
  light_in_window: {
    weight: 3,
    plan(ctx, giver, rng) {
      if (hasHappened(ctx, 'light_in_window')) return null;
      const siteId = pickSite(ctx, rng, (id) => id !== giver.homeSiteId && id !== ctx.island.landmarks.familyHome
        && ctx.island.buildings.some((b) => b.siteId === id));
      if (siteId === null) return null;
      return {
        siteId, steps: [reach(ctx, siteId), report(giver)],
        reward: { trust: 16, sanity: 4, items: [{ item: 'lamp_oil', quantity: 2 }] },
      };
    },
  },
  raise_structure: {
    weight: 3,
    plan(ctx, giver, rng) {
      if (!livesAtHouse(giver)) return null;
      const built = ctx.state.base.structures.map((s) => s.kind);
      if (built.length >= ctx.island.buildPlots.length) return null;
      const possible = STRUCTURES_WANTED.filter((kind) => !built.includes(kind) && STRUCTURES[kind].requires.every((r) => built.includes(r)));
      if (possible.length === 0) return null;
      const structure = rng.pick(possible);
      const slots = { structure: withArticle(STRUCTURES[structure].name.toLowerCase()) };
      return {
        siteId: ctx.island.landmarks.familyHome, slots,
        steps: [objective('build_structure', fill(OBJECTIVE_TEXT.build, slots), { structure }), report(giver)],
        reward: { trust: 14, sanity: 4, items: [{ item: 'nails', quantity: 8 }] },
      };
    },
  },
  hunt_creatures: {
    weight: 3,
    plan(ctx, giver, rng) {
      const kinds = HUNTABLE.filter((kind) => livingMonsters(ctx.state).filter((m) => m.kind === kind && !m.isHallucination).length >= 3);
      if (kinds.length === 0) return null;
      const kind = rng.pick(kinds);
      const slots = { creatures: CREATURE_PLURALS[kind], creatureNote: CREATURE_NOTES[kind], count: numberWord(3) };
      return {
        slots,
        steps: [objective('kill_monsters', fill(OBJECTIVE_TEXT.hunt, slots), { monsterKind: kind, count: 3 }), report(giver)],
        reward: { trust: 18, sanity: 4, items: [{ item: 'molotov', quantity: 2 }] },
      };
    },
  },
  sit_up: {
    weight: 2,
    plan(ctx, giver) {
      if (hasHappened(ctx, 'sit_up', giver.id)) return null;
      const now = ctx.state.clockMinutes;
      const today = Math.floor(now / MINUTES_PER_DAY) * MINUTES_PER_DAY;
      const morning = now < today + DAWN_MINUTE ? today + DAWN_MINUTE : today + MINUTES_PER_DAY + DAWN_MINUTE;
      return {
        siteId: siteOf(ctx, giver),
        steps: [objective('survive_until', OBJECTIVE_TEXT.survive, { targetId: morning }), report(giver)],
        reward: { trust: 16, sanity: 10, items: [{ item: 'tea_tin', quantity: 1 }] },
      };
    },
  },
  boarded_house: {
    weight: 4,
    plan(ctx, giver, rng) {
      if (!hasRoomForAnother(ctx) || hasHappened(ctx, 'boarded_house')) return null;
      const house = rng.shuffled(ctx.island.buildings.filter((b) => mayHideSomeone(ctx, b, giver)))[0];
      if (!house) return null;
      const imagined = { ...imaginePerson(ctx, rng, house.siteId), tile: roomInside(ctx, house)! };
      const slots = otherPersonSlots(imagined);
      const site = siteName(siteById(ctx, house.siteId));
      return {
        siteId: house.siteId, slots,
        steps: [objective('talk_to', fill(OBJECTIVE_TEXT.boarded, { ...slots, site }), { targetId: imagined.id }), report(giver)],
        reward: { trust: 25, sanity: 8, items: [{ item: 'nails', quantity: 10 }] },
        begin(context, quest) {
          bringIntoBeing(context, quest, imagined, 'stranger');
          // The windows are covered, but the door is on the latch: a barred one could not be opened from outside.
          boardWindows(context, house.id);
        },
      };
    },
  },
  boards_for_windows: {
    weight: 4,
    plan(ctx, giver) {
      const siteId = siteOf(ctx, giver);
      const house = houseOf(ctx, giver);
      if (!house || ctx.state.fortifications[house.id]?.windowsBoarded) return null;
      return {
        siteId, steps: [bring(giver, 'scrap_wood', 6), bring(giver, 'nails', 6)].map((step, index) => ({ ...step, hidden: index > 0 })),
        reward: { trust: 18, sanity: 5, items: [{ item: 'canned_food', quantity: 3 }] },
      };
    },
  },
  visit_grave: {
    weight: 3,
    plan(ctx, giver) {
      const grave = devicesOfKind(ctx, 'grave')[0];
      if (!grave || ctx.state.interactables[grave.id]?.activated || hasHappened(ctx, 'visit_grave')) return null;
      return {
        siteId: grave.siteId,
        steps: [objective('use_device', fill(OBJECTIVE_TEXT.grave, { site: siteName(siteById(ctx, grave.siteId)) }), { targetId: grave.id }), report(giver)],
        reward: { trust: 18, sanity: 5, items: [{ item: 'whiskey', quantity: 1 }] },
      };
    },
  },
};

/** What a person says when asking, accepting and being refused. */
export interface OfferLines {
  offer: string;
  accept: string;
  decline: string;
}

/** Works out one particular quest from one particular person, or null if it cannot be done now. */
export function draftQuest(
  ctx: SimContext, templateId: QuestTemplateId, giver: SurvivorState, rng: Rng,
): { draft: QuestDraft; spoken: OfferLines } | null {
  const plan = TEMPLATES[templateId].plan(ctx, giver, rng);
  if (!plan) return null;
  const text = QUEST_TEXT[templateId];
  const site: Slots = plan.siteId === undefined ? {} : {
    site: siteName(siteById(ctx, plan.siteId)),
    where: whereabouts(giver.tile, siteById(ctx, plan.siteId).centre),
  };
  const slots: Slots = {
    ...worldSlots(ctx), ...personSlots(giver), giver: firstName(giver), ...site,
    reward: describeReward(plan.reward.items ?? []), deadline: describeDeadline(ctx, plan.deadlineMinute), ...plan.slots,
  };
  const steps = plan.steps.map((step) => ({
    ...step, description: step.description || fill(OBJECTIVE_TEXT.find, slots),
  }));
  return {
    draft: {
      templateId,
      title: capitalise(fill(rng.pick(text.titles), slots)),
      description: fill(rng.pick(text.description), slots),
      objectives: steps,
      reward: { items: [], trust: 0, sanity: 0, ...plan.reward },
      deadlineMinute: plan.deadlineMinute ?? null,
      markerSiteId: plan.siteId ?? null,
      isMainStory: false,
      giverSurvivorId: giver.id,
      begin: plan.begin,
      lines: {
        remind: fill(text.remind, slots), thanks: fill(rng.pick(text.thanks), slots),
        done: fill(text.done, slots), failed: fill(text.failed, slots),
      },
    },
    spoken: { offer: fill(rng.pick(text.offer), slots), accept: fill(text.accept, slots), decline: fill(text.decline, slots) },
  };
}

/** What a giver promises, as they would say it: "a tin of tea". */
function describeReward(items: readonly ItemStack[]): string {
  return items.length === 0 ? 'my thanks' : listInProse(items.map(({ item }) => SPOKEN_GOODS[item] ?? withArticle(ITEMS[item].name.toLowerCase())));
}

/** A time limit in plain words: "within three days". */
export function describeDeadline(ctx: SimContext, deadlineMinute: number | undefined): string {
  if (deadlineMinute === undefined) return 'as soon as you can';
  const days = Math.max(1, Math.floor((deadlineMinute - ctx.state.clockMinutes) / MINUTES_PER_DAY + 0.01));
  return days === 1 ? 'within a day' : `within ${numberWord(days)} days`;
}

/** Picks something this person could plausibly ask for now, favouring what has not been asked before. */
export function chooseTemplate(ctx: SimContext, giver: SurvivorState, rng: Rng, seedFor: (id: QuestTemplateId) => Rng): QuestTemplateId | null {
  const possible = QUEST_TEMPLATE_IDS.filter((id) => draftQuest(ctx, id, giver, seedFor(id)) !== null);
  if (possible.length === 0) return null;
  const timesAsked = (id: QuestTemplateId): number => ctx.state.quests.filter((q) => q.templateId === id).length;
  return rng.pickWeighted(possible, (id) => TEMPLATES[id].weight * 0.3 ** timesAsked(id));
}

/** The quest that follows when someone falls ill, or null if there is nowhere medicine could be. */
export function draftMedicineQuest(ctx: SimContext, patient: SurvivorState, rng: Rng): QuestDraft | null {
  return draftQuest(ctx, 'fetch_medicine', patient, rng)?.draft ?? null;
}

// ---------------------------------------------------------------------------
// Pieces shared by the templates
// ---------------------------------------------------------------------------

function medicinePlan(ctx: SimContext, patient: SurvivorState, cabinet: ContainerSpot): Plan {
  const slots = otherPersonSlots(patient);
  return {
    siteId: cabinet.siteId, slots,
    steps: [
      objective('acquire_item', fill(OBJECTIVE_TEXT.gather, { item: 'a dose of medicine' }), { item: 'medicine' }),
      objective('deliver_item', fill(OBJECTIVE_TEXT.deliver, { ...slots, item: 'the medicine' }), { targetId: patient.id, item: 'medicine', hidden: true }),
    ],
    reward: { trust: 20, sanity: 6, items: [{ item: 'preserves', quantity: 1 }] },
    deadlineMinute: Math.floor(ctx.state.clockMinutes) + Math.round(MEDICINE_DEADLINE_MINUTES * difficultyOf(ctx.state).deadlineLength),
    begin: (context) => stowInContainer(context, cabinet.id, [{ item: 'medicine', quantity: 1 }]),
  };
}

function report(giver: SurvivorState): QuestObjective {
  return objective('talk_to', fill(OBJECTIVE_TEXT.report, { giver: firstName(giver) }), { targetId: giver.id, hidden: true });
}

function bring(giver: SurvivorState, item: ItemId, count: number): QuestObjective {
  const description = fill(OBJECTIVE_TEXT.bringTo, { giver: firstName(giver), item: goodsLabel(item, count) });
  return objective('deliver_item', description, { targetId: giver.id, item, count, hidden: true });
}

/** How an objective names what is wanted: "the keepsake", "candles (3)". */
function goodsLabel(item: ItemId, count: number): string {
  const singular = ITEMS[item].name.toLowerCase();
  return count === 1 ? `the ${singular}` : `${WANTED_GOODS[item]?.name ?? singular} (${count})`;
}

function search(ctx: SimContext, container: ContainerSpot): QuestObjective {
  const slots = { container: container.kind.replace(/_/g, ' '), site: siteName(siteById(ctx, container.siteId)) };
  return objective('search_container', fill(OBJECTIVE_TEXT.searchAt, slots), { targetId: container.id });
}

function reach(ctx: SimContext, siteId: number): QuestObjective {
  return objective('reach_site', fill(OBJECTIVE_TEXT.reach, { site: siteName(siteById(ctx, siteId)) }), { targetId: siteId });
}

function pickContainer(ctx: SimContext, rng: Rng, accept?: (container: ContainerSpot) => boolean): ContainerSpot | null {
  // The heart of the ritual site is no place to send anyone on an errand.
  const free = freeContainers(ctx, (c) => c.siteId !== ctx.island.landmarks.ritualSite && (accept?.(c) ?? true));
  return free.length > 0 ? rng.pick(free) : null;
}

function pickSite(ctx: SimContext, rng: Rng, accept: (siteId: number) => boolean): number | null {
  const ids = ctx.island.sites.map((site) => site.id).filter((id) => id !== ctx.island.landmarks.ritualSite && accept(id));
  return ids.length > 0 ? rng.pick(ids) : null;
}

function huntableAt(ctx: SimContext, siteId: number) {
  return livingMonsters(ctx.state).filter((m) => m.siteId === siteId && !m.isHallucination && HUNTABLE.includes(m.kind));
}

function isPresent(survivor: SurvivorState): boolean {
  return survivor.status !== 'dead' && survivor.status !== 'missing';
}

function siteOf(ctx: SimContext, survivor: SurvivorState): number {
  return livesAtHouse(survivor) ? ctx.island.landmarks.familyHome : survivor.homeSiteId;
}

/** The building someone lives in, if they have a roof at all: the house, or the one nearest them at their own site. */
export function houseOf(ctx: SimContext, survivor: SurvivorState): Building | undefined {
  if (livesAtHouse(survivor)) return ctx.island.buildings[ctx.island.familyHomeBuildingId];
  return ctx.island.buildings.filter((b) => b.siteId === survivor.homeSiteId)
    .sort((a, b) => distance(a.door, survivor.tile) - distance(b.door, survivor.tile))[0];
}

/** Boards a building's windows, as an islander would, without the player's help. */
export function boardWindows(ctx: SimContext, buildingId: number): void {
  const fortification = (ctx.state.fortifications[buildingId] ??= { doorStrength: 0, windowsBoarded: false });
  if (fortification.windowsBoarded) return;
  fortification.windowsBoarded = true;
  ctx.events.emit('barricadeBuilt', { buildingId, part: 'windows' });
}

/** A free tile indoors, or null. */
function roomInside(ctx: SimContext, building: Building): GridPoint | null {
  const tile = nearestFreeTile(ctx, rectCentre(building.footprint), 3);
  return tile && rectContains(building.footprint, tile.x, tile.y) ? tile : null;
}

/** A house where somebody could have shut themselves in without the player having noticed. */
function mayHideSomeone(ctx: SimContext, building: Building, giver: SurvivorState): boolean {
  const { familyHome, ritualSite } = ctx.island.landmarks;
  return !building.ruined && ![familyHome, ritualSite, giver.homeSiteId].includes(building.siteId)
    && !isBehindLockedDoor(ctx, building.id) && !isDoorBarred(ctx.state, building.id)
    && !rectContains(building.footprint, ctx.state.player.tile.x, ctx.state.player.tile.y)
    && roomInside(ctx, building) !== null;
}

/** Makes real a person who was only imagined when the quest was drafted, and points the first step at them. */
function bringIntoBeing(ctx: SimContext, quest: QuestState, imagined: SurvivorState, status: 'missing' | 'stranger'): void {
  const person: SurvivorState = { ...imagined, id: ctx.state.nextEntityId++, status };
  ctx.state.survivors.push(person);
  quest.objectives[0]!.targetId = person.id;
}

function hasPackSpace(ctx: SimContext): boolean {
  return ctx.state.player.inventory.length < inventoryCapacity(ctx.state);
}

function hasHappened(ctx: SimContext, templateId: QuestTemplateId, giverId?: number): boolean {
  return ctx.state.quests.some((q) => q.templateId === templateId && (giverId === undefined || q.giverSurvivorId === giverId));
}

/** A person who does not exist yet: made in a scratch copy so that drafting changes nothing. */
function imaginePerson(ctx: SimContext, rng: Rng, siteId: number): SurvivorState {
  const scratch: SimContext = { ...ctx, state: { ...ctx.state, survivors: [...ctx.state.survivors] } };
  const tile = standingTileAt(ctx, siteId) ?? siteById(ctx, siteId).centre;
  return createSurvivor(scratch, rng, { tile, siteId });
}

const NUMBER_WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
function numberWord(count: number): string {
  return NUMBER_WORDS[count] ?? String(count);
}
