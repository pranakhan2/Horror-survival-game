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
 *          --final plain|name_it|two_voices|betrayer_holds|stay_behind
 *                                         how to shut the gate, if it is offered (plain)
 *          --guardians as_he_is|words|fight
 *                                         how to deal with what guards the pieces (as the profile would)
 *          --calls when_shown|on_the_chance
 *                                         whether he calls on people only when they have something to say (when_shown)
 *          --workers N                    games played side by side (as many as there are processors)
 *          --until <moment>               stop at a milestone, e.g. house_reached
 *          --max-hours N                  estimated hours after which a game is given up (60)
 *          --step seconds                 simulation step (0.1, the most the game allows)
 *          --time name=value              change one constant of the time model; may be repeated
 *          --time-file model.json         change several
 *          --json out.json   --report path.md   --no-report   --quiet
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { FINAL_WAYS } from '../src/autoplay/hands';
import { BRISK_HUMAN_TIME, HumanTimeModel, UNHURRIED_HUMAN_TIME, humanTimeWith } from '../src/autoplay/humanTime';
import { DEFAULT_MAX_HOURS, DEFAULT_STEP_SECONDS, PlaythroughOptions, PlaythroughResult, playThrough } from '../src/autoplay/playthrough';
import { PROFILE_NAMES, ProfileName } from '../src/autoplay/profiles';
import { MILESTONES } from '../src/autoplay/recorder';
import { Batch, Sensitivity, Survey, hoursOf, isFinished, markdownReport, spreadOf, terminalLine, terminalSummary } from '../src/autoplay/report';

const DIFFICULTIES = ['wanderer', 'islander', 'harrowed'] as const;
const ENDINGS = ['ritual_undone', 'escaped', 'joined_the_fog'] as const;
const GUARDIAN_WAYS = ['as_he_is', 'words', 'fight'] as const;
const CALLING_WAYS = ['when_shown', 'on_the_chance'] as const;
const DEFAULT_SEED_COUNT = 5;
const DEFAULT_REPORT = 'docs/PLAYTHROUGH.md';

type Way = Pick<PlaythroughOptions, 'profile' | 'difficulty' | 'ending' | 'final' | 'guardians' | 'calls'> & { seeds: number };

