/**
 * Plays whole games without a screen and reports how long they would take a person.
 *
 *   npm run playthrough -- --seeds 5 --profile typical
 *   npm run playthrough -- --seed play-3 --profile thorough      one game, in detail; writes no report
 *   npm run playthrough -- --full                                the standard survey behind docs/PLAYTHROUGH.md
 *
 * Options: --seeds N | --seed name        --profile direct|typical|thorough|all
 *          --difficulty wanderer|islander|harrowed
 *          --ending ritual_undone|escaped|joined_the_fog
 *          --until <moment>               stop at a milestone, e.g. house_reached
 *          --max-hours N                  estimated hours after which a game is given up (60)
 *          --step seconds                 simulation step (0.1, the most the game allows)
 *          --time name=value              change one constant of the time model; may be repeated
 *          --time-file model.json         change several
 *          --json out.json   --report path.md   --no-report   --quiet
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BRISK_HUMAN_TIME, HumanTimeModel, UNHURRIED_HUMAN_TIME, humanTimeWith } from '../src/autoplay/humanTime';
import { DEFAULT_MAX_HOURS, DEFAULT_STEP_SECONDS, PlaythroughOptions, playThrough } from '../src/autoplay/playthrough';
import { PROFILE_NAMES, ProfileName } from '../src/autoplay/profiles';
import { MILESTONES, } from '../src/autoplay/recorder';
import { Batch, Sensitivity, Survey, hoursOf, isFinished, markdownReport, spreadOf, terminalLine, terminalSummary } from '../src/autoplay/report';

const DIFFICULTIES = ['wanderer', 'islander', 'harrowed'] as const;
const ENDINGS = ['ritual_undone', 'escaped', 'joined_the_fog'] as const;
const DEFAULT_SEED_COUNT = 5;
const DEFAULT_REPORT = 'docs/PLAYTHROUGH.md';

type Way = Pick<PlaythroughOptions, 'profile' | 'difficulty' | 'ending'> & { seeds: number };

/** What `--full` plays. */
const FULL_SURVEY: readonly Way[] = [
  { profile: 'direct', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'escaped', seeds: 10 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'joined_the_fog', seeds: 5 },
  { profile: 'typical', difficulty: 'islander', ending: 'ritual_undone', seeds: 10 },
  { profile: 'typical', difficulty: 'harrowed', ending: 'ritual_undone', seeds: 10 },
];

interface Arguments {
  ways: Way[];
  seedNames: string[] | null;
  timeModel: HumanTimeModel;
  stepSeconds: number;
  maxHours: number;
  until: PlaythroughOptions['until'];
  jsonPath: string | null;
  reportPath: string | null;
  isQuiet: boolean;
  isFull: boolean;
}

function readArguments(words: readonly string[]): Arguments {
  const values = new Map<string, string>();
  const flags = new Set<string>();
  const timeChanges: Record<string, unknown> = {};
  for (let i = 0; i < words.length; i++) {
    const name = words[i]!.replace(/^--/, '');
    if (['quiet', 'full', 'no-report'].includes(name)) { flags.add(name); continue; }
    const value = words[++i];
    if (!words[i - 1]!.startsWith('--') || value === undefined) throw new Error(`Cannot make sense of "${words[i - 1]}"`);
    if (name === 'time') {
      const [key, number] = value.split('=');
      timeChanges[key!] = Number(number);
    } else if (name === 'time-file') Object.assign(timeChanges, JSON.parse(readFileSync(value, 'utf8')));
    else if (['seeds', 'seed', 'profile', 'difficulty', 'ending', 'until', 'max-hours', 'step', 'json', 'report'].includes(name)) values.set(name, value);
    else throw new Error(`There is no option --${name}`);
  }
  const seeds = positive(values.get('seeds'), DEFAULT_SEED_COUNT, '--seeds');
  const profile = values.get('profile') ?? 'typical';
  const profiles: readonly ProfileName[] = profile === 'all' ? PROFILE_NAMES : [oneOf(PROFILE_NAMES, profile, '--profile')];
  const difficulty = oneOf(DIFFICULTIES, values.get('difficulty') ?? 'wanderer', '--difficulty');
  const ending = oneOf(ENDINGS, values.get('ending') ?? 'ritual_undone', '--ending');
  const seed = values.get('seed');
  const until = values.get('until');
  const isPartial = seed !== undefined || until !== undefined;
  return {
    ways: flags.has('full') ? [...FULL_SURVEY] : profiles.map((name) => ({ profile: name, difficulty, ending, seeds })),
    seedNames: seed === undefined ? null : [seed],
    timeModel: humanTimeWith(timeChanges),
    stepSeconds: positive(values.get('step'), DEFAULT_STEP_SECONDS, '--step'),
    maxHours: positive(values.get('max-hours'), DEFAULT_MAX_HOURS, '--max-hours'),
    until: until === undefined ? null : oneOf(MILESTONES, until, '--until'),
    jsonPath: values.get('json') ?? null,
    // One game, or part of one, is no survey: it does not replace the report unless asked to.
    reportPath: flags.has('no-report') ? null : values.get('report') ?? (isPartial ? null : DEFAULT_REPORT),
    isQuiet: flags.has('quiet'), isFull: flags.has('full'),
  };
}

