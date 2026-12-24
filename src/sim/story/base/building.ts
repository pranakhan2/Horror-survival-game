/** Building and mending on the plots around the family home, and how well it all holds. */
import type { ItemStack, StructureDef } from '../../../content/defs';
import { STRUCTURE_KINDS, StructureKind } from '../../../content/ids';
import { STRUCTURES } from '../../../content/structures';
import { BUILD_LINES } from '../../../content/text/baseText';
import type { SimContext } from '../../context';
import type { BuildingFortification, SurvivorState } from '../../types';
import { IntentResult, OK, changeHouseholdMorale, countOwned, refuse, takeFromPackAndStash } from '../effects';
import { FLAGS, flagSet } from '../flags';
import { writeJournal } from '../journal';
import { capitalise, fill } from '../phrases';
import { distanceFromHome } from '../places';
import { adjustedCost } from '../progression';
import { bedCapacity, household, isIll } from '../survivors';
import {
  ARMED_GUARD_BONUS, BUILD_REACH, GUARD_DEFENCE, HOUSE_DEFENCE, LIGHTHOUSE_DEFENCE, MORALE, REPAIR_COST_CONDITION_PER_WOOD,
} from '../tuning';
import { fortificationDefence } from './barricade';
import { expectedProduction } from './jobs';

export interface BuildOption {
  def: StructureDef;
  /** What it will really take, perks included; show this rather than `def.cost`. */
  cost: ItemStack[];
  canBuild: boolean;
  /** What is still short, counting pack and stash together. */
  missing: ItemStack[];
  unmetRequirements: StructureKind[];
  alreadyBuilt: boolean;
}

/** The build menu: every structure, and what stands in its way. */
export function buildOptions(ctx: SimContext): BuildOption[] {
  const built = new Set(ctx.state.base.structures.map((structure) => structure.kind));
  return STRUCTURE_KINDS.map((kind) => {
    const def = STRUCTURES[kind];
    const cost = adjustedCost(ctx.state, def.cost);
    const missing = cost
      .map(({ item, quantity }) => ({ item, quantity: quantity - countOwned(ctx, item) }))
      .filter(({ quantity }) => quantity > 0);
    const unmetRequirements = def.requires.filter((needed) => !built.has(needed));
    const alreadyBuilt = built.has(kind);
    const canBuild = ctx.state.base.established && !alreadyBuilt && missing.length === 0 && unmetRequirements.length === 0;
    return { def, cost, canBuild, missing, unmetRequirements, alreadyBuilt };
  });
}

/** Puts up a structure on a free plot, paying from the pack and then the stash. */
export function buildStructure(ctx: SimContext, kind: StructureKind, plotId: number): IntentResult {
  const reach = reachRefusal(ctx);
  if (reach) return refuse(reach);
  const option = buildOptions(ctx).find(({ def }) => def.kind === kind)!;
  if (option.alreadyBuilt) return refuse('You have already built one.');
  if (!ctx.island.buildPlots.some((plot) => plot.id === plotId)) return refuse('There is no room to build there.');
  if (ctx.state.base.structures.some((structure) => structure.plotId === plotId)) return refuse('Something already stands there.');
  if (option.unmetRequirements.length > 0) return refuse(`You need this first: ${option.unmetRequirements.map((k) => STRUCTURES[k].name.toLowerCase()).join(', ')}.`);
  if (!takeFromPackAndStash(ctx, option.cost)) return refuse('You have not got the materials.');
  ctx.state.base.structures.push({ kind, plotId, condition: 100 });
  const slots = { structure: option.def.name.toLowerCase() };
  ctx.events.emit('log', { text: `The ${slots.structure} is finished.`, tone: 'good' });
  writeJournal(ctx, 'event', fill(BUILD_LINES.title, slots), capitalise(fill(ctx.rng.pick(BUILD_LINES.texts), slots)));
  changeHouseholdMorale(ctx, MORALE.structureBuilt);
  ctx.events.emit('structureBuilt', { kind, plotId });
  return OK;
}

