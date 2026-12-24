/**
 * The place the 3D world is shown: owns the canvas and the world view on it, keeps
 * them the size of the screen, and rebuilds them when the picture quality changes or
 * the device takes the graphics context away (iPads do, after a while in the background).
 */
import { createModelLibrary } from '../render/models';
import { type MeasurableWorldView, type RenderQuality, createWorldView } from '../render/view';
import type { IslandData } from '../world/types';

/** On a screen this narrow the usual framing leaves everyone too small to tap, so the view starts closer. */
const NARROW_SCREEN_WIDTH = 600;
const NARROW_SCREEN_ZOOM = 1.5;

export class Stage {
  private currentView!: MeasurableWorldView;
  private canvas!: HTMLCanvasElement;
  private readonly resizeObserver: ResizeObserver;

  /** `dress` is called with every new view, to show the state of the game in it. */
  constructor(
    readonly surface: HTMLElement,
    private readonly island: IslandData,
    private quality: RenderQuality,
    private readonly dress: (view: MeasurableWorldView) => void,
  ) {
    this.build();
    this.resizeObserver = new ResizeObserver(() => this.fit());
    this.resizeObserver.observe(surface);
  }

  /** The view in use now. Do not keep it: it is replaced when the quality changes. */
  get view(): MeasurableWorldView { return this.currentView; }

  setQuality(quality: RenderQuality): void {
    if (quality === this.quality) return;
    this.quality = quality;
    this.rebuild();
  }

  dispose(): void {
    this.resizeObserver.disconnect();
    this.tearDown();
  }

  private rebuild(): void {
    this.tearDown();
    this.build();
  }

  private build(): void {
    // A canvas cannot be given a second graphics context, so each view gets a fresh one.
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'scene__canvas';
    this.canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    this.canvas.addEventListener('webglcontextrestored', () => this.rebuild());
    this.surface.append(this.canvas);
    this.currentView = createWorldView(this.canvas, this.island, createModelLibrary(), { quality: this.quality });
    this.fit();
    if (this.surface.clientWidth < NARROW_SCREEN_WIDTH) this.currentView.zoomBy(NARROW_SCREEN_ZOOM);
    this.dress(this.currentView);
  }

  private tearDown(): void {
    this.currentView.dispose();
    this.canvas.remove();
  }

  private fit(): void {
    const { clientWidth, clientHeight } = this.surface;
    if (clientWidth > 0 && clientHeight > 0) this.currentView.resize(clientWidth, clientHeight);
  }
}
