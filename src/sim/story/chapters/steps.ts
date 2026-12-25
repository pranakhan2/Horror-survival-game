/**
 * The steps of each chapter, worked out from the telling that was dealt, what this island
 * holds and what the player has already done. A step whose means are missing is left out, never faked.
 */
import type { ChapterVariant, VariantStep } from '../../../content/story/chapters/variantTypes';
import { ANOTHER_NUMBER_TASK, NOBODY_TO_ASK } from '../../../content/text/chapterText';
import type { ItemId } from '../../../content/ids';
import type { Building, DeviceSpot, NoteSpot } from '../../../world/types';
import type { SimContext } from '../../context';
import type { QuestObjective, SurvivorState } from '../../types';
import { flagFor, flagText } from '../flags';
import { Slots, fill, firstName, siteName } from '../phrases';
import { allContainers, devicesOfKind, siteById } from '../places';
import { objective } from '../quests/engine';
import type { StoryStep } from '../quests/storyQuest';
import { isBehindKeyedDoor } from '../rooms';
import { sceneSlots } from '../scenes/sceneSlots';
import { livesAtHouse } from '../survivors';
import { curioForStep } from './curioClaims';
import { Ground, NOTES_AT_THE_PLACE, chapterLayouts } from './layout';
import { puzzleSlots } from './puzzles';
import { asksOf, nameToAsk, otherPersonFor, personFor, tellingOf } from './telling';
import { splitSlots } from '../truth/splitEvidence';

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

/** Everything the chapter asks, in order. */
export function chapterSteps(ctx: SimContext, ground: Ground): StoryStep[] {
  const build = new StepBuilder(ctx, ground, tellingOf(ctx, ground.id));
  return build.all();
}

/** Names of a chapter's places and people for its texts, and the answers to its puzzles. */
export function chapterSlots(ctx: SimContext, ground: Ground): Slots {
  const person = personFor(ctx, ground);
  return {
    ...sceneSlots(ctx), place: siteName(ground.place), pieceSite: siteName(ground.pieceSite),
    person: nameToAsk(ctx, ground), personSite: person ? siteName(siteById(ctx, siteOfPerson(ctx, person))) : siteName(ground.place),
    order: orderOfShrines(ctx, ground), ...othersAsked(ctx, ground), ...splitSlots(ctx), ...puzzleSlots(ctx.island.seed, tellingOf(ctx, ground.id)),
  };
}

/** For a step called `bearer`: {bearer}, and {bearerSite} where they are to be found. */
function othersAsked(ctx: SimContext, ground: Ground): Slots {
  const slots: Slots = {};
  for (const step of asksOf(ctx, ground.id)) {
    const person = otherPersonFor(ctx, ground, step);
    slots[step.id] = person ? firstName(person) : NOBODY_TO_ASK;
    slots[`${step.id}Site`] = person ? siteName(siteById(ctx, siteOfPerson(ctx, person))) : siteName(ground.place);
  }
  return slots;
}

function orderOfShrines(ctx: SimContext, ground: Ground): string {
  const names = ground.shrines.map((shrine) => siteName(siteById(ctx, shrine.siteId)));
  return names.map((name, index) => `${index === 0 ? 'First' : index === names.length - 1 ? 'Last' : 'Then'} ${name}.`).join(' ');
}

/** The shrine that has to be shut down next, by the order in the papers; undefined when none is left. */
export function nextShrine(ctx: SimContext): DeviceSpot | undefined {
  return chapterLayouts(ctx.island).find((layout) => layout.id === 'marsh')?.shrines
    .find((shrine) => !ctx.state.interactables[shrine.id]?.activated);
}

/** Where a chapter's guardian is met: beside the piece where that lies apart, otherwise at the place itself. */
export function guardianSite(ground: Ground): number {
  return ground.id === 'chapel' || ground.id === 'marsh' ? ground.pieceSite.id : ground.place.id;
}

class StepBuilder {
  constructor(private readonly ctx: SimContext, private readonly ground: Ground, private readonly telling: ChapterVariant) {}

  all(): StoryStep[] {
    return this.telling.steps.flatMap((step) => (step.do === 'guardian' ? [...this.otherNumbers(), ...this.build(step)] : this.build(step)));
  }

