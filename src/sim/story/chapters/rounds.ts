/**
 * Walking less. Where a chapter's steps may be taken in any order, they are listed in an order that makes one round
 * of them: out from the house and on to the place, or back from the place with what was found. The player may do as he
 * likes; this is only the order in which the journal suggests it. Also reckons what lies on the way, for choosing whom to
 * ask and which papers and things to use.
 */
import { GridPoint, distance } from '../../../core/grid';
import type { SimContext } from '../../context';
import type { Ground } from './layout';
import type { ChapterStep } from './steps';

/**
 * How far out of his way a spot takes somebody who has to make a round of certain stops in any case. The first two are the ends of
 * his road, so that anything along it counts as near.
 */
export function outOfTheWay([start, end = start, ...others]: readonly GridPoint[], spot: GridPoint): number {
  const along = distance(start!, spot) + distance(spot, end!) - distance(start!, end!);
  return Math.min(along, ...[start!, end!, ...others].map((stop) => 2 * distance(stop, spot)));
}

/** The chapter's steps, with those that may be taken in any order put in the order of the shortest round. */
export function inAGoodOrder(ctx: SimContext, ground: Ground, steps: readonly ChapterStep[]): ChapterStep[] {
  const { sites, landmarks } = ctx.island;
  const house = sites[landmarks.familyHome]!.centre;
  const of = (movement: ChapterStep['movement']): ChapterStep[] => steps.filter((step) => step.movement === movement);
  const whereIs = ({ siteId }: ChapterStep): GridPoint => (siteId === null ? house : sites[siteId]!.centre);
  const opening = of('opening');
  return [
    ...opening, ...shortestRound(of('approach'), whereIs, opening.length > 0 ? whereIs(opening.at(-1)!) : house, ground.place.centre),
    ...of('place'), ...shortestRound(of('aftermath'), whereIs, ground.pieceSite.centre, null),
  ];
}

type WhereIs = (step: ChapterStep) => GridPoint;

/** As short a round as can be found without trying them all. */
function shortestRound(steps: readonly ChapterStep[], whereIs: WhereIs, start: GridPoint, end: GridPoint | null): ChapterStep[] {
  const lengthOf = (round: readonly ChapterStep[]): number => {
    const stops = [start, ...round.map(whereIs), ...(end ? [end] : [])];
    return stops.slice(1).reduce((sum, stop, index) => sum + distance(stops[index]!, stop), 0);
  };
  const starts = [[...steps], nearestFirst(steps, whereIs, start)];
  const rounds = starts.map((round) => improved(round, lengthOf));
  return rounds.reduce((best, round) => (lengthOf(round) < lengthOf(best) ? round : best));
}

/** Whatever is nearest of what can be done yet, over and over. */
function nearestFirst(steps: readonly ChapterStep[], whereIs: WhereIs, start: GridPoint): ChapterStep[] {
  const left = [...steps];
  const round: ChapterStep[] = [];
  for (let at = start; left.length > 0; at = whereIs(round.at(-1)!)) {
    const open = left.filter(({ needs }) => !needs?.some((need) => left.some(({ id }) => id === need)));
    const next = open.reduce((nearest, step) => (distance(at, whereIs(step)) < distance(at, whereIs(nearest)) ? step : nearest));
    round.push(...left.splice(left.indexOf(next), 1));
  }
  return round;
}

/** Moves one step, or a run of them, at a time to wherever it saves the most walking, until nothing more is to be saved. */
function improved(steps: readonly ChapterStep[], lengthOf: (round: readonly ChapterStep[]) => number): ChapterStep[] {
  let best = [...steps];
  for (;;) {
    const better = best.flatMap((_, from) => [1, 2, 3].flatMap((howMany) => {
      const run = best.slice(from, from + howMany);
      const others = best.filter((step) => !run.includes(step));
      return [...others, null].flatMap((_step, to) => [run, [...run].reverse()].map((moved) => [...others.slice(0, to), ...moved, ...others.slice(to)]));
    })).filter(isPossible).reduce((shortest, round) => (lengthOf(round) < lengthOf(shortest) - WORTH_CHANGING_FOR ? round : shortest), best);
    if (better === best) return best;
    best = better;
  }
}

/** Tiles below which one order is as good as another, so that rounding never sets the search going in circles. */
const WORTH_CHANGING_FOR = 0.01;

/** Whether nothing in a round comes before a thing that it needs. */
function isPossible(round: readonly ChapterStep[]): boolean {
  return round.every(({ needs }, index) => !needs?.some((need) => round.findIndex(({ id }) => id === need) > index));
}
