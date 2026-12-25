/**
 * Decides how sharply to draw. Most of a frame's cost is pixels, so when frames take
 * too long the world is drawn a step coarser, and when they have been quick for a good
 * while it is drawn a step sharper again.
 *
 * Pure arithmetic: frame times go in, a render scale comes out. It never touches the
 * renderer, so it can be tested without one (tests/resolutionScaling.test.ts).
 *
 * The rules, in order of importance:
 *   - below 30 frames a second, give up sharpness as far as the coarsest step;
 *   - between 30 and 60, give up sharpness only as far as `COMFORTABLE_SCALE`;
 *   - at a steady 60, try one step sharper after a long calm stretch, and wait
 *     longer before each new try when the last one did not hold;
 *   - when coarser pictures turn out to be no quicker (the device caps its frame rate to
 *     save power, or the pixels were never the trouble), go back to where it started.
 */

/** Render scales on offer, as fractions of the full drawing resolution along each edge. */
export const RENDER_SCALE_STEPS: readonly number[] = [1, 0.85, 0.7, 0.6, 0.5];
/** Frames faster than the floor but slower than the target are not worth going coarser than this for. */
const COMFORTABLE_SCALE = 0.7;

/** Longest average frame that still counts as 30 a second, in milliseconds, with a little grace. */
const FLOOR_FRAME = 35.5;
/** Longest average frame that counts as 60 a second. */
const TARGET_FRAME = 18.5;
/** A climb below the comfortable scale is safe when the sharper frame is expected to take no longer than this. */
const SAFE_CLIMB_FRAME = 29;
/** Frames slower than this fall two steps at once. */
const DIRE_FRAME = 55;

/** Time after loading during which shaders compile and textures arrive, in milliseconds. */
const WARM_UP = 4000;
/** Time ignored after each change of scale, while buffers are rebuilt. */
const SETTLING = 500;
/** Frame times are judged in stretches this long, so the scale changes at most this often. */
const STRETCH = 2000;
const FEWEST_FRAMES_TO_JUDGE = 12;
/** Longer gaps than this are a hidden tab or a stall, never a frame. */
const LONGEST_HONEST_FRAME = 600;
/** Share of the slowest and of the quickest frames left out of each average, so hitches do not count. */
const TRIMMED_SHARE = 0.12;

/** Calm stretches needed before trying a sharper picture. */
const CALM_STRETCHES_BEFORE_CLIMB = 4;
/** Each failed climb doubles that patience, up to this many times over. */
const GREATEST_PATIENCE = 64;
/** A climb that lasts this many stretches has held. */
const STRETCHES_TO_PROVE_CLIMB = 4;
/** Going coarser must save at least this share of the frame, or it was not worth it. */
const WORTHWHILE_SAVING = 0.1;
/** Stretches to leave the scale alone once it has proved to make no difference (about ten minutes)... */
const STRETCHES_OF_RESIGNATION = 300;
/** ...unless frames become this many times slower than they were then. */
const RESIGNATION_BROKEN_BY = 1.25;

/** Everything the controller remembers between frames. Treat it as opaque; start from `startScaling`. */
export interface ScalingState {
  /** Index into `RENDER_SCALE_STEPS`. */
  readonly step: number;
  /** Frame times still to be ignored, in milliseconds. */
  readonly ignoreFor: number;
  /** Frame times of the current stretch. */
  readonly frames: readonly number[];
  /** Stretches in a row quick enough for a sharper picture. */
  readonly calmStretches: number;
  /** Multiplies the calm needed before climbing. */
  readonly patience: number;
  /** Stretches since the last climb while it is still on trial, or null. */
  readonly climbAge: number | null;
  /** Where the present run of steps down began, and how long a frame took there. */
  readonly descent: { readonly fromStep: number; readonly frame: number } | null;
  /** Set while slow frames are put up with, because a coarser picture proved no quicker. */
  readonly resignation: { readonly frame: number; readonly stretchesLeft: number } | null;
}

export function startScaling(): ScalingState {
  return {
    step: 0, ignoreFor: WARM_UP, frames: [], calmStretches: 0, patience: 1, climbAge: null, descent: null, resignation: null,
  };
}

/** The share of the full drawing resolution to use, along each edge. */
export function renderScaleOf(state: ScalingState): number {
  return RENDER_SCALE_STEPS[state.step]!;
}