  /** The step as this island can offer it: none if its means are missing, several where it stands for several. */
  private build(step: VariantStep): StoryStep[] {
    const { ctx, ground } = this;
    const home = ctx.island.landmarks.familyHome;
    switch (step.do) {
      case 'ask': {
        const person = step.of ? otherPersonFor(ctx, ground, step) : personFor(ctx, ground);
        return person ? [this.step(step, siteOfPerson(ctx, person), objective('talk_to', '', { targetId: person.id }))] : [];
      }
      case 'read': return this.paper(step, this.noteFor(step.paper));
      case 'key': return this.key(step, step.to === 'place' ? ground.place.id : ground.pieceSite.id);
      // A ward already spent on the last shrine has done what it was wanted for.
      case 'bring': return [this.step(step, null, objective('acquire_item', '', { item: step.item, count: step.count, targetId: step.item === 'salt_ward' ? ground.shrines.at(-1)?.id : undefined }))];
      case 'build': return [this.step(step, home, objective('build_structure', '', { structure: step.structure }))];
      case 'company': return [this.step(step, home, objective('recruit', '', { count: step.count }))];
      case 'part': {
        const generator = this.deviceHere('generator');
        return generator ? [this.step(step, siteHolding(ctx, step.item), objective('acquire_item', '', { item: step.item, targetId: generator.id }))] : [];
      }
      case 'power': return this.device(step, this.deviceHere('generator'));
      case 'lamp': return this.device(step, this.deviceHere('lighthouse_lamp'));
      case 'transmitter': return this.device(step, devicesOfKind(ctx, 'radio_transmitter')[0]);
      case 'examine': {
        const curio = curioForStep(ctx, ground.id, step.id);
        return this.device(step, curio, curio ? { at: siteName(siteById(ctx, curio.siteId)) } : {});
      }
      case 'plank': return [this.step(step, home, objective('reach_site', '', { targetId: home }))];
      case 'board': return [this.step(step, ground.place.id, objective('reach_site', '', { targetId: ground.place.id, item: 'rope' }))];
      case 'shrines': return ground.shrines.flatMap((shrine) => this.device(step, shrine, { next: siteName(siteById(ctx, shrine.siteId)) }));
      // How many there are to kill is settled if it comes to a fight.
      case 'guardian': return [this.step(step, guardianSite(ground), objective('kill_monsters', '', { targetId: guardianSite(ground) }))];
      case 'piece': return ground.piece ? [this.step(step, ground.pieceSite.id, objective('search_container', '', { targetId: ground.piece.id }))] : [];
    }
  }

  /** The key to a locked building of the chapter's, or to the room in it where the piece is; nothing if all stands open or no key is known of. */
  private key(step: VariantStep, siteId: number): StoryStep[] {
    const { ctx, ground } = this;
    const isPlaceItself = step.do === 'key' && step.to === 'place';
    // Where the piece lies in the chapter's own building, the way into that has been asked for already.
    const building: Building | undefined = isPlaceItself || siteId !== ground.place.id
      ? ctx.island.buildings.find((b) => b.siteId === siteId && b.keyItem !== null) : undefined;
    const room = !isPlaceItself && ground.piece?.siteId === siteId && isBehindKeyedDoor(ctx.island, ground.piece)
      ? ctx.island.innerDoors.find((door) => door.buildingId === ground.piece!.buildingId && door.keyItem !== null) : undefined;
    const locked = [building, room].flatMap((lock) => (lock?.keyItem ? [{ keyItem: lock.keyItem, targetId: lock === building ? building?.id : undefined }] : []));
    return locked.flatMap(({ keyItem, targetId }, index) => {
      const keySite = siteHolding(ctx, keyItem);
      return keySite === null ? [] : [this.step(index === 0 ? step : { ...step, id: `${step.id}_room` }, keySite,
        objective('acquire_item', '', { item: keyItem, targetId }), { keySite: siteName(siteById(ctx, keySite)) })];
    });
  }

  /** The paper that carries one of the telling's texts. */
  private noteFor(paper: number): NoteSpot | undefined {
    const { id, notes, farNotes } = this.ground;
    const near = id === 'radio' ? 1 : NOTES_AT_THE_PLACE;
    return paper < near ? notes[paper] : farNotes[paper - near];
  }

  private paper(step: Pick<VariantStep, 'id' | 'task'>, note: NoteSpot | undefined): StoryStep[] {
    if (!note) return [];
    return [this.step(step, note.siteId, objective('search_container', '', { targetId: note.id }), { noteSite: siteName(siteById(this.ctx, note.siteId)) })];
  }

  /** Papers the telling has no use for, but without which the lock on the piece cannot be opened. */
  private otherNumbers(): StoryStep[] {
    const { notes, piece } = this.ground;
    const wanted = new Set(this.telling.steps.flatMap((step) => (step.do === 'read' ? [step.paper] : [])));
    return notes.flatMap((note, index) => (wanted.has(index) || note.revealsCodeFor === null || note.revealsCodeFor !== piece?.id
      ? [] : this.paper({ id: `number${index}`, task: ANOTHER_NUMBER_TASK }, note)));
  }

  private device(step: VariantStep, device: DeviceSpot | undefined, extra: Slots = {}): StoryStep[] {
    return device ? [this.step(step, device.siteId, objective('use_device', '', { targetId: device.id }), extra)] : [];
  }

  private deviceHere(kind: DeviceSpot['kind']): DeviceSpot | undefined {
    return devicesOfKind(this.ctx, kind).find((device) => device.siteId === this.ground.place.id);
  }

  private step(step: Pick<VariantStep, 'id' | 'task'>, siteId: number | null, blank: QuestObjective, extra: Slots = {}): StoryStep {
    return { id: step.id, siteId, objective: { ...blank, description: fill(step.task, { ...chapterSlots(this.ctx, this.ground), ...extra }) } };
  }
}
