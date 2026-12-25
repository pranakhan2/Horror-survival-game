/**
 * Puts many games side by side: medians and ranges for the terminal, and the whole
 * account in Markdown for docs/PLAYTHROUGH.md. Nothing here is dated, so the same
 * survey always writes the same report but for the time it took to compute.
 */
import { DEFAULT_HUMAN_TIME, HumanTimeModel, OVERHEAD_CATEGORIES, totalOverhead } from './humanTime';
import type { PlaythroughResult } from './playthrough';
import { MILESTONES, SEGMENT_IDS, SegmentId, SegmentTally, addTallies, emptyTally, estimatedSeconds } from './recorder';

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
  'chapter:radio': 'Chapter: the mast', dock: 'The ferry and the dock', rite: 'The rite, and joining the seal',
  'side:stories': 'Side: people\'s own stories', 'side:encounters': 'Side: encounters', 'side:evidence': 'Side: evidence and beliefs',
  'side:people': 'Side: meeting people and their favours', 'side:building': 'Side: building for comfort',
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
export function reproduce({ seed, profile, difficulty, wantedEnding, story }: PlaythroughResult): string {
  const extras = [story.finalWanted === 'plain' ? '' : ` --final ${story.finalWanted}`, story.guardiansWanted === 'as_he_is' ? '' : ` --guardians ${story.guardiansWanted}`, story.callsWanted === 'when_shown' ? '' : ` --calls ${story.callsWanted}`];
  return `npm run playthrough -- --seed ${seed} --profile ${profile} --difficulty ${difficulty} --ending ${wantedEnding}${extras.join('')}`;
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
    '## The chapters by telling', tellingsTable(batches),
    '## What the chapters are made of', chapterMakeUp(batches), tellingMakeUp(batches), chapterStepsTable(batches), movementsTable(batches),
    '## Strands', strandsTable(batches),
    '## Calls that came to nothing', callsTable(batches),
    '## People and encounters', peopleTables(batches),
    '## Puzzles', puzzlesTable(batches),
    '## Guardians and the dock', fightsTable(batches),
    '## Ways of shutting the gate', finalsTable(batches),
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
  '- He reads every paper once and remembers it word for word. Whether he takes a puzzle\'s paper at its word first is decided by a die weighted by profile, and having thought it through he still gets it wrong three times in ten (half that once the journal has helped). He never enters the same wrong order twice.',
  '- He picks answers in conversations and encounters by the fall of a die, and the clock charges him the same for each.',
  '- The time charged to a chapter is only what he spent on its steps. Boxes and papers he went through at the same places are charged to searching, and so on.',
  '- Told in words that a curio wants a certain hour or no lamp, he understands at once.',
  '- Once at a place where somebody is hiding, or where the last of some monsters are, he goes straight to them.',
  '- He leaves a box holding a piece of the seal alone until the story sends him to it, and keeps clear of the ritual site until then.',
  '- When one step ends at a curio and a puzzle opens at the same one, he sets to work without looking at it again, and so misses what is to be seen there. The interface shows a person the scene.',
  '- He never forgets a box he has seen, never misreads an objective, and never puts the game down and has to pick up the thread.',
  '- Time spent looking about, reading maps and wandering is added to the estimate but does not move the island\'s clock. A person would see more nights go by than the days given here.',
  '- He trades only for a thing he has looked everywhere for. He does not take companions along except when a favour asks it, nor read the running log and the tutorials.',
  '- He does not avoid fights by sneaking or going round. On the harder levels this makes him worse than a careful person, so his deaths there prove little.',
  '- He stops asking a person for favours after three. The game goes on offering them, and a person who enjoyed them could go on.',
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

// ---------------------------------------------------------------------------
// The story: what was dealt, and what came of it
// ---------------------------------------------------------------------------

/** Groups things by a name, in order of name. */
function grouped<Thing>(things: readonly Thing[], nameOf: (thing: Thing) => string): [string, Thing[]][] {
  const groups = new Map<string, Thing[]>();
  for (const thing of things) groups.set(nameOf(thing), [...(groups.get(nameOf(thing)) ?? []), thing]);
  return [...groups].sort(([a], [b]) => a.localeCompare(b));
}

const everyGame = (batches: readonly Batch[]): PlaythroughResult[] => batches.flatMap((batch) => batch.results);

const TELLING_MILESTONES = { light: 'light', chapel: 'chapel', wreck: 'wreck', marsh: 'marsh', radio: 'mast' } as const;

/** Each telling of each chapter: how often it was dealt, begun and finished, and how long it took. */
function tellingsTable(batches: readonly Batch[]): string {
  const dealt = everyGame(batches).flatMap((result) => (Object.keys(TELLING_MILESTONES) as (keyof typeof TELLING_MILESTONES)[]).map((ground) => {
    const name = TELLING_MILESTONES[ground];
    return {
      telling: result.story.tellings[ground] ?? 'none', seed: result.seed, minutes: estimatedSeconds(result.segments[`chapter:${ground}`] ?? emptyTally()) / 60,
      isDone: result.milestones[`${name}_done`] !== undefined, isBegun: (result.segments[`chapter:${ground}`]?.simulatedSeconds ?? 0) > 0, isGameFinished: isFinished(result),
    };
  }));
  const rows = grouped(dealt, ({ telling }) => telling).map(([telling, games]) => {
    const begun = games.filter((game) => game.isBegun);
    const done = begun.filter((game) => game.isDone);
    return [telling, new Set(games.map(({ seed }) => seed)).size, begun.length, done.length, begun.filter((game) => !game.isDone && game.isGameFinished).length, describeSpread(spreadOf(done.map(({ minutes }) => minutes)), 0)];
  });
  return `Over every game. Minutes are what the chapter's own steps took. The mast can be left alone or left off, and so can chapters by someone who sails away.\n\n${table(['Telling', 'Seeds dealt it', 'Games that worked at it', 'Finished it', 'Not finished, though the game was', 'Minutes'], rows)}`;
}

const CHAPTER_SEGMENTS = ['chapter:light', 'chapter:chapel', 'chapter:wreck', 'chapter:marsh'] as const satisfies readonly SegmentId[];

/** Whether the four chapters are thinking and reading, or only walking and searching. */
function chapterMakeUp(batches: readonly Batch[]): string {
  const sums = batches.map(({ results }) => results.filter(isFinished).map((result) => addTallies(CHAPTER_SEGMENTS.map((id) => result.segments[id] ?? emptyTally()))));
  const parts: [string, (tally: SegmentTally) => number][] = [
    ['Reading', (t) => t.overhead.reading], ['Working out and deciding', (t) => t.overhead.thinking],
    ['Walking, simulated and added', (t) => t.walkingSeconds + t.overhead.walking],
    ['Fighting, simulated standing still and added', (t) => t.simulatedSeconds - t.walkingSeconds + t.overhead.fighting],
    ['Menus and looking round', (t) => t.overhead.menus + t.overhead.looking], ['All of it', estimatedSeconds],
    ['Of all of it, while something was wanting', (t) => Object.values(t.waitingOn).reduce((sum, seconds) => sum + seconds, 0)],
  ];
  return `Median minutes a finished game spent on the four chapters' own steps, all together. Boxes, papers and curios gone through at the same places for their own sake are not in it.\n\n${table(['', ...batches.map(({ title }) => title)],
    parts.map(([name, measure]) => [name, ...sums.map((tallies) => spreadOf(tallies.map((tally) => measure(tally) / 60))?.median.toFixed(0) ?? 'n/a')]))}`;
}

function chapterStepsTable(batches: readonly Batch[]): string {
  const steps = everyGame(batches).filter(isFinished).flatMap((result) => result.story.steps);
  const rows = grouped(steps, ({ kind }) => kind).map(([kind, some]) => {
    const seconds = some.map((step) => step.seconds);
    return [kind, some.length, describeSpread(spreadOf(seconds.map((s) => s / 60))), `${((100 * seconds.reduce((a, b) => a + b, 0)) / steps.reduce((sum, step) => sum + step.seconds, 0)).toFixed(0)}%`];
  });
  return `By kind of step, the mast included, over all finished games. A step's time runs from the one before it and so includes the walk there.\n\n${table(['Kind', 'Steps done', 'Minutes for one', 'Share of chapter time'], rows)}`;
}

function callsTable(batches: readonly Batch[]): string {
  const rows = batches.map(({ title, results }) => {
    const done = results.filter(isFinished);
    const over = (measure: (result: PlaythroughResult) => number, digits = 1): string => describeSpread(spreadOf(done.map(measure)), digits);
    const emptyHours = (result: PlaythroughResult): number => result.story.calls.emptySeconds / SECONDS_PER_HOUR;
    return [title, over(({ story }) => story.calls.made, 0), over(({ story }) => story.calls.empty, 0), over(emptyHours, 2), over((result) => hoursOf(result) - emptyHours(result))];
  });
  return `He calls on somebody only when they have more of their story to tell or a favour to ask, both of which the interface shows over their heads. \`--calls on_the_chance\` makes him go round everybody he knows instead.\n\n${table(['Games', 'Calls', 'With nothing new', 'Hours on those', 'Hours of the game without them'], rows)}`;
}

/** The same reckoning for one telling at a time: what a chapter asks of the player, chapter by chapter. */
function tellingMakeUp(batches: readonly Batch[]): string {
  const minutes = (tallies: readonly SegmentTally[], measure: (tally: SegmentTally) => number): string => describeSpread(spreadOf(tallies.map((tally) => measure(tally) / 60)), 0);
  const rows = batches.map(({ title, results }) => {
    const tallies = results.filter(isFinished).flatMap((result) => CHAPTER_SEGMENTS.flatMap((id) => result.segments[id] ?? []));
    const walking = (t: SegmentTally): number => t.walkingSeconds + t.overhead.walking;
    return [title, tallies.length, minutes(tallies, estimatedSeconds), minutes(tallies, walking), minutes(tallies, (t) => t.overhead.reading), minutes(tallies, (t) => t.overhead.thinking),
      minutes(tallies, (t) => estimatedSeconds(t) - walking(t) - t.overhead.reading - t.overhead.thinking)];
  });
  return `One of the four chapters, in median minutes.\n\n${table(['', 'Chapters played', 'In all', 'Walking', 'Reading', 'Working out and deciding', 'Everything else'], rows)}`;
}

/** Where in a chapter the walking is. */
function movementsTable(batches: readonly Batch[]): string {
  const chapters = everyGame(batches).filter(isFinished).flatMap((result) => grouped(result.story.steps, ({ ground, movement }) => `${ground}: ${movement}`)
    .map(([name, steps]) => ({ name, tiles: sum(steps, ({ tiles }) => tiles), walking: sum(steps, ({ walkingSeconds }) => walkingSeconds) / 60, all: sum(steps, ({ seconds }) => seconds) / 60 })));
  const rows = grouped(chapters, ({ name }) => name).map(([name, some]) => [name, some.length, describeSpread(spreadOf(some.map(({ tiles }) => tiles)), 0),
    describeSpread(spreadOf(some.map(({ walking }) => walking)), 0), describeSpread(spreadOf(some.map(({ all }) => all)), 0)]);
  return `Where the walking is: making ready and finding out (opening and approach), the place itself, and what comes of it (aftermath).\n\n${table(['Movement', 'Games', 'Tiles walked', 'Minutes walking', 'Minutes in all'], rows)}`;
}

function sum<Thing>(things: readonly Thing[], measure: (thing: Thing) => number): number {
  return things.reduce((total, thing) => total + measure(thing), 0);
}

function strandsTable(batches: readonly Batch[]): string {
  const strands = everyGame(batches).filter(isFinished).flatMap((result) => grouped(result.story.steps.filter(({ strand }) => strand !== null), ({ strand }) => strand!)
    .map(([strand, steps]) => ({ strand: `${steps[0]!.ground}: ${strand}`, seed: result.seed, count: steps.length, minutes: steps.reduce((sum, step) => sum + step.seconds, 0) / 60 })));
  const rows = grouped(strands, ({ strand }) => strand).map(([strand, games]) => [
    strand, new Set(games.map(({ seed }) => seed)).size, games.length, describeSpread(spreadOf(games.map(({ count }) => count)), 0), describeSpread(spreadOf(games.map(({ minutes }) => minutes)), 0),
  ]);
  return `Two are woven into each of the four chapters; their minutes are part of the telling's. A game that sails away may have left one half done.\n\n${table(['Strand', 'Seeds dealt it', 'Games', 'Steps', 'Minutes'], rows)}`;
}

function peopleTables(batches: readonly Batch[]): string {
  const sociable = everyGame(batches).filter((result) => isFinished(result) && result.profile !== 'direct');
  const roles = grouped(sociable.flatMap((result) => result.story.roles.map((role) => ({ ...role, profile: result.profile }))), ({ role }) => role).map(([role, dealt]) => {
    const heard = dealt.filter(({ scenesPlayed }) => scenesPlayed > 0);
    const isComplete = dealt.filter(({ outcome }) => outcome !== null).length;
    return [role.replace(/_/g, ' '), dealt.length, heard.length, isComplete, describeSpread(spreadOf(heard.map(({ scenesPlayed }) => scenesPlayed)), 0), describeSpread(spreadOf(heard.map(({ seconds }) => seconds / 60)), 0)];
  });
  const met = grouped(sociable.flatMap((result) => Object.entries(result.story.encounters)), ([id]) => id);
  const beliefs = grouped(sociable.flatMap((result) => Object.entries(result.story.beliefs)), ([subject]) => subject);
  const count = spreadOf(sociable.map((result) => Object.keys(result.story.encounters).length));
  return [
    'Finished games of the typical and thorough players. The minutes are for all time spent on that person\'s account, walking there included.',
    table(['Part in the story', 'Games', 'Any of it heard', 'Came to an outcome', 'Scenes', 'Minutes'], roles),
    `Encounters in a game: ${describeSpread(count, 0)}; ${met.length} different ones met. Median seconds for one: ${spreadOf(met.flatMap(([, times]) => times.map(([, seconds]) => seconds)))?.median.toFixed(0) ?? 'n/a'}.`,
    `How often "What I believe" came to a conclusion: ${beliefs.map(([subject, found]) => `${subject} ${found.filter(([, belief]) => belief !== null).length} of ${found.length}`).join('; ')}.`,
  ].join('\n\n');
}

type TriedPuzzle = PlaythroughResult['story']['puzzles'][number];

/** How the puzzles went, by the kind of mistake in the paper, by the kind of player, and one by one. */
function puzzlesTable(batches: readonly Batch[]): string {
  const tried = everyGame(batches).flatMap((result) => result.story.puzzles.map((puzzle) => ({ ...puzzle, profile: result.profile, difficulty: result.difficulty })));
  const share = (some: readonly TriedPuzzle[], isSo: (puzzle: TriedPuzzle) => boolean): string => `${((100 * some.filter(isSo).length) / some.length).toFixed(0)}%`;
  const HEAD = ['Tried', 'Entered the paper\'s order', 'Right the first time', 'Could be reasoned out', 'Hints: none', 'one', 'two', 'all three', 'Solved by reasoning', 'by the journal', 'by a guess', 'Never solved', 'Attempts'];
  const cells = (some: readonly TriedPuzzle[]): Row => [some.length, share(some, (p) => p.trustedPaperAt !== null), share(some, (p) => p.attempts === 1 && p.solvedBy !== null), share(some, (p) => p.reasonedAt !== null),
    ...[0, 1, 2, 3].map((hints) => share(some, (p) => p.hints === hints)), share(some, (p) => p.solvedBy === 'reasoning'), share(some, (p) => p.solvedBy === 'the journal'), share(some, (p) => p.solvedBy === 'a guess'),
    some.filter((p) => p.solvedBy === null).length, describeSpread(spreadOf(some.map(({ attempts }) => attempts)), 0)];
  const by = (what: string, nameOf: (puzzle: (typeof tried)[number]) => string): string => table([what, ...HEAD], grouped(tried, nameOf).map(([name, some]) => [name, ...cells(some)]));
  return ['No paper states an answer. Each is worked out by setting the paper against something seen at the place or heard from a person; the game is never asked.',
    by('Mistake in the paper', ({ flaw }) => flaw ?? 'not understood'), by('Player', ({ profile, difficulty }) => `${profile}, ${difficulty}`), by('Puzzle', ({ puzzle }) => puzzle)].join('\n\n');
}

/** Every fight with a guardian or at the dock, by difficulty. */
function fightsTable(batches: readonly Batch[]): string {
  const fights = everyGame(batches).flatMap((result) => result.story.fightsThatCount.map((fight) => ({ ...fight, key: `${result.difficulty}: ${fight.over.replace('guardian:', 'guardian of the ')}` })));
  const rows = grouped(fights, ({ key }) => key).map(([key, some]) => {
    const count = (outcome: string): number => some.filter((fight) => fight.outcome === outcome).length;
    return [key, some.length, count('victory'), count('fled'), count('defeat')];
  });
  const met = grouped(everyGame(batches).flatMap((result) => result.story.guardians), ({ ground }) => ground)
    .map(([ground, some]) => `${ground} ${some.filter(({ way }) => way === 'words').length} of ${some.length}`).join(', ');
  return `One guardian can take several fights, and nothing here was fought twice for the count. Settled some other way than by fighting: ${met || 'none'}.\n\n${table(['Fight', 'Fought', 'Won', 'Fled', 'Lost'], rows)}`;
}

function finalsTable(batches: readonly Batch[]): string {
  const atTheAltar = everyGame(batches).filter((result) => result.story.finalWaysOffered.length > 0);
  const ways = [...new Set(atTheAltar.flatMap((result) => result.story.finalWaysOffered))].sort();
  const rows = ways.map((way) => [way.replace(/_/g, ' '), `${atTheAltar.filter((result) => result.story.finalWaysOffered.includes(way)).length} of ${atTheAltar.length}`,
    atTheAltar.filter((result) => result.story.finalWaysTaken.includes(way)).length,
    atTheAltar.filter((result) => result.story.finalWaysTaken.at(-1) === way && isFinished(result)).length]);
  return `Over every game that came to the altar to shut the gate.\n\n${table(['Way', 'Offered', 'Taken', 'Game ended on it'], rows)}`;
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
const NOTICED_BY_HAND: readonly string[] = [
];

function gamesTable(batches: readonly Batch[]): string {
  return table(['Seed', 'Profile', 'Difficulty', 'Ending sought', 'Hours', 'Simulated', 'Days', 'Level', 'Won/fled/lost', 'Structures', 'Outcome'], batches.flatMap(({ results }) => results.map((r) => [
    r.seed, r.profile, r.difficulty, r.wantedEnding.replace(/_/g, ' '), hoursOf(r).toFixed(2), (r.total.simulatedSeconds / SECONDS_PER_HOUR).toFixed(2), r.days, r.level,
    `${r.total.fightsWon}/${r.total.fightsFled}/${r.total.fightsLost}`, r.structures.length, describeOutcome(r),
  ])));
}
