/**
 * Puts many games side by side: medians and ranges for the terminal, and the whole
 * account in Markdown for docs/PLAYTHROUGH.md. Nothing here is dated, so the same
 * survey always writes the same report but for the time it took to compute.
 */
import { DEFAULT_HUMAN_TIME, HumanTimeModel, OVERHEAD_CATEGORIES, totalOverhead } from './humanTime';
import type { PlaythroughOptions, PlaythroughResult } from './playthrough';
import { MILESTONES, SEGMENT_IDS, SegmentId, SegmentTally, emptyTally, estimatedSeconds } from './recorder';

/** Games played the same way on different seeds. */
export interface Batch {
  title: string;
  results: PlaythroughResult[];
}

/** How the same games come out for a quicker and a slower person, in median hours. */
export interface Sensitivity {
  profile: string;
  brisk: Spread | null;
  usual: Spread | null;
  unhurried: Spread | null;
}

export interface Survey {
  command: string;
  timeModel: HumanTimeModel;
  batches: Batch[];
  sensitivity: Sensitivity[];
}

export interface Spread {
  median: number;
  least: number;
  most: number;
}

const SECONDS_PER_HOUR = 3600;
const SEGMENT_NAMES: Record<SegmentId, string> = {
  act_one: 'Act I: arrival to setting out', 'chapter:light': 'Chapter: the light', 'chapter:chapel': 'Chapter: the chapel', 'chapter:wreck': 'Chapter: the wreck',
  'chapter:marsh': 'Chapter: the marsh', between_chapters: 'Between chapters', act_three: 'Act III: all four pieces to the ending',
  'side:people': 'Side: meeting people and their favours', 'side:radio': 'Side: radio and ferry', 'side:building': 'Side: building for comfort',
  'side:exploring': 'Side: searching off the road', upkeep: 'Upkeep: rest, stash, retreat',
};
/** The time after which a shortage is worth naming, in minutes. */
const SHORTAGE_WORTH_NAMING_MINUTES = 5;

/** The middle of some numbers and the two ends. Null when there are none. */
export function spreadOf(values: readonly number[]): Spread | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  const median = sorted.length % 2 === 1 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
  return { median, least: sorted[0]!, most: sorted.at(-1)! };
}

/** Whether a game got where it was meant to: its ending, or the checkpoint it was to stop at. */
export function isFinished(result: PlaythroughResult): boolean {
  return result.outcome.type === 'checkpoint' || result.outcome.type === 'ending' && result.ending === result.wantedEnding;
}

export function hoursOf(result: PlaythroughResult): number {
  return estimatedSeconds(result.total) / SECONDS_PER_HOUR;
}

/** The command that plays exactly one game again. */
export function reproduce(options: Pick<PlaythroughOptions, 'seed' | 'profile' | 'difficulty'> & { wantedEnding: string }): string {
  return `npm run playthrough -- --seed ${options.seed} --profile ${options.profile} --difficulty ${options.difficulty} --ending ${options.wantedEnding}`;
}

export function describeSpread(spread: Spread | null, digits = 1): string {
  if (!spread) return 'n/a';
  return `${spread.median.toFixed(digits)} (${spread.least.toFixed(digits)} to ${spread.most.toFixed(digits)})`;
}

/** What became of a game, in a few words. */
export function describeOutcome(result: PlaythroughResult): string {
  switch (result.outcome.type) {
    case 'ending': return isFinished(result) ? 'finished' : `ended early: ${result.ending}`;
    case 'checkpoint': return 'reached the checkpoint';
    case 'max_hours': return 'ran past the most hours allowed';
    case 'stuck': return `stuck (${result.outcome.kind}): ${result.outcome.reason}`;
    case 'crash': return `crashed: ${result.outcome.reason.split('\n')[0]}`;
  }
}

// ---------------------------------------------------------------------------
// Terminal
// ---------------------------------------------------------------------------

