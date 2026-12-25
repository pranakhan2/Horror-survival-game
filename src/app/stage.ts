/**
 * The place the 3D world is shown: owns the canvas and the world view on it, keeps
 * them the size of the screen, and rebuilds them when the picture quality changes or
 * the device takes the graphics context away (iPads do, after a while in the background).
 */
import { createModelLibrary } from '../render/models';
import { type MeasurableWorldView, RESOLUTION_PRESETS, type RenderQuality, createWorldView } from '../render/view';
import type { IslandData } from '../world/types';
import type { ResolutionLevel } from './settings';

/** On a screen this narrow the usual framing leaves everyone too small to tap, so the view starts closer. */
const NARROW_SCREEN_WIDTH = 600;
const NARROW_SCREEN_ZOOM = 1.5;
/** The limits the view keeps to, so that the zoom remembered here never strays from the one shown. */
const FURTHEST_ZOOM = 24 / 45;
const CLOSEST_ZOOM = 2;

export interface PictureOptions { quality: RenderQuality; resolution: ResolutionLevel }
export interface CameraFraming { zoom: number | null; quarterTurns: number }

export class Stage {
  private currentView!: MeasurableWorldView;
  private canvas!: HTMLCanvasElement;
  private readonly resizeObserver: ResizeObserver;
  private zoom: number;
  private quarterTurns: number;

  /** `dress` is called with every new view, to show the state of the game in it. */
  constructor(
    readonly surface: HTMLElement,
    private readonly island: IslandData,
    private picture: PictureOptions,
    private readonly dress: (view: MeasurableWorldView) => void,
    framing: CameraFraming,
  ) {
    this.zoom = limitZoom(framing.zoom ?? (surface.clientWidth < NARROW_SCREEN_WIDTH ? NARROW_SCREEN_ZOOM : 1));
    this.quarterTurns = framing.quarterTurns;
    this.build();
    this.resizeObserver = new ResizeObserver(() => this.fit());
    this.resizeObserver.observe(surface);
  }

  /** The view in use now. Do not keep it: it is replaced when the quality changes. */
  get view(): MeasurableWorldView { return this.currentView; }

  get framing(): CameraFraming { return { zoom: this.zoom, quarterTurns: this.quarterTurns }; }

  /** Factors above 1 zoom in. */
  zoomBy(factor: number): void {
    const zoom = limitZoom(this.zoom * factor);
    this.currentView.zoomBy(zoom / this.zoom);
    this.zoom = zoom;
  }

  rotateBy(quarterTurns: number): void {
    this.currentView.rotateBy(quarterTurns);
    // Kept to -1, 0, 1 or 2, so that restoring it is one short turn.
    this.quarterTurns = ((this.quarterTurns + quarterTurns + 5) % 4) - 1;
  }

  setQuality(quality: RenderQuality): void {
    if (quality === this.picture.quality) return;
    this.picture = { ...this.picture, quality };
    this.rebuild();
  }

  /** Takes effect at once, in the view already there. */
  setResolution(resolution: ResolutionLevel): void {
    this.picture = { ...this.picture, resolution };
    this.currentView.setResolution(RESOLUTION_PRESETS[resolution]);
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
    this.currentView = createWorldView(this.canvas, this.island, createModelLibrary(), {
      quality: this.picture.quality, resolution: RESOLUTION_PRESETS[this.picture.resolution],
    });
    this.fit();
    this.currentView.zoomBy(this.zoom);
    if (this.quarterTurns !== 0) this.currentView.rotateBy(this.quarterTurns);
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

function limitZoom(zoom: number): number {
  return Math.min(CLOSEST_ZOOM, Math.max(FURTHEST_ZOOM, zoom));
}
