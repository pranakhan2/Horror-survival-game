/**
 * The steps of each chapter, worked out from what this island holds and what the
 * player has already done. A step whose means are missing is left out, never faked.
 */
import { CHAPTER_TEXT, ChapterId, ChapterStepId } from '../../../content/text/chapterText';
import type { ItemId } from '../../../content/ids';
import { distance } from '../../../core/grid';
import type { BuildingKind, DeviceSpot, NoteSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import type { QuestObjective, SurvivorProfession, SurvivorState } from '../../types';
import { flagFor, flagText } from '../flags';
import { Slots, fill, firstName, siteName, worldSlots } from '../phrases';
import { allContainers, devicesOfKind, siteById } from '../places';
import { objective } from '../quests/engine';
import type { StoryStep } from '../quests/storyQuest';
import { livesAtHouse } from '../survivors';
import { CHAPTER_HOUSEHOLD, PLANK_WOOD } from '../tuning';
import { ChapterLayout, chapterLayouts } from './layout';

/** Whose trade makes them the one to ask, best first. */
const PERSON_FOR: Record<ChapterId, readonly SurvivorProfession[]> = {
  light: ['lighthouse_keeper', 'mechanic', 'fisher', 'constable'],
  chapel: ['ex_cultist', 'priest', 'teacher', 'publican'],
  wreck: ['fisher', 'lighthouse_keeper', 'mechanic', 'drifter'],
  marsh: ['ex_cultist', 'farmer', 'doctor', 'teacher'],
};

/** The islander who belongs to a chapter: by trade if possible, otherwise whoever is nearest. */
export function personFor(ctx: SimContext, layout: ChapterLayout): SurvivorState | undefined {
  const present = ctx.state.survivors.filter((s) => s.status !== 'dead' && s.status !== 'missing');
  for (const profession of PERSON_FOR[layout.id]) {
    const match = present.find((s) => s.profession === profession);
    if (match) return match;
  }
  return [...present].sort((a, b) => distance(a.tile, layout.place.centre) - distance(b.tile, layout.place.centre))[0];
}

/** Where to find someone: the house, or wherever they are hiding. */
export function siteOfPerson(ctx: SimContext, person: SurvivorState): number {
  return livesAtHouse(person) ? ctx.island.landmarks.familyHome : person.homeSiteId;
}

/** The site of whatever container is sure to hold an item, or null. */
export function siteHolding(ctx: SimContext, item: ItemId): number | null {
  const holder = allContainers(ctx).find((c) => c.guaranteed.some((stack) => stack.item === item)
    || (flagText(ctx.state, flagFor.stowed(c.id)) ?? '').includes(`${item}:`));
  return holder?.siteId ?? null;
}

/** Steps for reading a chapter's papers, in order. */
const NOTE_STEPS = ['first_note', 'second_note', 'third_note', 'fourth_note'] as const;
/** How many papers the player is sent to in any case: how to go about it, and the sign of the ring. */
const ALWAYS_READ = 2;

/** Everything the chapter asks, in order. */
export function chapterSteps(ctx: SimContext, layout: ChapterLayout): StoryStep[] {
  const build = new StepBuilder(ctx, layout);
  const steps: (StoryStep | null)[] = {
    light: () => [
      build.person(), build.key('key', ['lighthouse']), ...build.notes(),
      build.generatorPart('fuse'), build.generatorPart('fuel'), build.device('generator', 'generator'), build.device('lamp', 'lighthouse_lamp'),
      build.guardian(layout.place.id), build.piece(),
    ],
    chapel: () => [
      build.person(), build.key('key', ['church']), ...build.notes(), build.household(),
      build.item('wards', 'salt_ward', 1), build.key('second_key', ['crypt']), build.guardian(layout.pieceSite.id), build.piece(),
    ],
    wreck: () => [
      build.person(), build.workbench(), build.item('rope', 'rope', 1), build.item('wood', 'scrap_wood', PLANK_WOOD),
      build.atPlace('plank', ctx.island.landmarks.familyHome), build.atPlace('board', layout.place.id, 'rope'),
      ...build.notes(), build.guardian(layout.place.id), build.piece(),
    ],
    marsh: () => [
      build.person(), ...build.notes(), build.household(), build.wards(), ...build.shrines(),
      build.guardian(layout.pieceSite.id), build.piece(),
    ],
  }[layout.id]();
  return steps.filter((step): step is StoryStep => step !== null);
}

/** Names of a chapter's places for its texts. */
export function chapterSlots(ctx: SimContext, layout: ChapterLayout): Slots {
  return {
    ...worldSlots(ctx), place: siteName(layout.place), pieceSite: siteName(layout.pieceSite),
    order: orderOfShrines(ctx, layout),
  };
}

function orderOfShrines(ctx: SimContext, layout: ChapterLayout): string {
  const names = layout.shrines.map((shrine) => siteName(siteById(ctx, shrine.siteId)));
  return names.map((name, index) => `${index === 0 ? 'First' : index === names.length - 1 ? 'Last' : 'Then'} ${name}.`).join(' ');
}

/** The shrine that has to be shut down next, by the order in the ledger; undefined when none is left. */
export function nextShrine(ctx: SimContext): DeviceSpot | undefined {
  return chapterLayouts(ctx.island).find((layout) => layout.id === 'marsh')?.shrines
    .find((shrine) => !ctx.state.interactables[shrine.id]?.activated);
}

class StepBuilder {
  constructor(private readonly ctx: SimContext, private readonly layout: ChapterLayout) {}

  person(): StoryStep | null {
    const person = personFor(this.ctx, this.layout);
    if (!person) return null;
    const siteId = siteOfPerson(this.ctx, person);
    return this.step('person', siteId, objective('talk_to', '', { targetId: person.id }), {
      person: firstName(person), personSite: siteName(siteById(this.ctx, siteId)),
    });
  }

  /** The key to a locked building of the chapter's; nothing if it stands open or no key is known of. */
  key(id: 'key' | 'second_key', kinds: readonly BuildingKind[]): StoryStep | null {
    const { place, pieceSite } = this.layout;
    const building = this.ctx.island.buildings.find((b) => [place.id, pieceSite.id].includes(b.siteId) && kinds.includes(b.kind) && b.keyItem !== null);
    const siteId = building?.keyItem ? siteHolding(this.ctx, building.keyItem) : null;
    if (!building?.keyItem || siteId === null) return null;
    return this.step(id, siteId, objective('acquire_item', '', { item: building.keyItem, targetId: building.id }), {
      keySite: siteName(siteById(this.ctx, siteId)),
    });
  }

  /** The first two papers, and any further one without which the piece's lock cannot be opened. */
  notes(): (StoryStep | null)[] {
    return NOTE_STEPS.map((id, index) => this.note(id, index));
  }

  private note(id: (typeof NOTE_STEPS)[number], index: number): StoryStep | null {
    const note: NoteSpot | undefined = this.layout.notes[index];
    const isNeeded = note !== undefined && (index < ALWAYS_READ || note.revealsCodeFor === this.layout.piece.id);
    return isNeeded ? this.step(id, note.siteId, objective('search_container', '', { targetId: note.id }), {
      noteSite: siteName(siteById(this.ctx, note.siteId)),
    }) : null;
  }

  household(): StoryStep {
    return this.step('household', this.ctx.island.landmarks.familyHome, objective('recruit', '', { count: CHAPTER_HOUSEHOLD }));
  }

  workbench(): StoryStep {
    return this.step('workbench', this.ctx.island.landmarks.familyHome, objective('build_structure', '', { structure: 'workbench' }));
  }

  item(id: ChapterStepId, item: ItemId, count: number): StoryStep {
    return this.step(id, null, objective('acquire_item', '', { item, count }));
  }

  /** One ward to start with; shutting down every shrine without one also counts. */
  wards(): StoryStep {
    const last = this.layout.shrines.at(-1);
    return this.step('wards', null, objective('acquire_item', '', { item: 'salt_ward', targetId: last?.id }));
  }

  generatorPart(id: 'fuse' | 'fuel'): StoryStep | null {
    const generator = this.deviceHere('generator');
    if (!generator) return null;
    const item: ItemId = id === 'fuse' ? 'fuse' : 'fuel_can';
    return this.step(id, siteHolding(this.ctx, item), objective('acquire_item', '', { item, targetId: generator.id }));
  }

  device(id: 'generator' | 'lamp', kind: DeviceSpot['kind']): StoryStep | null {
    const device = this.deviceHere(kind);
    return device ? this.step(id, device.siteId, objective('use_device', '', { targetId: device.id })) : null;
  }

  atPlace(id: 'plank' | 'board', siteId: number, item?: ItemId): StoryStep {
    return this.step(id, siteId, objective('reach_site', '', { targetId: siteId, item }));
  }

  shrines(): StoryStep[] {
    return this.layout.shrines.map((shrine) => this.step('shrine', shrine.siteId, objective('use_device', '', { targetId: shrine.id }), {
      next: siteName(siteById(this.ctx, shrine.siteId)),
    }));
  }

  /** How many there are to kill is settled when they appear. */
  guardian(siteId: number): StoryStep {
    return this.step('guardian', siteId, objective('kill_monsters', '', { targetId: siteId }));
  }

  piece(): StoryStep {
    return this.step('piece', this.layout.pieceSite.id, objective('search_container', '', { targetId: this.layout.piece.id }));
  }

  private deviceHere(kind: DeviceSpot['kind']): DeviceSpot | undefined {
    return devicesOfKind(this.ctx, kind).find((device) => device.siteId === this.layout.place.id);
  }

  private step(id: ChapterStepId, siteId: number | null, blank: QuestObjective, extra: Slots = {}): StoryStep {
    const wording = CHAPTER_TEXT[this.layout.id].steps[id];
    if (!wording) throw new Error(`The ${this.layout.id} chapter has no words for its '${id}' step`);
    return { id, siteId, objective: { ...blank, description: fill(wording, { ...chapterSlots(this.ctx, this.layout), ...extra }) } };
  }
}