export function terminalLine(result: PlaythroughResult): string {
  const { total } = result;
  return `${result.seed.padEnd(12)} ${result.profile.padEnd(8)} ${result.difficulty.padEnd(9)} ${hoursOf(result).toFixed(2).padStart(6)} h est. `
    + `(${(total.simulatedSeconds / SECONDS_PER_HOUR).toFixed(2)} simulated)  day ${result.days}, level ${result.level}, `
    + `fights ${total.fightsWon}/${total.fightsFled}/${total.fightsLost}, ${result.wallSeconds.toFixed(0)} s  ${describeOutcome(result)}`;
}

export function terminalSummary(survey: Survey): string {
  const lines: string[] = [];
  for (const { title, results } of survey.batches) {
    const done = results.filter(isFinished);
    lines.push('', `${title}: ${done.length} of ${results.length} finished; estimated hours ${describeSpread(spreadOf(done.map(hoursOf)), 2)}`);
    for (const id of SEGMENT_IDS) {
      const spread = segmentHours(done, id);
      if (spread && spread.most > 0) lines.push(`  ${SEGMENT_NAMES[id].padEnd(42)} ${describeSpread(spread, 2)}`);
    }
    for (const result of results.filter((candidate) => candidate.impasse)) lines.push(`  ${result.seed}: ${describeOutcome(result)}`, `    ${result.impasse!.suspicion}`, `    ${reproduce(result)}`);
  }
  return lines.join('\n');
}

function segmentHours(results: readonly PlaythroughResult[], id: SegmentId): Spread | null {
  return spreadOf(results.map((result) => estimatedSeconds(result.segments[id] ?? emptyTally()) / SECONDS_PER_HOUR));
}

// ---------------------------------------------------------------------------
// Markdown
// ---------------------------------------------------------------------------

type Row = readonly (string | number)[];

function table(head: Row, rows: readonly Row[]): string {
  const line = (cells: Row): string => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...rows.map(line)].join('\n');
}

export function markdownReport(survey: Survey): string {
  const { batches } = survey;
  return [
    '# Playthrough survey',
    'Whole games played by the automated player in `src/autoplay`. Generated; run the command again rather than editing this file.',
    `Command: \`${survey.command}\``,
    '## The answer', answer(batches),
    '## How far to trust it', trust(survey),
    '## Hours by part of the game', 'Estimated hours: median (least to most), finished games only. Parts are charged by what the player was busy with, so they add up to the whole.', partsTable(batches),
    '## When things happen', 'Estimated hours from the start: median (least to most) over the games that got there.', milestonesTable(batches),
    '## What the time goes on', 'Median minutes per finished game. "Simulated" is what the game itself measured; the rest is the model of a person.', timeTable(batches),
    '## The course of a game', courseTable(batches),
    '## Each part in detail', ...batches.map(detailTable),
    '## Where the economy runs short', shortageTable(batches),
    '## What was left at the end', leftoverTable(batches),
    '## Games that did not finish', failures(batches),
    '## Suspected faults in the game', suspectedFaults(batches),
    '## Every game', gamesTable(batches),
    '## The time model', `Judgements, not measurements. ${isDefault(survey.timeModel) ? 'These are the defaults' : 'Some were changed for this run'}; see \`src/autoplay/humanTime.ts\`.`,
    table(['Constant', 'Value'], Object.entries(survey.timeModel).map(([name, value]) => [`\`${name}\``, value])),
    '## Where the automated player is not like a person', DIFFERENCES,
  ].join('\n\n') + '\n';
}

function isDefault(model: HumanTimeModel): boolean {
  return JSON.stringify(model) === JSON.stringify(DEFAULT_HUMAN_TIME);
}

