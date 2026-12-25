/**
 * Development page for looking at the world view on its own (viewer.html).
 *
 * URL parameters: hour, sanity, x, y, zoom, yaw (quarter turns), combat=1,
 * inside=<building id>, fog=<density scale>, burning=1, fortified=1, structures=1, active=1 (everything switched on or opened), lamp=<radius>, omen=<kind> (at omenx, omeny, making for towardsx, towardsy; faint=1, unreal=1), quality=high|medium|low,
 * scale=<fixed render scale> (automatic when running, 1 when paused), seed, real=1 (use the
 * real island generator and model library), paused=1 (advance only via `__viewer.step`).
 * Drag pans, wheel or pinch zooms, Q and E turn, click logs what was hit.
 */
import type { IslandData } from '../../../world/types';
import type { OmenKind } from '../../../sim/events';
import type { EntityView, ModelLibrary, SceneConditions } from '../../api';
import type { MeasurableWorldView, RenderQuality } from '../index';
import { createWorldView } from '../index';
import { createFixtureIsland } from './fixtureIsland';
import { createPlaceholderModels } from './placeholderModels';

/** Seconds simulated per frame while stepping by hand, so screenshots are repeatable. */
const MANUAL_STEP_SECONDS = 0.1;
const DRAG_THRESHOLD_PIXELS = 6;

declare global {
  interface Window {
    /** Handles for automated screenshots. */
    __viewer?: { view: MeasurableWorldView; island: IslandData; step(frames: number, seconds?: number): void };
  }
}

const parameters = new URLSearchParams(location.search);
const numberParameter = (name: string, fallback: number): number => {
  const value = parameters.get(name);
  return value === null ? fallback : Number(value);
};

/** Globs rather than plain imports, so this page works even while the real modules do not exist. */
const islandModules = import.meta.glob<{ generateIsland?: (seed: string) => IslandData }>('../../../worldgen/index.ts');
const modelModules = import.meta.glob<{ createModelLibrary?: () => ModelLibrary }>('../../models/index.ts');

async function loadIsland(seed: string): Promise<IslandData> {
  if (parameters.get('real') === '1' && parameters.get('island') !== 'fixture') {
    const generated = (await Object.values(islandModules)[0]?.())?.generateIsland?.(seed);
    if (generated) return generated;
    console.info('viewer: no real island generator yet, using the fixture');
  }
  return createFixtureIsland(seed);
}

async function loadModels(): Promise<ModelLibrary> {
  if (parameters.get('real') === '1' && parameters.get('models') !== 'placeholder') {
    const library = (await Object.values(modelModules)[0]?.())?.createModelLibrary?.();
    if (library) return library;
    console.info('viewer: no real model library yet, using placeholders');
  }
  return createPlaceholderModels();
}

function createEntities(x: number, y: number, time: number, inCombat: boolean, lampRadius: number): EntityView[] {
  const wander = time * 0.5;
  return [
    { key: 'player', model: { type: 'player' }, x, y, facing: 0.5, animation: 'idle', carriesLight: lampRadius > 0, ghostly: false },
    {
      key: 'survivor:1', model: { type: 'survivor', appearanceSeed: 3 },
      x: x - 2.5, y: y + 1, facing: 1.9, animation: 'idle', carriesLight: false, ghostly: false,
    },
    {
      key: 'monster:1', model: { type: 'monster', kind: 'fogwalker' },
      x: x + 3, y: y - 1, facing: -1.3, animation: inCombat ? 'attack' : 'idle', carriesLight: false, ghostly: false,
    },
    {
      key: 'monster:2', model: { type: 'monster', kind: 'gaunt_hound' },
      x: x + Math.cos(wander) * 5, y: y + Math.sin(wander) * 5, facing: -wander, animation: 'walk', carriesLight: false, ghostly: false,
    },
    {
      key: 'monster:ghost', model: { type: 'monster', kind: 'whisperer' },
      x: x - 1, y: y - 3.5, facing: 0.3, animation: 'idle', carriesLight: false, ghostly: true,
    },
  ];
}

function showCombatHighlights(view: MeasurableWorldView, island: IslandData, tileX: number, tileY: number): void {
  const reachable = [];
  for (let y = tileY - 4; y <= tileY + 4; y++) {
    for (let x = tileX - 4; x <= tileX + 4; x++) {
      const isClose = Math.hypot(x - tileX, y - tileY) <= 4.2;
      if (isClose && island.blocked[y * island.size + x] === 0) reachable.push({ x, y });
    }
  }
  view.setHighlights({
    reachable,
    attackable: [{ x: tileX + 3, y: tileY - 1 }],
    provoking: [{ x: tileX + 2, y: tileY - 1 }, { x: tileX + 2, y: tileY }, { x: tileX + 2, y: tileY - 2 }],
    path: [{ x: tileX, y: tileY }, { x: tileX, y: tileY + 1 }, { x: tileX + 1, y: tileY + 2 }, { x: tileX + 2, y: tileY + 2 }],
    hover: { x: tileX - 2, y: tileY - 1 },
  });
}

