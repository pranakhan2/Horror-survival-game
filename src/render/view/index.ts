/**
 * The world view: assembles terrain, water, scenery, creatures, light, fog and
 * post-processing into the `WorldView` the game talks to. Each concern lives in its
 * own file; this one only wires them together and sets the order of a frame.
 */
import * as THREE from 'three';
import { SEA_LEVEL } from '../../world/types';
import type { IslandData } from '../../world/types';
import type { ModelLibrary, WorldView } from '../api';
import { Atmosphere } from './atmosphere';
import { BillboardBatch } from './billboards';
import { Buildings } from './buildings';
import { CameraRig } from './cameraRig';
import { VisibleCells } from './cellCulling';
import { Effects } from './effects';
import { Entities } from './entities';
import { FogBanks } from './fogBanks';
import { GroundCover } from './groundCover';
import { GroundFire } from './groundFire';
import { HeightField } from './heightField';
import { Highlights } from './highlights';
import { InnerRooms } from './innerRooms';
import { Interactables } from './interactables';
import { LampGlow, LightPool } from './lampGlow';
import { LighthouseBeam } from './lighthouseBeam';
import { Lighting } from './lighting';
import { smoothstep } from './maths';
import { Omens } from './omens';
import { Picker } from './picking';
import { PostProcessing } from './postProcessing';
import type { RenderQuality } from './quality';
import { QUALITY_SETTINGS } from './quality';
import type { Resolution } from './renderResolution';
import { RenderResolution } from './renderResolution';
import { RoadMap } from './roadMap';
import { Roads } from './roads';
import { Scenery } from './scenery';
import { SetPieces } from './setPieces';
import { SurfaceMaterials } from './surfaceMaterials';
import { GroundPainter, createTerrain } from './terrainMesh';
import { Water } from './water';

export type { RenderQuality } from './quality';
export { RESOLUTION_PRESETS } from './renderResolution';
export type { Resolution } from './renderResolution';

export interface WorldViewOptions {
  /** Defaults to 'high'. */
  quality?: RenderQuality;
  /**
   * 'automatic' (the default) draws as sharply as the device can keep up with. A number fixes the
   * share of full resolution along each edge, 0.25..1, and turns the automatic scaling off.
   */
  resolution?: Resolution;
}

/** What the last frame cost, for performance checks. */
export interface FrameStatistics {
  drawCalls: number;
  triangles: number;
  /** Share of full resolution now in use along each edge (1 = as sharp as the screen, up to the quality's limit). */
  renderScale: number;
  /** Size of the drawing buffer, in physical pixels. */
  pixelWidth: number;
  pixelHeight: number;
}

/** A `WorldView` that can also report on itself. */
export interface MeasurableWorldView extends WorldView {
  readonly frameStatistics: FrameStatistics;
  /** Changes `WorldViewOptions.resolution` on the spot, without rebuilding the view. */
  setResolution(resolution: Resolution): void;
}

/** Longest step the animation will take in one go, in seconds; hides hitches after a tab switch. */
const LONGEST_FRAME = 0.1;
/** Scenery further than this from the view's centre is lost in fog, relative to the visible width. */
const SCENERY_REACH_FACTOR = 0.95;
const MINIMUM_SCENERY_REACH = 27;
const SPRITE_CAPACITY = 1400;
/** Height of the player's chest above the ground: scenery hiding this point thins out. */
const SUBJECT_HEIGHT = 0.7;
/** Brightness swing of the ritual fog, and its speed in radians per second. */
const RITUAL_PULSE = 0.14;
const RITUAL_PULSE_RATE = 0.7;
const PLAYER_KEY = 'player';