const DIFFERENCES = [
  '- Routes come from the game\'s own path-finder, which knows the whole map, as tapping a far-off spot does for a person. Walks start only for places seen, marked on the map or named by a quest.',
  '- Once at a place where somebody is hiding, or where the last of some monsters are, he goes straight to them.',
  '- He leaves a box holding a piece of the seal alone until the story sends him to it, and keeps clear of the ritual site until then.',
  '- He never forgets a box he has seen, never misreads an objective, and never puts the game down and has to pick up the thread.',
  '- Time spent looking about, reading maps and wandering is added to the estimate but does not move the island\'s clock. A person would see more nights go by than the days given here.',
  '- He does not trade, take companions along except when a favour asks it, or read the running log and the tutorials.',
  '- He does not avoid fights by sneaking or going round. On the harder levels this makes him worse than a careful person, so his deaths there prove little.',
  '- He asks each person for the three favours of their own story and no more. The game goes on offering favours without end, and a person who enjoyed them could go on.',
].join('\n');

function answer(batches: readonly Batch[]): string {
  return table(['Games', 'Finished', 'Estimated hours', 'Of which simulated', 'Days on the island', 'Level'], batches.map(({ title, results }) => {
    const done = results.filter(isFinished);
    return [title, `${done.length} of ${results.length}`, describeSpread(spreadOf(done.map(hoursOf))),
      describeSpread(spreadOf(done.map((r) => r.total.simulatedSeconds / SECONDS_PER_HOUR))), describeSpread(spreadOf(done.map((r) => r.days)), 0),
      describeSpread(spreadOf(done.map((r) => r.level)), 0)];
  }));
}

function trust({ sensitivity }: Survey): string {
  const paragraphs = ['The simulated part is exact for the route taken. The rest is a model of a person that nobody has checked against one.'];
  if (sensitivity.length > 0) {
    paragraphs.push(
      'The same games timed for a brisk player and for an unhurried one, who differ from the usual in every constant at once:',
      table(['Profile', 'Brisk', 'Usual', 'Unhurried'], sensitivity.map((s) => [s.profile, describeSpread(s.brisk), describeSpread(s.usual), describeSpread(s.unhurried)])),
    );
  }
  return paragraphs.join('\n\n');
}

function partsTable(batches: readonly Batch[]): string {
  const rows = SEGMENT_IDS.map((id) => [SEGMENT_NAMES[id], ...batches.map(({ results }) => describeSpread(segmentHours(results.filter(isFinished), id), 2))]);
  return table(['Part', ...batches.map((batch) => batch.title)], rows);
}

function milestonesTable(batches: readonly Batch[]): string {
  const rows = MILESTONES.map((milestone) => [milestone.replace(/_/g, ' '), ...batches.map(({ results }) =>
    describeSpread(spreadOf(results.flatMap((result) => result.milestones[milestone] ? [result.milestones[milestone].estimatedSeconds / SECONDS_PER_HOUR] : [])), 2))]);
  return table(['Moment', ...batches.map((batch) => batch.title)], rows);
}

function medianOf(results: readonly PlaythroughResult[], measure: (result: PlaythroughResult) => number, digits = 0): string {
  return spreadOf(results.map(measure))?.median.toFixed(digits) ?? 'n/a';
}

function timeTable(batches: readonly Batch[]): string {
  const minutes = (batch: Batch, measure: (tally: SegmentTally) => number): string => medianOf(batch.results.filter(isFinished), (result) => measure(result.total) / 60);
  return table(['', ...batches.map((batch) => batch.title)], [
    ['Simulated', ...batches.map((batch) => minutes(batch, (tally) => tally.simulatedSeconds))],
    ...OVERHEAD_CATEGORIES.map((category) => [`Added for ${category}`, ...batches.map((batch) => minutes(batch, (tally) => tally.overhead[category]))]),
    ['Added in all', ...batches.map((batch) => minutes(batch, (tally) => totalOverhead(tally.overhead)))],
  ]);
}

