/** Holding a finger on a button to read about it, there being no hover on a tablet. */

const HOLD_MILLISECONDS = 480;
/** A finger that wanders further than this is not holding still, in CSS pixels. */
const WANDER_LIMIT = 12;

/** Calls `onHold` when the button is held, and then swallows the click that would follow. */
export function onLongPress(node: HTMLElement, onHold: () => void): void {
  let timer = 0;
  let start = { x: 0, y: 0 };
  let pressedAt = 0;
  let wasHeld = false;
  let hasWandered = false;
  const hold = (): void => { wasHeld = true; onHold(); };
  const cancel = (): void => window.clearTimeout(timer);
  node.addEventListener('pointerdown', ({ clientX, clientY, timeStamp }) => {
    wasHeld = false;
    hasWandered = false;
    pressedAt = timeStamp;
    start = { x: clientX, y: clientY };
    cancel();
    timer = window.setTimeout(hold, HOLD_MILLISECONDS);
  });
  node.addEventListener('pointermove', ({ clientX, clientY }) => {
    if (Math.hypot(clientX - start.x, clientY - start.y) <= WANDER_LIMIT) return;
    hasWandered = true;
    cancel();
  });
  node.addEventListener('pointerup', ({ timeStamp }) => {
    cancel();
    // On a slow frame the finger can lift before the timer has had its chance.
    if (!wasHeld && !hasWandered && timeStamp - pressedAt >= HOLD_MILLISECONDS) hold();
  });
  for (const type of ['pointercancel', 'pointerleave']) node.addEventListener(type, cancel);
  node.addEventListener('contextmenu', (event) => event.preventDefault());
  node.addEventListener('click', (event) => {
    if (!wasHeld) return;
    wasHeld = false;
    event.stopImmediatePropagation();
  }, { capture: true });
}
