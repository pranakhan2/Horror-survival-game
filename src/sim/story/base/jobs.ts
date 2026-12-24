/** Work at the house: who may do what, and what each day of it brings in. */
import type { ItemStack } from '../../../content/defs';
import type { Rng } from '../../../core/rng';
import { ILLNESS_WORSE, JOB_REPORTS, NURSED_WELL } from '../../../content/text/baseText';
import { STRUCTURES } from '../../../content/structures';
import type { StructureKind } from '../../../content/ids';
import type { SimContext } from '../../context';
import { countItem, removeItem } from '../../inventory';
import { difficultyOf } from '../../difficulty';
import { findSurvivor } from '../../queries';
import type { SurvivorJob, SurvivorProfession, SurvivorState } from '../../types';
import { IntentResult, OK, addToStash, changeMorale, describeStack, refuse } from '../effects';
import { cureIllness } from '../illness';
import { fill, listInProse, personSlots } from '../phrases';
import { household, isIll } from '../survivors';
import {
  DAILY_HEALING, ILLNESS_DAILY_DAMAGE, MORALE, NURSE_CURE_CHANCE, SCAVENGE_HURT_CHANCE, SCAVENGE_NOTHING_CHANCE,
  TINKER_CRAFT_CHANCE, TINKER_REPAIR,
} from '../tuning';

/** Every job a resident can be given, in the order they are offered. */
export const JOBS: readonly SurvivorJob[] = ['guard', 'scavenge', 'garden', 'tinker', 'nurse', 'idle'];

export const JOB_LABELS: Record<SurvivorJob, string> = {
  idle: 'Rest', guard: 'Keep watch', scavenge: 'Search the empty houses', garden: 'Tend the garden',
  tinker: 'Mend and make', nurse: 'Look after the others',
};

interface Find extends ItemStack {
  weight: number;
}

/** What anyone might bring home, and what each trade has an eye for. */
const COMMON_FINDS: readonly Find[] = [
  { item: 'canned_food', quantity: 2, weight: 6 }, { item: 'scrap_wood', quantity: 4, weight: 6 }, { item: 'nails', quantity: 6, weight: 5 },
  { item: 'cloth', quantity: 2, weight: 4 }, { item: 'scrap_metal', quantity: 2, weight: 4 }, { item: 'candle', quantity: 2, weight: 3 },
  { item: 'salt', quantity: 2, weight: 3 }, { item: 'matches', quantity: 1, weight: 2 }, { item: 'preserves', quantity: 1, weight: 3 },
  { item: 'rope', quantity: 1, weight: 2 }, { item: 'lamp_oil', quantity: 1, weight: 2 },
];
const TRADE_FINDS: Partial<Record<SurvivorProfession, readonly Find[]>> = {
  fisher: [{ item: 'fresh_fish', quantity: 3, weight: 14 }, { item: 'rope', quantity: 2, weight: 5 }],
  doctor: [{ item: 'bandage', quantity: 2, weight: 10 }, { item: 'medicine', quantity: 1, weight: 4 }, { item: 'painkillers', quantity: 1, weight: 6 }],
  mechanic: [{ item: 'wire', quantity: 2, weight: 9 }, { item: 'electronics', quantity: 1, weight: 7 }, { item: 'fuel_can', quantity: 1, weight: 4 }],
  priest: [{ item: 'candle', quantity: 4, weight: 10 }],
  farmer: [{ item: 'preserves', quantity: 2, weight: 9 }, { item: 'herbs', quantity: 3, weight: 7 }],
  shopkeeper: [{ item: 'canned_food', quantity: 3, weight: 10 }, { item: 'batteries', quantity: 2, weight: 7 }],
  teacher: [{ item: 'tea_tin', quantity: 1, weight: 7 }],
  constable: [{ item: 'revolver_rounds', quantity: 4, weight: 7 }, { item: 'shotgun_shells', quantity: 2, weight: 5 }],
  lighthouse_keeper: [{ item: 'lamp_oil', quantity: 2, weight: 10 }, { item: 'flare', quantity: 1, weight: 5 }],
  publican: [{ item: 'whiskey', quantity: 1, weight: 9 }, { item: 'empty_bottle', quantity: 3, weight: 5 }],
  drifter: [{ item: 'canned_food', quantity: 2, weight: 6 }, { item: 'lockpick_set', quantity: 1, weight: 2 }],
  ex_cultist: [{ item: 'salt', quantity: 3, weight: 8 }, { item: 'candle', quantity: 3, weight: 6 }],
};
/** What a tinkerer makes, from what, when the materials are in the stash. */
const TINKERED: readonly { from: ItemStack[]; into: ItemStack }[] = [
  { from: [{ item: 'cloth', quantity: 1 }], into: { item: 'bandage', quantity: 1 } },
  { from: [{ item: 'salt', quantity: 1 }, { item: 'candle', quantity: 1 }], into: { item: 'salt_ward', quantity: 1 } },
  { from: [{ item: 'scrap_wood', quantity: 1 }, { item: 'cloth', quantity: 1 }], into: { item: 'torch', quantity: 2 } },
];