/** What `--full` plays. */
const FULL_SURVEY: readonly Way[] = [
  { profile: 'direct', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', seeds: 20 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'escaped', seeds: 15 },
  { profile: 'typical', difficulty: 'wanderer', ending: 'joined_the_fog', seeds: 5 },
  { profile: 'typical', difficulty: 'islander', ending: 'ritual_undone', seeds: 10 },
  { profile: 'typical', difficulty: 'harrowed', ending: 'ritual_undone', seeds: 10 },
  { profile: 'typical', difficulty: 'islander', ending: 'escaped', seeds: 10 },
  { profile: 'typical', difficulty: 'islander', ending: 'ritual_undone', guardians: 'fight', seeds: 10 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', final: 'name_it', seeds: 10 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', final: 'two_voices', seeds: 5 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', final: 'betrayer_holds', seeds: 5 },
  { profile: 'thorough', difficulty: 'wanderer', ending: 'ritual_undone', final: 'stay_behind', seeds: 5 },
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
  workers: number;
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
    else if (['seeds', 'seed', 'profile', 'difficulty', 'ending', 'until', 'max-hours', 'step', 'json', 'report', 'final', 'guardians', 'calls', 'workers'].includes(name)) values.set(name, value);
    else throw new Error(`There is no option --${name}`);
  }
  const seeds = positive(values.get('seeds'), DEFAULT_SEED_COUNT, '--seeds');
  const profile = values.get('profile') ?? 'typical';
  const profiles: readonly ProfileName[] = profile === 'all' ? PROFILE_NAMES : [oneOf(PROFILE_NAMES, profile, '--profile')];
  const difficulty = oneOf(DIFFICULTIES, values.get('difficulty') ?? 'wanderer', '--difficulty');
  const ending = oneOf(ENDINGS, values.get('ending') ?? 'ritual_undone', '--ending');
  const final = oneOf(FINAL_WAYS, values.get('final') ?? 'plain', '--final');
  const guardians = oneOf(GUARDIAN_WAYS, values.get('guardians') ?? 'as_he_is', '--guardians');
  const calls = oneOf(CALLING_WAYS, values.get('calls') ?? 'when_shown', '--calls');
  const seed = values.get('seed');
  const until = values.get('until');
  const isPartial = seed !== undefined || until !== undefined;
  return {
    ways: flags.has('full') ? [...FULL_SURVEY] : profiles.map((name) => ({ profile: name, difficulty, ending, final, guardians, calls, seeds })),
    seedNames: seed === undefined ? null : [seed],
    timeModel: humanTimeWith(timeChanges),
    stepSeconds: positive(values.get('step'), DEFAULT_STEP_SECONDS, '--step'),
    maxHours: positive(values.get('max-hours'), DEFAULT_MAX_HOURS, '--max-hours'),
    until: until === undefined ? null : oneOf(MILESTONES, until, '--until'),
    jsonPath: values.get('json') ?? null,
    // One game, or part of one, is no survey: it does not replace the report unless asked to.
    reportPath: flags.has('no-report') ? null : values.get('report') ?? (isPartial ? null : DEFAULT_REPORT),
    workers: positive(values.get('workers'), availableParallelism(), '--workers'),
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

/** The games one way of playing comes to. */
function gamesOf(way: Way, options: Arguments, timeModel: HumanTimeModel): PlaythroughOptions[] {
  const names = options.seedNames ?? Array.from({ length: way.seeds }, (_, index) => `play-${index + 1}`);
  const { seeds: _, ...how } = way;
  return names.map((seed) => ({ ...how, seed, timeModel, stepSeconds: options.stepSeconds, maxHours: options.maxHours, until: options.until ?? null }));
}

/** Plays every way of playing, several games at once, and sorts the results back into batches. */
async function playAll(ways: readonly { way: Way; timeModel: HumanTimeModel }[], options: Arguments): Promise<Batch[]> {
  const games = ways.map(({ way, timeModel }) => gamesOf(way, options, timeModel));
  const results = await playSideBySide(games.flat(), options);
  let next = 0;
  return ways.map(({ way }, index) => ({ title: titleOf(way), results: results.slice(next, (next += games[index]!.length)) }));
}

async function playSideBySide(games: readonly PlaythroughOptions[], { workers, isQuiet }: Arguments): Promise<PlaythroughResult[]> {
  const results: PlaythroughResult[] = [];
  const finish = (index: number, result: PlaythroughResult): void => {
    results[index] = result;
    if (!isQuiet) console.log(terminalLine(result));
  };
  if (games.length === 1 || workers === 1) {
    games.forEach((game, index) => finish(index, playThrough(game)));
    return results;
  }
  const folder = mkdtempSync(join(tmpdir(), 'playthrough-'));
  let next = 0;
  const work = async (): Promise<void> => {
    while (next < games.length) {
      const index = next++;
      finish(index, await playElsewhere(games[index]!, join(folder, `${index}.json`)));
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(workers, games.length) }, work));
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
  return results;
}

/** Plays one game in a process of its own, which leaves the result where the instructions were. */
async function playElsewhere(game: PlaythroughOptions, path: string): Promise<PlaythroughResult> {
  writeFileSync(path, JSON.stringify(game));
  const code = await new Promise<number | null>((done, fail) => {
    spawn('npx', ['vite-node', 'tools/playthrough.ts', ONE_GAME, path], { stdio: ['ignore', 'ignore', 'inherit'] }).on('error', fail).on('close', done);
  });
  if (code !== 0) throw new Error(`The game on seed ${game.seed} could not be played: its process ended with ${code}`);
  return JSON.parse(readFileSync(path, 'utf8')) as PlaythroughResult;
}

/** Said to a process that is to play a single game and nothing more. */
const ONE_GAME = '--one-game';

function titleOf({ profile, difficulty, ending, final = 'plain', guardians = 'as_he_is', calls = 'when_shown' }: Way): string {
  const asides = [
    ...(difficulty === 'wanderer' ? [] : [difficulty]), ...(ending === 'ritual_undone' ? [] : [ending.replace(/_/g, ' ')]),
    ...(final === 'plain' ? [] : [final.replace(/_/g, ' ')]), ...(guardians === 'as_he_is' ? [] : [`guardians: ${guardians}`]), ...(calls === 'when_shown' ? [] : ['calls on the chance']),
  ];
  return asides.length === 0 ? profile : `${profile} (${asides.join(', ')})`;
}

/** Plays the plain games again with a quicker and a slower person's constants. */
async function measureSensitivity(ways: readonly Way[], batches: readonly Batch[], options: Arguments): Promise<Sensitivity[]> {
  const hours = (batch: Batch) => spreadOf(batch.results.filter(isFinished).map(hoursOf));
  const plain = ways.flatMap((way, index) => (titleOf(way) === way.profile ? [{ way, usual: batches[index]! }] : []));
  const again = (timeModel: HumanTimeModel) => playAll(plain.map(({ way }) => ({ way, timeModel })), { ...options, isQuiet: true });
  const brisk = await again(BRISK_HUMAN_TIME);
  const unhurried = await again(UNHURRIED_HUMAN_TIME);
  return plain.map(({ way, usual }, index) => ({ profile: way.profile, brisk: hours(brisk[index]!), usual: hours(usual), unhurried: hours(unhurried[index]!) }));
}

/** Where the results were written is nobody else's business, and no part of how to get them again. */
function withoutOutputOptions(words: readonly string[]): string[] {
  const takesPath = (word: string | undefined): boolean => word === '--json' || word === '--report' || word === '--workers';
  return words.filter((word, index) => !takesPath(word) && !takesPath(words[index - 1]) && word !== '--quiet');
}

async function main(): Promise<void> {
  if (process.argv[2] === ONE_GAME) {
    const path = process.argv[3]!;
    writeFileSync(path, JSON.stringify(playThrough(JSON.parse(readFileSync(path, 'utf8')) as PlaythroughOptions)));
    return;
  }
  const options = readArguments(process.argv.slice(2));
  const batches = await playAll(options.ways.map((way) => ({ way, timeModel: options.timeModel })), options);
  const survey: Survey = {
    command: ['npm run playthrough --', ...withoutOutputOptions(process.argv.slice(2))].join(' '),
    timeModel: options.timeModel, batches, sensitivity: options.isFull ? await measureSensitivity(options.ways, batches, options) : [],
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

main().catch((problem: unknown) => {
  console.error(problem instanceof Error ? problem.message : String(problem));
  process.exitCode = 1;
});