function courseTable(batches: readonly Batch[]): string {
  const measures: [string, (result: PlaythroughResult) => number][] = [
    ['Tiles walked', (r) => r.total.tilesWalked], ['Fights won', (r) => r.total.fightsWon], ['Fights fled', (r) => r.total.fightsFled], ['Fights lost', (r) => r.total.fightsLost],
    ['Collapses', (r) => r.total.collapses], ['Damage taken', (r) => r.total.damageTaken], ['Sanity lost', (r) => r.total.sanityLost],
    ['Items used', (r) => Object.values(r.total.itemsUsed).reduce((sum, count) => sum + count, 0)], ['Notes read', (r) => r.total.notesRead],
    ['Containers opened', (r) => r.containersInAll - r.containersUnopened], ['Containers never opened', (r) => r.containersUnopened], ['Places never visited', (r) => r.sitesUnvisited.length],
    ['People met', (r) => r.peopleMet], ['People lost', (r) => r.peopleLost], ['Living at the house at the end', (r) => r.residents], ['Favours done', (r) => r.favoursDone], ['Favours failed', (r) => r.favoursFailed],
    ['Structures built', (r) => r.structures.length], ['Night attacks', (r) => r.nightAttacks.length], ['Perk points unspent', (r) => r.unspentPerkPoints],
    ['Nights slept waiting for scavengers', (r) => r.nightsWaited],
  ];
  return `Medians over finished games.\n\n${table(['', ...batches.map((batch) => batch.title)], measures.map(([name, measure]) => [name, ...batches.map((batch) => medianOf(batch.results.filter(isFinished), measure))]))}\n\nNight attacks over all games: ${nightAttacks(batches)}.`;
}

function nightAttacks(batches: readonly Batch[]): string {
  const counts = new Map<string, number>();
  for (const attack of batches.flatMap((batch) => batch.results.flatMap((result) => result.nightAttacks))) counts.set(attack, (counts.get(attack) ?? 0) + 1);
  return [...counts].map(([outcome, count]) => `${outcome.replace(/_/g, ' ')} ${count}`).join(', ') || 'none';
}

/** One table for each way of playing: what every part of the game held. */
function detailTable({ title, results }: Batch): string {
  const done = results.filter(isFinished);
  if (done.length === 0) return `### ${title}\n\nNo game was finished.`;
  const rows = SEGMENT_IDS.flatMap((id) => {
    const median = (measure: (tally: SegmentTally) => number, digits = 0): string => medianOf(done, (result) => measure(result.segments[id] ?? emptyTally()), digits);
    if (!done.some((result) => result.segments[id])) return [];
    return [[SEGMENT_NAMES[id], median((t) => t.simulatedSeconds / 60), median((t) => totalOverhead(t.overhead) / 60), median((t) => t.gameMinutes / 1440, 1), median((t) => t.tilesWalked),
      median((t) => t.fightsWon + t.fightsFled + t.fightsLost), median((t) => t.damageTaken), median((t) => t.sanityLost), median((t) => t.containersOpened), median((t) => t.notesRead)]];
  });
  return `### ${title}\n\n${table(['Part (medians)', 'Simulated min', 'Added min', 'Game days', 'Tiles', 'Fights', 'Damage', 'Sanity lost', 'Containers', 'Notes'], rows)}`;
}

function shortageTable(batches: readonly Batch[]): string {
  const rows = batches.flatMap(({ title, results }) => {
    const waits = new Map<string, number[]>();
    for (const result of results) for (const [what, seconds] of Object.entries(result.total.waitingOn)) waits.set(what, [...(waits.get(what) ?? []), seconds / 60]);
    return [...waits].map(([what, minutes]) => ({ what, minutes, total: minutes.reduce((sum, m) => sum + m, 0) }))
      .filter(({ minutes }) => Math.max(...minutes) >= SHORTAGE_WORTH_NAMING_MINUTES).sort((a, b) => b.total - a.total)
      .map(({ what, minutes }) => [title, what, `${minutes.length} of ${results.length}`, describeSpread(spreadOf(minutes), 0)]);
  });
  if (rows.length === 0) return `Nothing was ever wanting for as long as ${SHORTAGE_WORTH_NAMING_MINUTES} minutes.`;
  return `Estimated minutes spent looking for something needed (that kept him ${SHORTAGE_WORTH_NAMING_MINUTES} minutes or more in at least one game). The median is over the games that were short of it.\n\n${table(['Games', 'Short of', 'How many games', 'Minutes'], rows)}`;
}