function has(ctx: SimContext, kind: StructureKind): boolean {
  return ctx.state.base.structures.some((structure) => structure.kind === kind && structure.condition > 0);
}

/** Why a resident cannot take a job, or undefined when they can. */
export function jobRefusal(ctx: SimContext, survivor: SurvivorState, job: SurvivorJob): string | undefined {
  if (survivor.status !== 'resident') return 'They are not at the house.';
  if (job !== 'idle' && isIll(ctx, survivor)) return 'They are too ill.';
  if (job === 'garden' && !has(ctx, 'garden')) return 'There is no garden yet.';
  if (job === 'tinker' && !has(ctx, 'workbench')) return 'There is no workbench yet.';
  return undefined;
}

/** Sets a resident to work. */
export function assignJob(ctx: SimContext, survivorId: number, job: SurvivorJob): IntentResult {
  const survivor = findSurvivor(ctx.state, survivorId);
  if (!survivor) return refuse('There is no such person.');
  const refusal = jobRefusal(ctx, survivor, job);
  if (refusal) return refuse(refusal);
  survivor.job = job;
  return OK;
}

/** What the household should bring in on an ordinary day, for the base panel. */
export function expectedProduction(ctx: SimContext): string[] {
  return household(ctx).filter((s) => s.status === 'resident').map((resident) => {
    const first = resident.name.split(' ')[0]!;
    if (isIll(ctx, resident)) return `${first}: ill in bed`;
    return `${first}: ${{
      idle: 'resting', guard: 'adds to the defence of the house', scavenge: 'brings useful things from the empty houses',
      garden: has(ctx, 'garden') ? 'grows herbs and a little food' : 'has no garden to tend',
      tinker: has(ctx, 'workbench') ? 'repairs what is broken, and sometimes makes things' : 'has no bench to work at',
      nurse: 'heals the household',
    }[resident.job]}`;
  });
}

/** One resident's day, carried out. Returns the line for the morning report. */
export function doDaysWork(ctx: SimContext, resident: SurvivorState): string {
  const slots = personSlots(resident);
  const say = (lines: readonly string[], extra: Record<string, string> = {}): string => fill(ctx.rng.pick(lines), { ...slots, ...extra });
  if (isIll(ctx, resident)) return illDay(ctx, resident);
  switch (resident.job) {
    case 'scavenge': return scavenge(ctx, resident, say);
    case 'garden': {
      if (!has(ctx, 'garden')) return say(JOB_REPORTS.gardenNoPlot);
      const bonus = resident.profession === 'farmer' ? 1 : 0;
      const crop: ItemStack[] = [{ item: 'herbs', quantity: ctx.rng.int(1, 2) + bonus }, { item: 'preserves', quantity: 1 + bonus }];
      addToStash(ctx, crop);
      return say(JOB_REPORTS.garden, { items: listStacks(crop) });
    }
    case 'tinker': return tinker(ctx, resident, say);
    case 'nurse': return say(JOB_REPORTS.nurse);
    case 'guard': return say(JOB_REPORTS.guard);
    case 'idle':
      changeMorale(resident, MORALE.idleRest);
      return say(JOB_REPORTS.idle);
  }
}

type Say = (lines: readonly string[], extra?: Record<string, string>) => string;

