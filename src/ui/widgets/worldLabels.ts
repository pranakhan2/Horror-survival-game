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
}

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
    for (const [label, anchor] of this.labels) {
      const place = view.project(label.x, label.y, label.height);
      setShown(anchor, place.visible);
      if (place.visible) anchor.style.transform = `translate(${place.x.toFixed(1)}px, ${place.y.toFixed(1)}px)`;
    }
  }
}