/** What it would take to make a damaged structure whole. */
export function repairCost(condition: number): ItemStack[] {
  const wood = Math.ceil((100 - condition) / REPAIR_COST_CONDITION_PER_WOOD);
  return wood > 0 ? [{ item: 'scrap_wood', quantity: wood }, { item: 'nails', quantity: wood }] : [];
}

export function repairStructure(ctx: SimContext, kind: StructureKind): IntentResult {
  const reach = reachRefusal(ctx);
  if (reach) return refuse(reach);
  const structure = ctx.state.base.structures.find((candidate) => candidate.kind === kind);
  if (!structure) return refuse('There is nothing there to mend.');
  if (structure.condition >= 100) return refuse('It is as sound as it is going to be.');
  if (!takeFromPackAndStash(ctx, repairCost(structure.condition))) return refuse('You need wood and nails to mend it.');
  structure.condition = 100;
  ctx.events.emit('log', { text: `You mend the ${STRUCTURES[kind].name.toLowerCase()}.`, tone: 'good' });
  return OK;
}

function reachRefusal(ctx: SimContext): string | null {
  if (ctx.state.combat) return 'Not in the middle of this.';
  if (!ctx.state.base.established) return 'You have no house to build at yet.';
  return distanceFromHome(ctx, ctx.state.player.tile) > BUILD_REACH ? 'You have to be at the house.' : null;
}

/** How well the house would stand a bad night: walls, bars and boards, wards, lamps, and people awake. */
export function baseDefence(ctx: SimContext): number {
  const structures = ctx.state.base.structures.reduce((sum, { kind, condition }) => sum + STRUCTURES[kind].defence * (condition / 100), 0);
  const guards = household(ctx)
    .filter((s) => s.status === 'resident' && s.job === 'guard' && !isIll(ctx, s))
    .reduce((sum, guard) => sum + GUARD_DEFENCE + (guard.weapon ? ARMED_GUARD_BONUS : 0), 0);
  const light = flagSet(ctx.state, FLAGS.lighthouseLit) ? LIGHTHOUSE_DEFENCE : 0;
  return Math.round(HOUSE_DEFENCE + fortificationDefence(ctx) + structures + guards + light);
}

export interface BaseSummary {
  established: boolean;
  defence: number;
  /** The house's own barricades: the bar on the door (0 when unbarred) and boards on the windows. */
  fortification: BuildingFortification;
  beds: { used: number; total: number };
  /** Everyone with a bed, whether at home or out. */
  residents: { survivor: SurvivorState; isIll: boolean }[];
  structures: { def: StructureDef; condition: number; plotId: number; repairCost: ItemStack[] }[];
  /** Plots still free to build on. */
  freePlotIds: number[];
  /** One line per resident on what a day of their work brings. */
  dailyProduction: string[];
  averageMorale: number;
}

/** Everything the base panel shows. */
export function baseSummary(ctx: SimContext): BaseSummary {
  const people = household(ctx);
  const { structures, established } = ctx.state.base;
  return {
    established,
    defence: baseDefence(ctx),
    fortification: { ...(ctx.state.fortifications[ctx.island.familyHomeBuildingId] ?? { doorStrength: 0, windowsBoarded: false }) },
    beds: { used: people.length, total: bedCapacity(ctx) },
    residents: people.map((survivor) => ({ survivor, isIll: isIll(ctx, survivor) })),
    structures: structures.map(({ kind, condition, plotId }) => ({ def: STRUCTURES[kind], condition, plotId, repairCost: repairCost(condition) })),
    freePlotIds: ctx.island.buildPlots.map((plot) => plot.id).filter((id) => !structures.some((s) => s.plotId === id)),
    dailyProduction: expectedProduction(ctx),
    averageMorale: people.length === 0 ? 0 : Math.round(people.reduce((sum, s) => sum + s.morale, 0) / people.length),
  };
}