function scavenge(ctx: SimContext, resident: SurvivorState, say: Say): string {
  const { rng } = ctx;
  if (rng.chance(SCAVENGE_HURT_CHANCE)) {
    // Bad enough to need a day in bed, never fatal: the house deserves to lose people to something it can see.
    resident.health = Math.max(5, resident.health - rng.int(12, 25));
    changeMorale(resident, -5);
    return say(JOB_REPORTS.scavengeHurt);
  }
  if (rng.chance(SCAVENGE_NOTHING_CHANCE)) return say(JOB_REPORTS.scavengeNothing);
  const finds = rollFinds(rng, resident.profession);
  addToStash(ctx, finds);
  return say(JOB_REPORTS.scavengeFound, { items: listStacks(finds) });
}

/** One or two different kinds of thing, leaning towards what the trade notices. */
export function rollFinds(rng: Rng, profession: SurvivorProfession): ItemStack[] {
  const table = [...COMMON_FINDS, ...(TRADE_FINDS[profession] ?? [])];
  const first = rng.pickWeighted(table, (find) => find.weight);
  const second = rng.pickWeighted(table.filter((find) => find.item !== first.item), (find) => find.weight);
  const finds = rng.chance(0.55) ? [first, second] : [first];
  return finds.map(({ item, quantity }) => ({ item, quantity: Math.max(1, rng.int(Math.ceil(quantity / 2), quantity)) }));
}

function tinker(ctx: SimContext, resident: SurvivorState, say: Say): string {
  const damaged = ctx.state.base.structures.filter((s) => s.condition < 100).sort((a, b) => a.condition - b.condition)[0];
  if (!has(ctx, 'workbench')) return say(JOB_REPORTS.tinkerIdle);
  if (damaged) {
    damaged.condition = Math.min(100, damaged.condition + TINKER_REPAIR + (resident.profession === 'mechanic' ? 15 : 0));
    return say(JOB_REPORTS.tinkerRepaired, { structure: STRUCTURES[damaged.kind].name.toLowerCase() });
  }
  const { stash } = ctx.state.base;
  const possible = TINKERED.filter(({ from }) => from.every((need) => countItem(stash, need.item) >= need.quantity));
  if (possible.length === 0 || !ctx.rng.chance(TINKER_CRAFT_CHANCE)) return say(JOB_REPORTS.tinkerIdle);
  const project = ctx.rng.pick(possible);
  for (const need of project.from) removeItem(stash, need.item, need.quantity);
  addToStash(ctx, [project.into]);
  return say(JOB_REPORTS.tinkerMade, { items: describeStack(project.into) });
}

function hasNurse(ctx: SimContext): boolean {
  return household(ctx).some((s) => s.status === 'resident' && s.job === 'nurse' && !isIll(ctx, s));
}

/** A day of the sickness: nursed through, or a day nearer the water. */
function illDay(ctx: SimContext, patient: SurvivorState): string {
  const slots = personSlots(patient);
  if (hasNurse(ctx) && ctx.rng.chance(has(ctx, 'infirmary') ? NURSE_CURE_CHANCE.withInfirmary : NURSE_CURE_CHANCE.alone)) {
    cureIllness(ctx, patient);
    return fill(NURSED_WELL, slots);
  }
  patient.health = Math.max(1, patient.health - ILLNESS_DAILY_DAMAGE);
  return fill(ILLNESS_WORSE, slots);
}

/** Overnight mending for everyone at the house. */
export function healHousehold(ctx: SimContext): void {
  const care = DAILY_HEALING.alone + (hasNurse(ctx) ? DAILY_HEALING.nurse : 0) + (has(ctx, 'infirmary') ? DAILY_HEALING.infirmary : 0);
  const amount = Math.round(care * difficultyOf(ctx.state).recovery);
  for (const resident of household(ctx)) {
    if (!isIll(ctx, resident)) resident.health = Math.min(resident.maxHealth, resident.health + amount);
  }
}

export function listStacks(stacks: readonly ItemStack[]): string {
  return listInProse(stacks.map(describeStack));
}

/** Food the household will eat, plainest first. */
export const MEALS = ['fresh_fish', 'canned_food', 'preserves'] as const;
