/** The island map: pinch, drag or scroll to look about; tap a place you know to walk there. */
import { GestureRecogniser } from '../../app/input/gestures';
import type { GridPoint } from '../../core/grid';
import { Game } from '../../game/game';
import type { Site } from '../../world/types';
import { element, fillWith } from '../dom';
import type { OpenStep } from '../../sim/story';
import type { UiContext } from '../uiContext';
import { button } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { paintChart } from './cartography';
import { drawCompass, drawHomeMark, drawLabels, drawNeatLine, drawPersonMark, drawPlayerArrow, drawQuestMark, drawWaitingMark, type MapLabel } from './mapMarks';
import { mapKey } from './mapKey';
import { paintUnexplored } from './unexplored';

/** Closest zoom, in CSS pixels per tile. The furthest, at which the map opens, just fits the whole island. */
const CLOSEST_SCALE = 28;
const ZOOM_STEP = 1.5;
/** How near a tap must land to a place, in CSS pixels. */
const TAP_REACH = 38;

/** Painting the chart takes a moment, so the last island's is kept. */
let paintedChart: { seed: string; chart: HTMLCanvasElement } | null = null;

function chartOf(ui: UiContext): HTMLCanvasElement {
  const { island } = ui.game;
  if (paintedChart?.seed !== island.seed) paintedChart = { seed: island.seed, chart: paintChart(island) };
  return paintedChart.chart;
}

/** How close the map opens on a step, in CSS pixels per tile. */
const STEP_SCALE = 6;

