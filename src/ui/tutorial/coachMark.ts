/** One lesson on screen: a slip of bone-coloured paper beside a pulsing ring round whatever it is about. */
import type { WorldView } from '../../render/api';
import { element, setShown } from '../dom';
import { button } from '../widgets/button';
import type { Lesson, LessonTarget } from './lessons';

/** Radius of the ring round a place on the ground, in CSS pixels. */
const PLACE_RING_RADIUS = 34;
const RING_MARGIN = 6;
const GAP = 14;
const SCREEN_MARGIN = 12;

interface Box { left: number; top: number; right: number; bottom: number }
interface Size { width: number; height: number }

export class CoachMark {
  readonly element: HTMLElement;
  private readonly ring = element('div', { class: 'coach__ring' });
  private readonly slip: HTMLElement;

  /** `onDismiss` is called when the player taps the slip's button. */
  constructor(lesson: Lesson, onDismiss: () => void) {
    this.slip = element('section', { class: 'coach__slip', attributes: { role: 'dialog', 'aria-label': lesson.title } },
      element('h3', { class: 'coach__title', text: lesson.title }),
      element('p', { class: 'coach__text', text: lesson.text }),
      button({ label: lesson.isDone ? 'Skip this' : 'Got it', kind: lesson.isDone ? 'quiet' : 'primary', class: 'coach__button', onPress: onDismiss }));
    this.element = element('div', { class: 'coach', attributes: { 'data-lesson': lesson.id } }, this.ring, this.slip);
  }

  /** Follows its target. Call every frame. */
  place(target: LessonTarget, view: Pick<WorldView, 'project'>): void {
    const box = target && boxOf(target, view);
    setShown(this.ring, box !== null);
    this.ring.classList.toggle('is-round', target !== null && 'tile' in target);
    if (box) {
      this.ring.style.transform = `translate(${box.left}px, ${box.top}px)`;
      this.ring.style.width = `${box.right - box.left}px`;
      this.ring.style.height = `${box.bottom - box.top}px`;
    }
    const { left, top } = placeSlip(box, { width: this.slip.offsetWidth, height: this.slip.offsetHeight }, { width: window.innerWidth, height: window.innerHeight });
    this.slip.style.transform = `translate(${left}px, ${top}px)`;
  }
}

/** The target's place on screen with a little room round it, or null when it cannot be seen. */
function boxOf(target: NonNullable<LessonTarget>, view: Pick<WorldView, 'project'>): Box | null {
  if ('tile' in target) {
    const { x, y, visible } = view.project(target.tile.x + 0.5, target.tile.y + 0.5);
    const isOnScreen = visible && x > 0 && y > 0 && x < window.innerWidth && y < window.innerHeight;
    return isOnScreen ? { left: x - PLACE_RING_RADIUS, top: y - PLACE_RING_RADIUS, right: x + PLACE_RING_RADIUS, bottom: y + PLACE_RING_RADIUS } : null;
  }
  // The first that is showing: some things move elsewhere on a phone or in a fight.
  const shown = [...document.querySelectorAll(target.selector)].map((node) => node.getBoundingClientRect()).find(({ width }) => width > 0);
  if (!shown) return null;
  const { left, top, right, bottom } = shown;
  return { left: left - RING_MARGIN, top: top - RING_MARGIN, right: right + RING_MARGIN, bottom: bottom + RING_MARGIN };
}

/**
 * Where the slip goes: below its target, else above, else beside it, and always wholly
 * on the screen. With no target it sits low in the middle, clear of the player.
 */
export function placeSlip(target: Box | null, slip: Size, screen: Size): { left: number; top: number } {
  const within = (value: number, size: number, limit: number): number => Math.round(Math.max(SCREEN_MARGIN, Math.min(limit - size - SCREEN_MARGIN, value)));
  if (!target) return { left: within((screen.width - slip.width) / 2, slip.width, screen.width), top: within(screen.height * 0.62, slip.height, screen.height) };
  const centred = within((target.left + target.right - slip.width) / 2, slip.width, screen.width);
  const below = target.bottom + GAP;
  if (below + slip.height + SCREEN_MARGIN <= screen.height) return { left: centred, top: Math.round(below) };
  const above = target.top - GAP - slip.height;
  if (above >= SCREEN_MARGIN) return { left: centred, top: Math.round(above) };
  const isRoomOnRight = target.right + GAP + slip.width + SCREEN_MARGIN <= screen.width;
  return {
    left: within(isRoomOnRight ? target.right + GAP : target.left - GAP - slip.width, slip.width, screen.width),
    top: within(target.top, slip.height, screen.height),
  };
}
