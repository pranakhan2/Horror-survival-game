/**
 * Obtaining and waking the browser's AudioContext, including the ways Safari on iPad
 * differs: older versions prefix the constructor, and the system may "interrupt" a
 * running context (a phone call, Siri, locking the screen) until the next touch.
 */

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

interface WindowWithPrefixedAudio {
  webkitAudioContext?: AudioContextConstructor;
}

/** resume() can stay pending for ever when the browser saw no user gesture, so we stop waiting. */
const LONGEST_WAIT_FOR_RESUME_MILLISECONDS = 1000;

/** Gestures that Safari accepts as permission to make sound. */
const WAKING_GESTURES = ['pointerdown', 'touchend', 'keydown'] as const;

/** Creates the one AudioContext, or returns null in a browser without Web Audio. */
export function createAudioContext(): AudioContext | null {
  const prefixed = (window as unknown as WindowWithPrefixedAudio).webkitAudioContext;
  const Constructor: AudioContextConstructor | undefined = window.AudioContext ?? prefixed;
  return Constructor ? new Constructor({ latencyHint: 'interactive' }) : null;
}

/** Asks a suspended or interrupted context to run. Never throws and never waits indefinitely. */
export async function resumeContext(context: AudioContext): Promise<void> {
  if (context.state === 'running' || context.state === 'closed') return;
  const resumed = context.resume().catch(() => undefined);
  const gaveUp = new Promise<void>((resolve) => setTimeout(resolve, LONGEST_WAIT_FOR_RESUME_MILLISECONDS));
  await Promise.race([resumed, gaveUp]);
}

/**
 * Re-wakes the context on the player's next touch whenever the system has stopped it.
 * Returns a function that stops listening.
 */
export function resumeOnGestures(context: AudioContext, mayResume: () => boolean): () => void {
  const wake = (): void => {
    if (mayResume()) void resumeContext(context);
  };
  for (const gesture of WAKING_GESTURES) window.addEventListener(gesture, wake, { passive: true });
  return () => {
    for (const gesture of WAKING_GESTURES) window.removeEventListener(gesture, wake);
  };
}