function attachControls(canvas: HTMLCanvasElement, view: MeasurableWorldView): void {
  const pointers = new Map<number, { x: number; y: number }>();
  let travelled = 0;
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (event) => {
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
    if (pointers.size === 1) travelled = 0;
  });
  canvas.addEventListener('pointermove', (event) => {
    const previous = pointers.get(event.pointerId);
    if (!previous) return;
    const current = { x: event.offsetX, y: event.offsetY };
    if (pointers.size === 1) {
      travelled += Math.hypot(current.x - previous.x, current.y - previous.y);
      if (travelled > DRAG_THRESHOLD_PIXELS) view.panBy(current.x - previous.x, current.y - previous.y);
    } else {
      const other = [...pointers].find(([id]) => id !== event.pointerId)![1];
      const before = Math.hypot(previous.x - other.x, previous.y - other.y);
      const after = Math.hypot(current.x - other.x, current.y - other.y);
      if (before > 0) view.zoomBy(after / before);
    }
    pointers.set(event.pointerId, current);
  });
  const release = (event: PointerEvent): void => { pointers.delete(event.pointerId); };
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('pointerup', (event) => {
    release(event);
    if (travelled > DRAG_THRESHOLD_PIXELS) return;
    const result = view.pick(event.offsetX, event.offsetY);
    console.info('pick', JSON.stringify(result));
    if (result?.type === 'tile') view.setHighlights({ hover: result.tile });
  });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    view.zoomBy(Math.exp(-event.deltaY * 0.0015));
  }, { passive: false });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'q') view.rotateBy(-1);
    if (event.key === 'e') view.rotateBy(1);
    const effects = ['hit', 'miss', 'gunshot', 'fire', 'dispel', 'pickup', 'rune'] as const;
    const effect = effects[Number(event.key) - 1];
    if (effect) view.playEffect(effect, { x: Math.floor(standingAt.x) + 1, y: Math.floor(standingAt.y) + 1 });
  });
}

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const island = await loadIsland(parameters.get('seed') ?? 'fixture');
const models = await loadModels();
const standingAt = {
  x: numberParameter('x', island.playerStart.x + 0.5),
  y: numberParameter('y', island.playerStart.y + 0.5),
};
const conditions: SceneConditions = {
  hourOfDay: numberParameter('hour', 12),
  sanity: numberParameter('sanity', 1),
  playerLightRadius: numberParameter('lamp', 0),
  insideBuildingId: parameters.has('inside') ? numberParameter('inside', 0) : null,
  inCombat: parameters.get('combat') === '1',
  fogDensityScale: numberParameter('fog', 1),
};

const view = createWorldView(canvas, island, models, {
  quality: (parameters.get('quality') ?? 'high') as RenderQuality,
  resolution: parameters.has('scale') || parameters.get('paused') === '1' ? numberParameter('scale', 1) : 'automatic',
});
view.setCameraTarget(standingAt.x, standingAt.y, true);
view.zoomBy(numberParameter('zoom', 1));
if (parameters.has('yaw')) view.rotateBy(numberParameter('yaw', 0));
if (parameters.get('structures') === '1') island.buildPlots.forEach((plot, i) => view.setStructure(plot.id, (['campfire', 'watch_lamp', 'workbench'] as const)[i % 3]!));
if (parameters.get('active') === '1') {
  for (const item of island.interactables) view.setInteractableState(item.id, item.type === 'device' ? { activated: true } : { opened: true });
}
if (conditions.inCombat) showCombatHighlights(view, island, Math.floor(standingAt.x), Math.floor(standingAt.y));
if (parameters.get('fortified') === '1') {
  for (const building of island.buildings) view.setBuildingFortification(building.id, { doorBarred: true, windowsBoarded: true });
}
if (parameters.get('burning') === '1') {
  const [x, y] = [Math.floor(standingAt.x), Math.floor(standingAt.y)];
  view.setBurningTiles([{ x: x + 2, y: y + 2 }, { x: x + 3, y: y + 2 }, { x: x + 2, y: y + 3 }, { x: x - 3, y: y - 1 }]);
}
const omenKind = parameters.get('omen');
if (omenKind) {
  const tile = { x: numberParameter('omenx', Math.floor(standingAt.x) - 5), y: numberParameter('omeny', Math.floor(standingAt.y) - 6) };
  view.render([], conditions, 0); // a watcher needs to know where it is seen from
  view.showOmen({
    kind: omenKind as OmenKind, tile, intensity: parameters.get('faint') === '1' ? 'faint' : 'sharp',
    unreal: parameters.get('unreal') === '1',
    towards: { x: numberParameter('towardsx', tile.x + 8), y: numberParameter('towardsy', tile.y) },
  });
}
attachControls(canvas, view);
window.addEventListener('resize', () => view.resize(canvas.clientWidth, canvas.clientHeight));

let time = 0;
function advance(deltaSeconds: number): void {
  time += deltaSeconds;
  view.render(createEntities(standingAt.x, standingAt.y, time, conditions.inCombat, conditions.playerLightRadius), conditions, deltaSeconds);
}
function step(frames: number, seconds = MANUAL_STEP_SECONDS): void {
  for (let i = 0; i < frames; i++) advance(seconds);
}
window.__viewer = { view, island, step };

if (parameters.get('paused') !== '1') {
  let previous = performance.now();
  const loop = (now: number): void => {
    advance((now - previous) / 1000);
    previous = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
