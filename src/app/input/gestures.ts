/**
 * Turns raw pointer events into gestures: tap, drag, pinch, twist, long press and
 * hover. Mouse and touch go through the same code, so a tap means the same with either.
 */

export interface GestureHandlers {
  onTap?: (x: number, y: number) => void;
  /** One finger (or the mouse) sliding; also two fingers sliding together. */
  onDrag?: (deltaX: number, deltaY: number) => void;
  /** `factor` above 1 means the fingers are spreading. Coordinates are midway between them. */
  onPinch?: (factor: number, x: number, y: number) => void;
  /** Two fingers have turned about each other by a fair amount: +1 clockwise, -1 the other way. */
  onTwist?: (direction: 1 | -1) => void;
  onWheel?: (factor: number, x: number, y: number) => void;
  /** Held still. Followed by `onHoverEnd` when released, and never by a tap. */
  onLongPress?: (x: number, y: number) => void;
  /** The mouse resting over the surface with no button down. */
  onHover?: (x: number, y: number) => void;
  onHoverEnd?: () => void;
}

/** A pointer may wander this far, in CSS pixels, and still be tapping. */
const TAP_SLOP = { finger: 12, mouse: 5 };
const LONG_PRESS_MILLISECONDS = 420;
/** Turn needed before a twist counts, in radians. */
const TWIST_THRESHOLD = 0.55;
const WHEEL_ZOOM_RATE = 0.0016;

interface Finger { x: number; y: number }

export class GestureRecogniser {
  private readonly fingers = new Map<number, Finger>();
  private readonly listening = new AbortController();
  private start: Finger = { x: 0, y: 0 };
  /** What the present touch has turned out to be. */
  private mode: 'idle' | 'undecided' | 'dragging' | 'held' | 'two-fingers' | 'finished' = 'idle';
  private longPressTimer = 0;
  private spread = 0;
  private angle = 0;
  private twist = 0;

  constructor(private readonly surface: HTMLElement, private readonly handlers: GestureHandlers) {
    const options = { signal: this.listening.signal, passive: false };
    surface.addEventListener('pointerdown', (event) => this.onDown(event), options);
    surface.addEventListener('pointermove', (event) => this.onMove(event), options);
    surface.addEventListener('pointerup', (event) => this.onUp(event, true), options);
    surface.addEventListener('pointercancel', (event) => this.onUp(event, false), options);
    surface.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') this.handlers.onHoverEnd?.(); }, options);
    surface.addEventListener('wheel', (event) => this.onWheel(event), options);
    surface.addEventListener('contextmenu', (event) => event.preventDefault(), options);
    // Safari's own pinch gesture would otherwise zoom the page.
    surface.addEventListener('gesturestart', (event) => event.preventDefault(), options);
  }

  dispose(): void {
    window.clearTimeout(this.longPressTimer);
    this.listening.abort();
  }

  private placeOf(event: MouseEvent): Finger {
    const bounds = this.surface.getBoundingClientRect();
    return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  }

  private onDown(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    try {
      this.surface.setPointerCapture(event.pointerId);
    } catch {
      // The pointer has already gone; the matching up or cancel will follow.
    }
    const place = this.placeOf(event);
    this.fingers.set(event.pointerId, place);
    window.clearTimeout(this.longPressTimer);
    if (this.fingers.size === 1) {
      this.start = place;
      this.mode = 'undecided';
      this.longPressTimer = window.setTimeout(() => this.onHeldStill(place), LONG_PRESS_MILLISECONDS);
    } else if (this.fingers.size === 2) {
      this.mode = 'two-fingers';
      this.twist = 0;
      this.measureFingers();
    }
  }

  private onHeldStill(place: Finger): void {
    if (this.mode !== 'undecided') return;
    this.mode = 'held';
    this.handlers.onLongPress?.(place.x, place.y);
  }

  private onMove(event: PointerEvent): void {
    const place = this.placeOf(event);
    const previous = this.fingers.get(event.pointerId);
    if (!previous) {
      if (event.pointerType === 'mouse') this.handlers.onHover?.(place.x, place.y);
      return;
    }
    if (this.mode === 'two-fingers') {
      this.moveTwoFingers(event.pointerId, previous, place);
      return;
    }
    if (this.mode === 'undecided') {
      const slop = event.pointerType === 'mouse' ? TAP_SLOP.mouse : TAP_SLOP.finger;
      if (Math.hypot(place.x - this.start.x, place.y - this.start.y) < slop) return;
      window.clearTimeout(this.longPressTimer);
      this.mode = 'dragging';
      this.handlers.onHoverEnd?.();
    }
    if (this.mode === 'dragging') this.handlers.onDrag?.(place.x - previous.x, place.y - previous.y);
    this.fingers.set(event.pointerId, place);
  }

  private onUp(event: PointerEvent, isDeliberate: boolean): void {
    if (!this.fingers.delete(event.pointerId)) return;
    window.clearTimeout(this.longPressTimer);
    if (this.mode === 'undecided' && isDeliberate) this.handlers.onTap?.(this.start.x, this.start.y);
    if (this.mode === 'held') this.handlers.onHoverEnd?.();
    // Lifting one of two fingers must not turn the other into a drag or a tap.
    this.mode = this.fingers.size === 0 ? 'idle' : 'finished';
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const { x, y } = this.placeOf(event);
    this.handlers.onWheel?.(Math.exp(-event.deltaY * WHEEL_ZOOM_RATE), x, y);
  }

  private moveTwoFingers(pointerId: number, previous: Finger, place: Finger): void {
    this.fingers.set(pointerId, place);
    const { spread, angle } = this;
    const middle = this.measureFingers();
    if (spread > 0) this.handlers.onPinch?.(this.spread / spread, middle.x, middle.y);
    this.handlers.onDrag?.((place.x - previous.x) / 2, (place.y - previous.y) / 2);
    this.twist += Math.atan2(Math.sin(this.angle - angle), Math.cos(this.angle - angle));
    if (Math.abs(this.twist) < TWIST_THRESHOLD) return;
    this.handlers.onTwist?.(this.twist > 0 ? 1 : -1);
    this.twist = 0;
  }

  /** Records how far apart the first two fingers are and at what angle. Returns the point between them. */
  private measureFingers(): Finger {
    const [first, second] = [...this.fingers.values()];
    if (!first || !second) return this.start;
    this.spread = Math.hypot(second.x - first.x, second.y - first.y);
    this.angle = Math.atan2(second.y - first.y, second.x - first.x);
    return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
  }
}
