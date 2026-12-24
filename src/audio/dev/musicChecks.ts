/**
 * Checks on the written music rather than its sound: runs the conductor against silent
 * players at many times real speed, and looks at the notes it hands out.
 */
import { createMood, readMood, type Mood } from '../ambience/mood';
import type { AudioConditions } from '../conditions';
import { Conductor, type Ensemble } from '../music/conductor';
import type { Cue } from '../music/cues';
import type { Gesture } from '../music/gestures';
import { HYMN } from '../music/hymn';
import { MODES, TONIC_MIDI, type ModeName } from '../music/modes';
import type { Note } from '../music/score';
import { SITE_COLOURS } from '../music/siteColours';
import { CALM_DAY } from './measure';

const STEP_SECONDS = 0.1;
const SIMULATED_SECONDS = 600;
const SEEDS = [1, 1928, 1978, 46];
/** Gaps shorter than this between notes are part of the phrase, not silence. */
const PHRASE_GAP_SECONDS = 1;

interface PlayedNote { note: Note; startTime: number; cue: Cue | null }

/** Players who write down what they are given and make no sound. */
class SilentEnsemble implements Ensemble<number> {
  readonly played: PlayedNote[] = [];
  cueNow: () => Cue | null = () => null;
  private strips = 0;
  openStrip(): number { return this.strips++; }
  closeStrip(): void { /* nothing is sounding */ }
  tidy(): void { /* nothing to tidy */ }
  play(note: Note, startTime: number): void {
    this.played.push({ note, startTime, cue: this.cueNow() });
  }
}

/** What one state of the game should sound like on paper. */
interface Expectation {
  name: string;
  conditions: Partial<AudioConditions>;
  cueName: Cue['name'];
  /** Modes its unaltered notes may come from. */
  mode: ModeName;
  /** Range allowed for the share of time with a tune in it. */
  melodyShare?: readonly [number, number];
}

const NIGHT = { hourOfDay: 1 };
export const EXPECTATIONS: readonly Expectation[] = [
  { name: 'explore, day', conditions: {}, cueName: 'exploreDay', mode: 'dorian', melodyShare: [0.4, 0.6] },
  { name: 'explore, night', conditions: NIGHT, cueName: 'exploreNight', mode: 'aeolian', melodyShare: [0.34, 0.6] },
  { name: 'home', conditions: { atHomeBase: true }, cueName: 'home', mode: 'major', melodyShare: [0.35, 0.65] },
  { name: 'shelter', conditions: { inShelter: true }, cueName: 'shelter', mode: 'aeolian', melodyShare: [0.2, 0.5] },
  { name: 'near ritual', conditions: { nearRitualSite: 0.9 }, cueName: 'nearRitual', mode: 'phrygian' },
  { name: 'uneasy (sanity 0.3)', conditions: { sanity: 0.3 }, cueName: 'uneasy', mode: 'dorian' },
  { name: 'uneasy (sanity 0.16)', conditions: { sanity: 0.16 }, cueName: 'uneasy', mode: 'dorian' },
  { name: 'remembering (sanity 0.02)', conditions: { sanity: 0.02 }, cueName: 'remembering', mode: 'major' },
  { name: 'stalked', conditions: { stalked: true }, cueName: 'stalked', mode: 'phrygian' },
  { name: 'combat, ordinary', conditions: { inCombat: true, combatIntensity: 0.6, threatKind: 'thrall' }, cueName: 'combat', mode: 'phrygian' },
  { name: 'combat, Deep One', conditions: { inCombat: true, combatIntensity: 0.6, threatKind: 'tide_horror' }, cueName: 'combat', mode: 'phrygian' },
  { name: 'combat, a Colour', conditions: { inCombat: true, combatIntensity: 0.6, threatKind: 'whisperer' }, cueName: 'combat', mode: 'outside' },
  { name: 'combat, Unravelled', conditions: { inCombat: true, combatIntensity: 0.6, threatKind: 'unraveled' }, cueName: 'combat', mode: 'phrygian' },
  ...(Object.keys(SITE_COLOURS) as (keyof typeof SITE_COLOURS)[]).map((siteKind): Expectation => ({
    name: `site: ${siteKind}`, conditions: { siteKind }, cueName: 'exploreDay', mode: SITE_COLOURS[siteKind].mode, melodyShare: [0.36, 0.64],
  })),
];

export interface CheckResult {
  name: string;
  notes: number;
  /** Share of time with a tune sounding. */
  melodyShare: number;
  /** Notes marked as deliberately outside the mode. */
  altered: number;
  /** Notes taken from the hymn. */
  hymnNotes: number;
  failures: string[];
}

export function checkEveryState(): CheckResult[] {
  return [...EXPECTATIONS.map(checkState), ...checkGestures(), checkManyChanges(), checkStall()];
}