/** Opens on the whole island, or on a step of a quest that the player has asked to be shown. */
export function createMapSheet(ui: UiContext, shownStep?: OpenStep): Sheet {
  const { state, island } = ui.game;
  const chart = chartOf(ui);
  const unexplored = paintUnexplored(state.explored, island.size);
  const playerPlace = Game.positionOf(state.player);
  const known = island.sites.filter((site) => state.discoveredSites.includes(site.id));
  const openSteps = state.quests.flatMap((quest) => ui.story.openSteps(quest));
  const questSites = new Set(openSteps.map(({ siteId }) => siteId));
  const people = state.survivors.filter(({ status }) => ['resident', 'follower', 'met'].includes(status))
    .map(({ id, tile }) => ({ place: middleOf(tile), isWaiting: ui.story.waitingToSay(id).length > 0 }));

  /** Tile at the middle of the canvas, and CSS pixels per tile (0 until the canvas has a size). */
  const opensOn = shownStep?.place ?? playerPlace;
  const camera = { x: opensOn.x, y: opensOn.y, scale: shownStep ? STEP_SCALE : 0 };
  let selected: Site | null = null;
  let isDrawQueued = false;

  const canvas = element('canvas', { class: 'map__canvas' });
  const surface = element('div', { class: 'map__surface' }, canvas);
  const placeCard = element('div', { class: 'map__place' });
  const body = element('div', { class: 'sheet__body map' }, surface,
    element('div', { class: 'map__cartouche' }, element('span', { text: island.name }), element('small', { text: 'from my own observation' })),
    element('div', { class: 'map__zoom' },
      button({ label: '+', spokenLabel: 'Closer', class: 'map__zoom-button', onPress: () => zoomTowardsPlayer(ZOOM_STEP) }),
      button({ label: '−', spokenLabel: 'Further away', class: 'map__zoom-button', onPress: () => zoom(1 / ZOOM_STEP) })),
    mapKey(), placeCard);

  const toScreen = ({ x, y }: GridPoint): GridPoint => ({
    x: (x - camera.x) * camera.scale + canvas.clientWidth / 2, y: (y - camera.y) * camera.scale + canvas.clientHeight / 2,
  });
  const limitScale = (scale: number): number => {
    const fitting = Math.min(canvas.clientWidth, canvas.clientHeight) / island.size;
    return Math.min(CLOSEST_SCALE, Math.max(fitting, scale));
  };
  const limitCentre = (value: number, visiblePixels: number): number => {
    const half = Math.min(island.size / 2, visiblePixels / 2 / camera.scale);
    return Math.min(island.size - half, Math.max(half, value));
  };

  const requestDraw = (): void => {
    if (isDrawQueued) return;
    isDrawQueued = true;
    requestAnimationFrame(() => { isDrawQueued = false; draw(); });
  };

  /** Zooms about a point on the canvas, so what is under the fingers stays there. */
  const zoom = (factor: number, x = canvas.clientWidth / 2, y = canvas.clientHeight / 2): void => {
    const before = camera.scale;
    camera.scale = limitScale(before * factor);
    const shift = 1 / before - 1 / camera.scale;
    camera.x += (x - canvas.clientWidth / 2) * shift;
    camera.y += (y - canvas.clientHeight / 2) * shift;
    requestDraw();
  };

  /** The button zooms about the player while he is in view, since most of the paper is blank at first. */
  const zoomTowardsPlayer = (factor: number): void => {
    const { x, y } = toScreen(state.player.tile);
    const isInView = x > 0 && y > 0 && x < canvas.clientWidth && y < canvas.clientHeight;
    if (!isInView) { zoom(factor); return; }
    // Moves him towards the middle as well as closer.
    camera.x += (state.player.tile.x - camera.x) / 2;
    camera.y += (state.player.tile.y - camera.y) / 2;
    zoom(factor);
  };

  const draw = (): void => {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (width === 0 || height === 0) return;
    camera.scale = limitScale(camera.scale);
    camera.x = limitCentre(camera.x, width);
    camera.y = limitCentre(camera.y, height);

    const pen = preparedPen(canvas);
    pen.fillStyle = 'rgb(203, 192, 163)';
    pen.fillRect(0, 0, width, height);
    const corner = toScreen({ x: 0, y: 0 });
    const extent = island.size * camera.scale;
    pen.drawImage(chart, corner.x, corner.y, extent, extent);
    pen.drawImage(unexplored, corner.x, corner.y, extent, extent);
    drawNeatLine(pen, corner, extent);
    drawMarks(pen);
    drawCompass(pen, width - 52, 58);
  };

  /** One mark for each place, however many things there are to be done at it. */
  const questMarks = [...new Map(openSteps.filter(({ place }) => place !== null).map((step) => [`${step.place!.x},${step.place!.y}`, step])).values()];
  /** The house has a mark of its own, which must not be hidden. */
  const liftedOffHome = ({ siteId, place }: OpenStep): GridPoint => {
    const { x, y } = toScreen(place!);
    return siteId === island.landmarks.familyHome ? { x, y: y - 20 } : { x, y };
  };

  const drawMarks = (pen: CanvasRenderingContext2D): void => {
    for (const { place, isWaiting } of people) {
      drawPersonMark(pen, toScreen(place));
      if (isWaiting) drawWaitingMark(pen, toScreen(place));
    }
    // The places that matter most are named first, and so keep their names when there is no room for all.
    const importance = (site: Site): number => (site.id === selected?.id ? 3 : questSites.has(site.id) ? 2 : site.id === island.landmarks.familyHome || site.id === island.landmarks.village ? 1 : 0);
    const labels = [...known].sort((a, b) => importance(b) - importance(a)).map((site): MapLabel => {
      const place = toScreen(site.centre);
      const isHome = site.id === island.landmarks.familyHome;
      if (isHome) drawHomeMark(pen, place);
      const isMarked = isHome || questSites.has(site.id);
      return { name: site.name, place: { x: place.x, y: place.y + (isMarked ? 19 : 0) }, isSelected: site.id === selected?.id };
    });
    drawLabels(pen, labels, canvas.clientWidth);
    // A quest may point somewhere the player has only heard of, so its mark shows even on blank paper.
    for (const mark of questMarks) drawQuestMark(pen, liftedOffHome(mark), false);
    if (shownStep?.place) drawQuestMark(pen, liftedOffHome(shownStep), true);
    drawPlayerArrow(pen, toScreen(playerPlace), state.player.facing);
  };

  const offerToWalk = (name: string, place: GridPoint): void => fillWith(placeCard, element('div', { class: 'map__place-card' },
    element('span', { class: 'map__place-name', text: name }),
    button({ label: 'Walk here', kind: 'primary', onPress: () => { ui.panels.closeSheet(); ui.walkTo(place); } }),
    button({ label: 'Not now', kind: 'quiet', onPress: () => select(null) })));

  const select = (site: Site | null): void => {
    selected = site;
    if (site) offerToWalk(site.name, site.centre);
    else fillWith(placeCard);
    requestDraw();
  };

  const selectNearest = (x: number, y: number): void => {
    if (ui.debug.isTeleportArmed) {
      const tile = { x: Math.floor((x - canvas.clientWidth / 2) / camera.scale + camera.x), y: Math.floor((y - canvas.clientHeight / 2) / camera.scale + camera.y) };
      if (ui.attempt(ui.debug.teleport(tile))) ui.panels.closeSheet();
      return;
    }
    const within = known
      .map((site) => ({ site, miss: Math.hypot(toScreen(site.centre).x - x, toScreen(site.centre).y - y) }))
      .filter(({ miss, site }) => miss < Math.max(TAP_REACH, site.radius * camera.scale * 0.7))
      .sort((a, b) => a.miss - b.miss);
    select(within[0]?.site ?? null);
  };

  const gestures = new GestureRecogniser(surface, {
    onTap: selectNearest,
    onDrag: (deltaX, deltaY) => {
      camera.x -= deltaX / camera.scale;
      camera.y -= deltaY / camera.scale;
      requestDraw();
    },
    onPinch: zoom,
    onWheel: zoom,
  });
  if (shownStep?.place) offerToWalk(shownStep.objective.description, shownStep.place);
  const resizeObserver = new ResizeObserver(requestDraw);
  resizeObserver.observe(canvas);
  return {
    id: 'map', title: 'Map', className: 'sheet--map sheet--paper', body,
    onClose: () => { gestures.dispose(); resizeObserver.disconnect(); },
  };
}

function middleOf({ x, y }: GridPoint): GridPoint {
  return { x: x + 0.5, y: y + 0.5 };
}

/** Matches the canvas to its size on screen and returns a pen that works in CSS pixels. */
function preparedPen(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const density = Math.min(window.devicePixelRatio, 2);
  const width = Math.round(canvas.clientWidth * density);
  const height = Math.round(canvas.clientHeight * density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const pen = canvas.getContext('2d')!;
  pen.setTransform(density, 0, 0, density, 0, 0);
  pen.imageSmoothingQuality = 'high';
  return pen;
}