/** Takes in the time one frame took, in milliseconds, and returns what the controller now thinks. */
export function recordFrame(state: ScalingState, frameMilliseconds: number): ScalingState {
  if (!(frameMilliseconds > 0) || frameMilliseconds > LONGEST_HONEST_FRAME) return state;
  if (state.ignoreFor > 0) return { ...state, ignoreFor: state.ignoreFor - frameMilliseconds };
  const frames = [...state.frames, frameMilliseconds];
  const elapsed = frames.reduce((sum, frame) => sum + frame, 0);
  if (elapsed < STRETCH || frames.length < FEWEST_FRAMES_TO_JUDGE) return { ...state, frames };
  return judgeStretch({ ...state, frames: [] }, trimmedMean(frames));
}

function judgeStretch(state: ScalingState, frame: number): ScalingState {
  const proven = passResignation(trackClimb(state), frame);
  if (proven.resignation) return proven;
  const limit = coarsestStepFor(frame);
  if (proven.step < limit) return stepDown(proven, frame, limit);

  // As coarse as it may go, or quick enough: look back at whether the last descent was worth it.
  const { descent } = proven;
  if (descent && frame > TARGET_FRAME && frame > descent.frame * (1 - WORTHWHILE_SAVING)) {
    return moveTo({ ...proven, descent: null, resignation: { frame, stretchesLeft: STRETCHES_OF_RESIGNATION } }, descent.fromStep);
  }
  return considerClimb({ ...proven, descent: null }, frame);
}

/** The coarsest step worth going to for the sake of a frame this slow. */
function coarsestStepFor(frame: number): number {
  if (frame > FLOOR_FRAME) return RENDER_SCALE_STEPS.length - 1;
  if (frame > TARGET_FRAME) return RENDER_SCALE_STEPS.indexOf(COMFORTABLE_SCALE);
  return 0;
}

function stepDown(state: ScalingState, frame: number, limit: number): ScalingState {
  const drop = frame > DIRE_FRAME ? 2 : 1;
  const climbFailed = state.climbAge !== null;
  return moveTo({
    ...state,
    patience: climbFailed ? Math.min(GREATEST_PATIENCE, state.patience * 2) : state.patience,
    climbAge: null,
    // Falling back from a failed climb is no new descent: the step below is known to be quicker.
    descent: state.descent ?? (climbFailed ? null : { fromStep: state.step, frame }),
  }, Math.min(limit, state.step + drop));
}

function considerClimb(state: ScalingState, frame: number): ScalingState {
  if (state.step === 0 || !isRoomToClimb(state.step, frame)) return { ...state, calmStretches: 0 };
  const calmStretches = state.calmStretches + 1;
  if (calmStretches < CALM_STRETCHES_BEFORE_CLIMB * state.patience) return { ...state, calmStretches };
  return { ...moveTo(state, state.step - 1), climbAge: 0 };
}

function isRoomToClimb(step: number, frame: number): boolean {
  if (frame <= TARGET_FRAME) return true;
  const sharper = RENDER_SCALE_STEPS[step - 1]!;
  const expectedFrame = frame * (sharper / RENDER_SCALE_STEPS[step]!) ** 2;
  return sharper <= COMFORTABLE_SCALE && expectedFrame <= SAFE_CLIMB_FRAME;
}

/** Counts how long the last climb has held; once it has proved itself, patience returns to normal. */
function trackClimb(state: ScalingState): ScalingState {
  if (state.climbAge === null) return state;
  const climbAge = state.climbAge + 1;
  return climbAge > STRETCHES_TO_PROVE_CLIMB ? { ...state, climbAge: null, patience: 1 } : { ...state, climbAge };
}

/** Lets a resignation run its course, or ends it early when frames turn quick or much slower. */
function passResignation(state: ScalingState, frame: number): ScalingState {
  const { resignation } = state;
  if (!resignation) return state;
  const stretchesLeft = resignation.stretchesLeft - 1;
  const isOver = stretchesLeft <= 0 || frame <= TARGET_FRAME || frame > resignation.frame * RESIGNATION_BROKEN_BY;
  return { ...state, resignation: isOver ? null : { ...resignation, stretchesLeft } };
}

function moveTo(state: ScalingState, step: number): ScalingState {
  return { ...state, step, frames: [], calmStretches: 0, ignoreFor: SETTLING };
}

function trimmedMean(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const trimmed = Math.floor(sorted.length * TRIMMED_SHARE);
  const kept = sorted.slice(trimmed, sorted.length - trimmed);
  return kept.reduce((sum, value) => sum + value, 0) / kept.length;
}