function checkState(expectation: Expectation): CheckResult {
  const played: PlayedNote[] = [];
  let share = 0;
  const failures: string[] = [];
  for (const seed of SEEDS) {
    const run = perform(seed, SIMULATED_SECONDS, () => ({ ...CALM_DAY, ...expectation.conditions }));
    played.push(...run);
    share += melodyShare(run, SIMULATED_SECONDS) / SEEDS.length;
    if (run.some(({ cue }) => cue?.name !== expectation.cueName)) failures.push(`seed ${seed}: wrong cue`);
  }
  const strays = played.filter(({ note }) => !note.altered && !isInMode(note.midi, expectation.mode));
  if (strays.length > 0) failures.push(`${strays.length} unmarked notes outside ${expectation.mode}`);
  if (expectation.melodyShare && (share < expectation.melodyShare[0] || share > expectation.melodyShare[1])) failures.push('melody share out of range');
  return summarise(expectation.name, played, share, failures);
}

/** The hymn must appear, note for note, in each of its guises. */
function checkGestures(): CheckResult[] {
  const hymnLengths: readonly [string, Gesture, number][] = [
    ['gesture: arrival', { kind: 'arrival' }, HYMN.length],
    ['ending: joined (whole)', { kind: 'ending', ending: 'joined_the_fog' }, HYMN.length],
    ['ending: escaped (broken off)', { kind: 'ending', ending: 'escaped' }, 8],
    ['ending: seal (answered)', { kind: 'ending', ending: 'ritual_undone' }, 5],
  ];
  return hymnLengths.map(([name, gesture, expected]) => {
    const played = perform(1, 40, () => CALM_DAY, { atSeconds: 1, gesture });
    const heard = new Set(played.map(({ note }) => note.hymnIndex).filter((index) => index !== undefined));
    const failures = heard.size === expected ? [] : [`expected ${expected} hymn notes, heard ${heard.size}`];
    const isHealed = gesture.kind === 'ending' && gesture.ending === 'joined_the_fog';
    if (isHealed && played.some(({ note }) => note.altered || !isInMode(note.midi, 'major'))) failures.push('not consonant');
    return summarise(name, played, melodyShare(played, 40), failures);
  });
}

/** Ten minutes of the mood changing every few seconds: nothing should break, and nothing should pile up. */
function checkManyChanges(): CheckResult {
  const changes = EXPECTATIONS.map((expectation) => ({ ...CALM_DAY, ...expectation.conditions }));
  const played = perform(7, SIMULATED_SECONDS, (time) => changes[Math.floor(time / 4.3) % changes.length] ?? CALM_DAY);
  return summarise('changes every 4.3 s', played, melodyShare(played, SIMULATED_SECONDS), played.length === 0 ? ['nothing was played'] : []);
}

/** The game freezes for three seconds in every ten; no note may be scheduled in the past, or in a heap. */
function checkStall(): CheckResult {
  const isStalled = (time: number): boolean => time % 10 > 7;
  const played = perform(3, 120, () => ({ ...CALM_DAY, inCombat: true, combatIntensity: 0.8 }), undefined, isStalled);
  const perInstant = new Map<string, number>();
  for (const { startTime } of played) perInstant.set(startTime.toFixed(2), (perInstant.get(startTime.toFixed(2)) ?? 0) + 1);
  const heap = Math.max(...perInstant.values());
  return summarise('stalling frames', played, 0, heap > 12 ? [`${heap} notes on one instant`] : []);
}

function perform(
  seed: number, seconds: number, conditionsAt: (time: number) => AudioConditions,
  cue?: { atSeconds: number; gesture: Gesture }, isStalled: (time: number) => boolean = () => false,
): PlayedNote[] {
  const ensemble = new SilentEnsemble();
  const conductor = new Conductor(ensemble, 0, seed);
  ensemble.cueNow = () => conductor.currentCue;
  const mood: Mood = createMood();
  let gesturePending = cue !== undefined;
  for (let time = 0; time < seconds; time += STEP_SECONDS) {
    if (isStalled(time)) continue;
    readMood(conditionsAt(time), mood);
    if (cue && gesturePending && time >= cue.atSeconds) {
      gesturePending = false;
      conductor.play(cue.gesture, time);
    }
    const before = ensemble.played.length;
    conductor.update(mood, STEP_SECONDS, time);
    if (ensemble.played.slice(before).some(({ startTime }) => startTime < time)) throw new Error('a note was scheduled in the past');
  }
  return ensemble.played;
}

function isInMode(midi: number, mode: ModeName): boolean {
  const pitchClass = (((midi - TONIC_MIDI) % 12) + 12) % 12;
  return (MODES[mode] as readonly number[]).includes(pitchClass);
}

/** The share of the time during which some melodic note is sounding. */
function melodyShare(played: readonly PlayedNote[], seconds: number): number {
  const spans = played.filter(({ note }) => note.role === 'melody')
    .map(({ note, startTime }) => [startTime, startTime + note.seconds] as const).sort(([one], [other]) => one - other);
  let covered = 0;
  let coveredUntil = 0;
  for (const [start, end] of spans) {
    const from = start - coveredUntil < PHRASE_GAP_SECONDS ? coveredUntil : start;
    covered += Math.max(0, end - Math.max(from, coveredUntil));
    coveredUntil = Math.max(coveredUntil, end);
  }
  return Math.min(1, covered / seconds);
}

function summarise(name: string, played: readonly PlayedNote[], share: number, failures: string[]): CheckResult {
  return {
    name, failures, melodyShare: share, notes: played.length, altered: played.filter(({ note }) => note.altered).length,
    hymnNotes: played.filter(({ note }) => note.hymnIndex !== undefined).length,
  };
}