function leftoverTable(batches: readonly Batch[]): string {
  const items = [...new Set(batches.flatMap((batch) => batch.results.flatMap((result) => Object.keys(result.leftOver))))] as (keyof PlaythroughResult['leftOver'])[];
  return `Median quantity in the pack and at the house. The player throws away what he has far too much of, so high numbers are cut off.\n\n${table(['Item', ...batches.map((batch) => batch.title)],
    items.map((item) => [item.replace(/_/g, ' '), ...batches.map((batch) => medianOf(batch.results.filter(isFinished), (result) => result.leftOver[item] ?? 0))]))}`;
}

function failures(batches: readonly Batch[]): string {
  const failed = batches.flatMap((batch) => batch.results).filter((result) => !isFinished(result));
  if (failed.length === 0) return 'Every game was finished.';
  return failed.map((result) => [
    `- **${result.seed}** (${result.profile}, ${result.difficulty}, ${result.wantedEnding}), after ${hoursOf(result).toFixed(1)} estimated hours: ${describeOutcome(result)}`,
    ...(result.impasse ? [
      `  - ${result.impasse.suspicion}`, `  - Quest: ${result.impasse.quest}; step: ${result.impasse.step}`,
      `  - At (${result.impasse.tile.x}, ${result.impasse.tile.y}) on day ${result.impasse.day}, ${result.impasse.intention}`,
      ...(result.impasse.recentRefusals.length > 0 ? [`  - Lately refused: ${result.impasse.recentRefusals.join('; ')}`] : []),
    ] : []),
    `  - \`${reproduce(result)}\``,
  ].join('\n')).join('\n');
}

/** What this survey measured, and what was noticed by hand while the player was being written. */
function suspectedFaults(batches: readonly Batch[]): string {
  const bySeed = new Map(batches.flatMap((batch) => batch.results.map((result) => [result.seed, result.strayPages] as const)));
  const strays = [...bySeed.values()];
  const withStrays = strays.filter((count) => count > 0).length;
  return [
    `- On ${withStrays} of ${strays.length} seeds at least one of the uncle's three pages, which the ending needs, lies well outside the place the quest marks for it (${strays.reduce((sum, count) => sum + count, 0)} pages in all).`,
    ...NOTICED_BY_HAND,
  ].join('\n');
}

/** Kept by hand: take a line out when it has been dealt with. */
const NOTICED_BY_HAND = [
  '- The radio set, and so the `escaped` ending, needs 6 electronics. Many islands hold fewer in all their containers, and then the only other source is a mechanic living at the house and sent out to scavenge, which the game never says.',
  '- `addToStash` drops what does not fit in a full stash, while the morning report still says it was brought home.',
  '- A diary page left in an opened container and taken out again still counts as finding another page. (The same fault with the stash is mended.)',
];

function gamesTable(batches: readonly Batch[]): string {
  return table(['Seed', 'Profile', 'Difficulty', 'Ending sought', 'Hours', 'Simulated', 'Days', 'Level', 'Won/fled/lost', 'Structures', 'Outcome'], batches.flatMap(({ results }) => results.map((r) => [
    r.seed, r.profile, r.difficulty, r.wantedEnding.replace(/_/g, ' '), hoursOf(r).toFixed(2), (r.total.simulatedSeconds / SECONDS_PER_HOUR).toFixed(2), r.days, r.level,
    `${r.total.fightsWon}/${r.total.fightsFled}/${r.total.fightsLost}`, r.structures.length, describeOutcome(r),
  ])));
}