export function createWorldView(
  canvas: HTMLCanvasElement, island: IslandData, models: ModelLibrary, options: WorldViewOptions = {},
): MeasurableWorldView {
  const quality = QUALITY_SETTINGS[options.quality ?? 'high'];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
  renderer.shadowMap.enabled = quality.shadowMapSize > 0;
  renderer.shadowMap.type = THREE.BasicShadowMap; // smoothed by leanLighting.ts
  renderer.info.autoReset = false;

  const scene = new THREE.Scene();
  const background = new THREE.Color();
  scene.background = background;

  const ground = new HeightField(island);
  const ritualSite = island.sites[island.landmarks.ritualSite]?.centre ?? { x: -1000, y: -1000 };
  const atmosphere = new Atmosphere(ground, ritualSite, quality.mistSamples);
  const materials = new SurfaceMaterials(atmosphere);
  const roadMap = new RoadMap(island);
  const painter = new GroundPainter(island, roadMap);

  const terrain = createTerrain(island, ground, painter, materials);
  const roads = new Roads(island, ground, roadMap, atmosphere);
  const groundCover = new GroundCover(island, ground, painter, roadMap, materials, quality.groundCoverDensity);
  const water = new Water(atmosphere);
  const scenery = new Scenery(island, models, ground, materials);
  const buildings = new Buildings(island, models, ground, materials, atmosphere);
  const innerRooms = new InnerRooms(island, models, ground, materials);
  const lamps = new LampGlow([...scenery.lampSpots, ...buildings.lampSpots], ground, atmosphere);
  const beam = new LighthouseBeam(atmosphere);
  const interactables = new Interactables(island, models, ground, materials, lamps, buildings.greatLamps, beam);
  const setPieces = new SetPieces(island, models, ground, materials, lamps);
  const entities = new Entities(models, ground, materials, atmosphere);
  const highlights = new Highlights(ground);
  const effects = new Effects(ground);
  const groundFire = new GroundFire(ground);
  const sprites = new BillboardBatch(SPRITE_CAPACITY, atmosphere);
  const omens = new Omens(models, ground, atmosphere, buildings, lamps);
  const lights = new LightPool(quality.pointLights);
  const lighting = new Lighting(quality.shadowMapSize);
  const fogBanks = quality.fogBanks ? new FogBanks(ground, atmosphere) : null;

  scene.add(
    terrain, roads.group, groundCover.group, water.mesh, scenery.group, buildings.group, innerRooms.group, interactables.group, setPieces.group,
    entities.group, highlights.mesh, lamps.pools, beam.mesh, sprites.mesh, lights.group, lighting.group, omens.group,
  );
  if (fogBanks) scene.add(fogBanks.mesh);

  const rig = new CameraRig(ground);
  const picker = new Picker(rig.camera, ground, entities, interactables, innerRooms, island.size);
  const visibleCells = new VisibleCells(island.size);
  const postProcessing = new PostProcessing(renderer, scene, rig.camera, quality);
  /** In CSS pixels, so picking and projecting do not depend on how sharply the world is drawn. */
  const viewport = { width: 1, height: 1 };
  const resolution = new RenderResolution(options.resolution ?? 'automatic');
  const frameStatistics: FrameStatistics = { drawCalls: 0, triangles: 0, renderScale: 1, pixelWidth: 1, pixelHeight: 1 };
  let time = 0;
  let insideBuildingId: number | null = null;

  /** Tells the shaders where the camera looks, where the player is and how warm the lamplight in the fog should be. */
  const updateAtmosphere = (): void => {
    const { uniforms } = atmosphere;
    uniforms.atmosphereTime.value = time;
    uniforms.atmosphereFocus.value.copy(rig.focus);
    uniforms.atmosphereViewAway.value.copy(rig.viewAway);
    const player = entities.positionOf(PLAYER_KEY);
    uniforms.atmosphereSeeThrough.value = player ? 1 : 0;
    if (player) uniforms.atmosphereSubject.value.copy(player).setY(player.y + SUBJECT_HEIGHT);
    const { lampStrength, fogColour } = lighting.ambience;
    uniforms.atmosphereLampScatter.value.setRGB(0.055, 0.031, 0.012).multiplyScalar(smoothstep(0.1, 1, lampStrength));
    // The ritual fog swells and fades slowly, as if something under it were breathing.
    uniforms.atmosphereRitualColour.value.multiplyScalar(1 + RITUAL_PULSE * Math.sin(time * RITUAL_PULSE_RATE));
    background.copy(fogColour);
  };

  /** Sizes the drawing buffer for the viewport and the render scale. The canvas keeps its size on the page. */
  const sizeDrawingBuffer = (): void => {
    const pixelRatio = Math.min(window.devicePixelRatio, quality.maximumPixelRatio) * resolution.scale;
    frameStatistics.renderScale = resolution.scale;
    frameStatistics.pixelWidth = Math.max(1, Math.round(viewport.width * pixelRatio));
    frameStatistics.pixelHeight = Math.max(1, Math.round(viewport.height * pixelRatio));
    renderer.setPixelRatio(1);
    renderer.setSize(frameStatistics.pixelWidth, frameStatistics.pixelHeight, false);
    postProcessing.resize(frameStatistics.pixelWidth, frameStatistics.pixelHeight, resolution.scale);
  };

  const screenPlace = new THREE.Vector3();
  const isOnScreen = (place: THREE.Vector3): boolean => {
    screenPlace.copy(place).project(rig.camera);
    return Math.abs(screenPlace.x) < 1 && Math.abs(screenPlace.y) < 1;
  };

  const view: MeasurableWorldView = {
    frameStatistics,

    render(entityViews, conditions, deltaSeconds) {
      if (resolution.noteFrame(performance.now())) sizeDrawingBuffer();
      const step = Math.min(Math.max(deltaSeconds, 0), LONGEST_FRAME);
      time += step;
      insideBuildingId = conditions.insideBuildingId;

      rig.update(conditions.inCombat, step);
      lighting.update(conditions.hourOfDay, rig.focus, rig.tilesAcross, conditions.fogDensityScale, atmosphere, step);
      const { lampStrength } = lighting.ambience;
      materials.setLampStrength(lampStrength);

      const reach = Math.max(MINIMUM_SCENERY_REACH, rig.tilesAcross * SCENERY_REACH_FACTOR);
      visibleCells.update(rig.camera, rig.focus, reach);
      scenery.update(visibleCells, insideBuildingId);
      groundCover.update(visibleCells);
      buildings.update(insideBuildingId, step);
      innerRooms.update(buildings.shownBuildingId, step);
      water.follow(rig.focus);
      setPieces.update(time);
      fogBanks?.update(time, rig.focus);

      sprites.begin();
      omens.update(step, { focus: rig.focus, viewAway: rig.viewAway, lampStrength, sprites, isOnScreen });
      lamps.update(time, lampStrength, rig.focus, insideBuildingId, sprites, lights);
      interactables.update(time, step, rig.focus, insideBuildingId, sprites);
      entities.update(entityViews, conditions, time, step, rig.focus, reach, sprites, lights);
      effects.update(step, sprites, lights);
      groundFire.update(time, step, rig.focus, sprites, lights);
      sprites.commit();
      lights.commit();
      beam.update(time, lampStrength);
      highlights.update(time);
      updateAtmosphere();

      renderer.info.reset();
      postProcessing.render(conditions, time, step);
      frameStatistics.drawCalls = renderer.info.render.calls;
      frameStatistics.triangles = renderer.info.render.triangles;
    },

    resize(width, height) {
      viewport.width = Math.max(1, width);
      viewport.height = Math.max(1, height);
      rig.resize(viewport.width, viewport.height);
      sizeDrawingBuffer();
    },

    setResolution(choice) {
      resolution.choose(choice);
      sizeDrawingBuffer();
    },

    setCameraTarget: (x, y, snap = false) => rig.setTarget(x, y, snap),
    zoomBy: (factor) => rig.zoomBy(factor),
    rotateBy: (quarterTurns) => rig.rotateBy(quarterTurns),
    panBy: (deltaX, deltaY) => rig.panBy(deltaX, deltaY),

    pick: (screenX, screenY) =>
      picker.pick(screenX, screenY, viewport, rig.tilesAcross / viewport.width, insideBuildingId),

    project(x, y, heightAboveGround = 0) {
      const point = new THREE.Vector3(x, Math.max(ground.surfaceAt(x, y), SEA_LEVEL) + heightAboveGround, y).project(rig.camera);
      const visible = Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && point.z < 1;
      return { x: ((point.x + 1) / 2) * viewport.width, y: ((1 - point.y) / 2) * viewport.height, visible };
    },

    setHighlights: (changes) => highlights.set(changes),
    setInteractableState: (id, state) => interactables.setState(id, state),
    setStructure: (plotId, kind) => setPieces.setStructure(plotId, kind),
    setBuildingFortification(buildingId, state) {
      buildings.setFortification(buildingId, state);
      lamps.setWindowsDark(buildingId, state.windowsBoarded);
    },
    setBuildingUnlocked: (buildingId) => buildings.setUnlocked(buildingId),
    setInnerDoorOpen: (innerDoorId) => innerRooms.setDoorOpen(innerDoorId),
    setBurningTiles: (tiles) => groundFire.setTiles(tiles),
    setFerryVisible: (visible) => setPieces.setFerryVisible(visible),
    setFerryPose: (x, y, rotation) => setPieces.setFerryPose(x, y, rotation),
    showOmen: (omen) => omens.show(omen),
    playEffect: (kind, tile) => effects.play(kind, tile),

    dispose() {
      terrain.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
      for (const part of [
        roads, roadMap, groundCover, water, scenery, buildings, innerRooms, lamps, beam, interactables, setPieces, entities, highlights,
        sprites, omens, lighting, materials, atmosphere, ground, postProcessing,
      ]) part.dispose();
      fogBanks?.dispose();
      scene.clear();
      renderer.dispose();
    },
  };

  view.setCameraTarget(island.playerStart.x + 0.5, island.playerStart.y + 0.5, true);
  view.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
  return view;
}