function positive(text: string | undefined, fallback: number, option: string): number {
  const value = text === undefined ? fallback : Number(text);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${option} needs a number above 0`);
  return value;
}

function oneOf<Choice extends string>(choices: readonly Choice[], value: string, option: string): Choice {
  const found = choices.find((choice) => choice === value);
  if (!found) throw new Error(`${option} is one of: ${choices.join(', ')}`);
  return found;
}

function play(way: Way, options: Arguments, timeModel: HumanTimeModel, isQuiet: boolean): Batch {
  const names = options.seedNames ?? Array.from({ length: way.seeds }, (_, index) => `play-${index + 1}`);
  const results = names.map((seed) => {
    const { profile, difficulty, ending } = way;
    const result = playThrough({ seed, profile, difficulty, ending, timeModel, stepSeconds: options.stepSeconds, maxHours: options.maxHours, until: options.until });
    if (!isQuiet) console.log(terminalLine(result));
    return result;
  });
  return { title: titleOf(way), results };
}

function titleOf({ profile, difficulty, ending }: Way): string {
  const asides = [...(difficulty === 'wanderer' ? [] : [difficulty]), ...(ending === 'ritual_undone' ? [] : [ending.replace(/_/g, ' ')])];
  return asides.length === 0 ? profile : `${profile} (${asides.join(', ')})`;
}

/** Plays the plain games again with a quicker and a slower person's constants. */
function measureSensitivity(ways: readonly Way[], batches: readonly Batch[], options: Arguments): Sensitivity[] {
  const hours = (batch: Batch) => spreadOf(batch.results.filter(isFinished).map(hoursOf));
  return ways.flatMap((way, index) => (way.difficulty !== 'wanderer' || way.ending !== 'ritual_undone' ? [] : [{
    profile: way.profile,
    brisk: hours(play(way, options, BRISK_HUMAN_TIME, true)), usual: hours(batches[index]!), unhurried: hours(play(way, options, UNHURRIED_HUMAN_TIME, true)),
  }]));
}

/** Where the results were written is nobody else's business, and no part of how to get them again. */
function withoutOutputOptions(words: readonly string[]): string[] {
  const takesPath = (word: string | undefined): boolean => word === '--json' || word === '--report';
  return words.filter((word, index) => !takesPath(word) && !takesPath(words[index - 1]) && word !== '--quiet');
}

function main(): void {
  const options = readArguments(process.argv.slice(2));
  const batches = options.ways.map((way) => play(way, options, options.timeModel, options.isQuiet));
  const survey: Survey = {
    command: ['npm run playthrough --', ...withoutOutputOptions(process.argv.slice(2))].join(' '),
    timeModel: options.timeModel, batches, sensitivity: options.isFull ? measureSensitivity(options.ways, batches, options) : [],
  };
  console.log(terminalSummary(survey));
  if (options.seedNames) {
    for (const { results: [result] } of batches) {
      for (const [name, moment] of Object.entries(result!.milestones)) console.log(`  ${(moment.estimatedSeconds / 3600).toFixed(2).padStart(6)} h  day ${moment.day}, level ${moment.level}  ${name}`);
      if (result!.impasse) console.log(JSON.stringify(result!.impasse, null, 2));
    }
  }
  if (options.jsonPath) writeFileSync(resolve(options.jsonPath), JSON.stringify(survey, null, 2));
  if (options.reportPath) {
    writeFileSync(resolve(options.reportPath), markdownReport(survey));
    console.log(`\nReport written to ${options.reportPath}`);
  }
}

try {
  main();
} catch (problem) {
  console.error(problem instanceof Error ? problem.message : String(problem));
  process.exitCode = 1;
}
