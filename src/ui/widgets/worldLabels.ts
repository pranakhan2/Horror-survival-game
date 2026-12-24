/** Labels that stay pinned to places in the 3D scene: names, hit chances, damage numbers. */
import type { WorldView } from '../../render/api';
import { element, setShown } from '../dom';

export interface WorldLabel {
  /** What to show. It hangs just above the point it is pinned to. */
  content: HTMLElement;
  /** Position in tile units. */
  x: number;
  y: number;
  /** Height above the ground, in tiles. */
  height: number;
  /** A label that has to be tapped moves up rather than lie across another such label. */
  needsRoom?: boolean;
}

const GAP_BETWEEN_LABELS = 4;

interface PlacedLabel { x: number; bottom: number; halfWidth: number; height: number }

export type Projector = Pick<WorldView, 'project'>;

export class WorldLabels {
  readonly element = element('div', { class: 'world-labels' });
  /** Each label with the sizeless element that carries it about. */
  private readonly labels = new Map<WorldLabel, HTMLElement>();

  add(label: WorldLabel, lifetimeMilliseconds?: number): WorldLabel {
    const anchor = element('div', { class: 'world-label' }, label.content);
    anchor.hidden = true; // until its first placing, so it never flashes in the corner
    this.labels.set(label, anchor);
    this.element.append(anchor);
    if (lifetimeMilliseconds !== undefined) window.setTimeout(() => this.remove(label), lifetimeMilliseconds);
    return label;
  }

  remove(label: WorldLabel): void {
    this.labels.get(label)?.remove();
    this.labels.delete(label);
  }

  /** Follows the camera. Call once a frame, after the view has drawn. */
  update(view: Projector): void {
    const placed: PlacedLabel[] = [];
    for (const [label, anchor] of this.labels) {
      const { x, y, visible } = view.project(label.x, label.y, label.height);
      setShown(anchor, visible);
      if (!visible) continue;
      let bottom = y;
      if (label.needsRoom) {
        const { offsetWidth, offsetHeight } = label.content;
        const spot = clearSpot({ x, bottom: y, halfWidth: offsetWidth / 2, height: offsetHeight }, placed);
        placed.push(spot);
        bottom = spot.bottom;
      }
      anchor.style.transform = `translate(${x.toFixed(1)}px, ${bottom.toFixed(1)}px)`;
    }
  }
}

/** The label where it wants to be, or as far above that as it takes to be clear of those already placed. */
function clearSpot(wanted: PlacedLabel, placed: readonly PlacedLabel[]): PlacedLabel {
  const spot = { ...wanted };
  // Lowest first, so that one pass upwards clears a whole stack of them.
  for (const other of [...placed].sort((a, b) => b.bottom - a.bottom)) {
    const isBeside = Math.abs(other.x - spot.x) >= other.halfWidth + spot.halfWidth + GAP_BETWEEN_LABELS;
    const isAbove = spot.bottom <= other.bottom - other.height - GAP_BETWEEN_LABELS;
    const isBelow = spot.bottom - spot.height >= other.bottom + GAP_BETWEEN_LABELS;
    if (!isBeside && !isAbove && !isBelow) spot.bottom = other.bottom - other.height - GAP_BETWEEN_LABELS;
  }
  return spot;
}
