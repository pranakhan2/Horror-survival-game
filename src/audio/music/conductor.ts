/**
 * The conductor: decides when the music changes, asks a composer for more whenever the
 * page runs out, and hands notes to the players a little before they are due. It deals
 * only in times and note numbers, so it can be checked without making a sound.
 */
import { Rng } from '../../core/rng';
import type { Mood } from '../ambience/mood';
import { createComposer } from './composers';
import { chooseCue, isSameCue, isUrgent, type Cue, type CueName, type Threat } from './cues';
import { composeGesture, type Gesture } from './gestures';
import { TONIC_MIDI } from './modes';
import { chance, type Composer, type Moment, type Note, type Passage } from './score';

/** The players, as the conductor sees them. A strip is one cue's own fader, so that cues can cross. */
export interface Ensemble<Strip> {
  openStrip(now: number, fadeInSeconds: number, level: number): Strip;
  closeStrip(strip: Strip, now: number, fadeOutSeconds: number): void;
  /** Plays a note at an absolute time on the audio clock. */
  play(note: Note, startTime: number, strip: Strip): void;
  /** Tidies away whatever has finished. */
  tidy(now: number): void;
}

interface QueuedNote<Strip> { note: Note; startTime: number; strip: Strip }

/** Notes are given to the audio clock this far ahead, so that a stalled frame is not a missed beat. */
const LOOK_AHEAD_SECONDS = 1.1;
/** A note missed by more than this is let go. */
const FORGIVEN_LATENESS_SECONDS = 0.08;
const RESTART_MARGIN_SECONDS = 0.08;
/** Walking along a boundary must not make the music flicker: a calm change has to last before it is believed. */
const SECONDS_BEFORE_CALM_CHANGE = 3;
const SECONDS_BEFORE_URGENT_CHANGE = 0.25;

/** How long one cue takes to give way to the next. */
const CROSSFADE_SECONDS = { intoCombat: 2, intoStalked: 2.5, calm: 5.5 };
/** Between two calm cues the new one waits for the old one's last note to thin out. */
const CALM_ENTRY_DELAY_SECONDS = { shortest: 2, longest: 6 };

/**
 * How loudly each cue is played, as linear gain. Set by measurement so that calm music lies a
 * little under the wind and sea, and a fight comes out over them.
 */
const CALM_LEVEL: Readonly<Record<Exclude<CueName, 'combat'>, number>> = {
  exploreDay: 0.33, exploreNight: 0.6, home: 0.36, shelter: 0.55, uneasy: 0.45, remembering: 1, nearRitual: 0.75, stalked: 0.5,
};
const COMBAT_LEVEL: Readonly<Record<Threat, number>> = { ordinary: 0.8, deepOne: 0.65, colour: 0.8, unravelled: 0.7 };
const GESTURE_LEVEL = 0.6;

/** The most a player's tuning can wander when sanity is gone. */
const WORST_DETUNE_CENTS = 45;
const WORST_WRONG_NOTE_CHANCE = 0.22;
/** To those who remember, it is in tune. */
const REMEMBERING_DETUNE_SHARE = 0.15;

export class Conductor<Strip> {
  private readonly rng: Rng;
  private readonly queue: QueuedNote<Strip>[] = [];
  private readonly moment: Moment;
  private readonly gestureStrip: Strip;

  private cue: Cue | null = null;
  private composer: Composer | null = null;
  private strip: Strip | null = null;
  private passageEndsAt = 0;
  private cueBeganAt = 0;
  private pendingCue: Cue | null = null;
  private pendingSeconds = 0;
  /** Calm music waits until this time. */
  private quietUntil = 0;
  /** True once a fight has been settled, until the game itself stops calling it a fight. */
  private combatIsSettled = false;
  private hasEnded = false;
  private rootMidi = TONIC_MIDI;

  constructor(private readonly ensemble: Ensemble<Strip>, now: number, seed: number) {
    this.rng = new Rng(seed);
    this.moment = { rng: this.rng, combatIntensity: 0, unease: 0, nearRitualSite: 0, dread: 0, threatKind: null, secondsInCue: 0 };
    this.gestureStrip = ensemble.openStrip(now, 0, GESTURE_LEVEL);
  }

  /** Root of the harmony now sounding, for effects that should agree with it. */
  get currentRootMidi(): number {
    return this.rootMidi;
  }

  get currentCue(): Cue | null {
    return this.cue;
  }

  update(mood: Mood, elapsedSeconds: number, now: number): void {
    if (!this.hasEnded) {
      if (!mood.inCombat) this.combatIsSettled = false;
      this.considerCue(mood, elapsedSeconds, now);
      this.readMoment(mood, now);
      this.composeAhead(now);
    }
    this.handOutNotes(now);
    this.ensemble.tidy(now);
  }

  /** Plays a set piece, clearing whatever calm music was about to be played. */
  play(gesture: Gesture, now: number): void {
    if (this.hasEnded) return;
    const { notes, quietSeconds } = composeGesture(gesture, this.rootMidi);
    const isInDanger = this.cue !== null && isUrgent(this.cue) && !settlesDanger(gesture);
    if (isInDanger && !belongsInDanger(gesture)) return;
    if (!isInDanger && quietSeconds > 0) this.makeWay(gesture, now, quietSeconds);
    this.enqueue(notes, now + RESTART_MARGIN_SECONDS, this.gestureStrip);
    this.handOutNotes(now);
  }

  /** Everything stops, for good. */
  silence(now: number): void {
    this.leaveCue(now, 0.3);
    this.queue.length = 0;
    this.hasEnded = true;
  }

  private makeWay(gesture: Gesture, now: number, quietSeconds: number): void {
    this.combatIsSettled ||= settlesDanger(gesture);
    this.quietUntil = Math.max(this.quietUntil, now + quietSeconds);
    this.rootMidi = TONIC_MIDI;
    this.leaveCue(now, settlesDanger(gesture) ? 1 : 3);
    this.hasEnded = gesture.kind === 'ending';
  }

  /** Follows the mood, but only once it has meant it for a moment. */
  private considerCue(mood: Mood, elapsedSeconds: number, now: number): void {
    const wanted = chooseCue(mood);
    if (this.combatIsSettled && isUrgent(wanted)) return;
    if (this.cue && isSameCue(this.cue, wanted)) {
      this.pendingCue = null;
      return;
    }
    if (!isUrgent(wanted) && now < this.quietUntil && !this.cue) return;
    if (!this.pendingCue || !isSameCue(this.pendingCue, wanted)) {
      this.pendingCue = wanted;
      this.pendingSeconds = 0;
    }
    this.pendingSeconds += elapsedSeconds;
    const patience = isUrgent(wanted) ? SECONDS_BEFORE_URGENT_CHANGE : SECONDS_BEFORE_CALM_CHANGE;
    if (this.cue && this.pendingSeconds < patience) return;
    this.enterCue(wanted, now);
  }

  private enterCue(cue: Cue, now: number): void {
    const urgent = isUrgent(cue);
    const fade = cue.name === 'combat' ? CROSSFADE_SECONDS.intoCombat : urgent ? CROSSFADE_SECONDS.intoStalked : CROSSFADE_SECONDS.calm;
    this.leaveCue(now, fade);
    this.cue = cue;
    this.pendingCue = null;
    this.composer = createComposer(cue);
    // Danger enters at once and at full height; calm music comes up from nothing.
    this.strip = this.ensemble.openStrip(now, urgent ? 0 : fade / 2, cue.name === 'combat' ? COMBAT_LEVEL[cue.threat] : CALM_LEVEL[cue.name]);
    this.cueBeganAt = now;
    const { shortest, longest } = CALM_ENTRY_DELAY_SECONDS;
    this.passageEndsAt = now + (urgent ? RESTART_MARGIN_SECONDS : this.rng.range(shortest, longest));
  }

  /** Lets notes already begun ring under the fade; forgets those not yet handed out. */
  private leaveCue(now: number, fadeSeconds: number): void {
    if (this.strip === null) return;
    const leaving = this.strip;
    this.ensemble.closeStrip(leaving, now, fadeSeconds);
    for (let index = this.queue.length - 1; index >= 0; index--) {
      if (this.queue[index]?.strip === leaving) this.queue.splice(index, 1);
    }
    this.cue = null;
    this.composer = null;
    this.strip = null;
  }

  private readMoment(mood: Mood, now: number): void {
    this.moment.combatIntensity = mood.combatIntensity;
    this.moment.unease = mood.unease;
    this.moment.nearRitualSite = mood.nearRitualSite;
    this.moment.dread = mood.dread;
    this.moment.threatKind = mood.threatKind;
    this.moment.secondsInCue = now - this.cueBeganAt;
  }

  private composeAhead(now: number): void {
    if (!this.composer || this.strip === null) return;
    // After a stall there is nothing to catch up on: begin again from here.
    if (this.passageEndsAt < now) this.passageEndsAt = now + RESTART_MARGIN_SECONDS;
    while (this.passageEndsAt < now + LOOK_AHEAD_SECONDS) {
      const passage: Passage = this.composer.compose(this.moment);
      this.rootMidi = passage.rootMidi;
      for (const note of passage.notes) this.unsettle(note);
      this.enqueue(passage.notes, this.passageEndsAt, this.strip);
      this.passageEndsAt += passage.seconds;
    }
  }

  /** As sanity goes, so does the tuning, and now and then a finger lands on the key next door. */
  private unsettle(note: Note): void {
    const { unease } = this.moment;
    if (unease === 0) return;
    const isRemembering = this.cue?.name === 'remembering';
    const depth = WORST_DETUNE_CENTS * unease * (isRemembering ? REMEMBERING_DETUNE_SHARE : 1);
    note.detuneCents = (note.detuneCents ?? 0) + this.rng.range(-depth, depth);
    const slips = !isRemembering && note.role === 'melody' && chance(this.rng, WORST_WRONG_NOTE_CHANCE * unease);
    if (!slips) return;
    note.midi += chance(this.rng, 0.5) ? 1 : -1;
    note.altered = true;
  }

  private enqueue(notes: readonly Note[], startsAt: number, strip: Strip): void {
    for (const note of notes) this.queue.push({ note, startTime: startsAt + note.at, strip });
  }

  private handOutNotes(now: number): void {
    for (let index = this.queue.length - 1; index >= 0; index--) {
      const queued = this.queue[index];
      if (!queued || queued.startTime > now + LOOK_AHEAD_SECONDS) continue;
      this.queue.splice(index, 1);
      if (queued.startTime < now - FORGIVEN_LATENESS_SECONDS) continue;
      this.ensemble.play(queued.note, Math.max(now, queued.startTime), queued.strip);
    }
  }
}

/** Most set pieces are for quiet moments, and are simply missed when there is no quiet to be had. */
function belongsInDanger(gesture: Gesture): boolean {
  return gesture.kind === 'barricadeStruck' || gesture.kind === 'levelGained';
}

/** Whether a gesture means that the fight is over, one way or another. */
function settlesDanger(gesture: Gesture): boolean {
  return gesture.kind === 'victory' || gesture.kind === 'fled' || gesture.kind === 'defeat' || gesture.kind === 'ending';
}
