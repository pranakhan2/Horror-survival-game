/**
 * Foreshadowing: small staged moments that are gone before the player can be sure of
 * them. None of these are creatures of the game. They cannot be tapped, hit or walked
 * into; each is an illusion with a beginning, a middle and an end, and only one of
 * each kind is ever on stage. Models are built the first time they are needed.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import type { Omen } from '../../sim/events';
import { SEA_LEVEL } from '../../world/types';
import type { AnimatedModel, ModelLibrary } from '../api';
import { PALETTE } from '../palette';
import type { Atmosphere } from './atmosphere';
import type { BillboardBatch } from './billboards';
import type { Buildings } from './buildings';
import type { HeightField } from './heightField';
import type { LampGlow } from './lampGlow';
import { latticeHash, smoothstep } from './maths';
import { WaterShadow, WindowFace } from './omenSheets';
import { Silhouette } from './silhouettes';

type Intensity = Omen['intensity'];

/** A still figure: seconds to appear, to stand there, and to fade. */
const FIGURE = { appear: 1.5, stand: { faint: 4.5, sharp: 3.2 }, fade: 1.2, seed: 7, stature: 1.06 };
/** Walking this close to it, in tiles, makes it vanish within `FLEE_SECONDS`. */
const FIGURE_SHYNESS = 6;
const FLEE_SECONDS = 0.35;
const FIGURE_LOOK: Record<Intensity, { opacity: number; fogPiercing: number }> = {
  faint: { opacity: 0.5, fogPiercing: 0.16 },
  sharp: { opacity: 0.92, fogPiercing: 0.42 },
};

/**
 * The figure that is only in the player's mind: the uncle, who is dead. Everything about it is
 * slightly too plain. It is pale, the fog does not take it, and it lets the player come almost within
 * reach before it is, from one moment to the next, not there. It gives up waiting after `stand` seconds.
 */
const UNCLE = { seed: 7, stature: 1.06, appear: 0.6, stand: 16, fade: 1.6, shyness: 2.3, opacity: 0.94, fogPiercing: 0.5 };

/** Something running: tiles per second, and how long it may take, in seconds. */
const RUNNER = { speed: 11.5, briefest: 0.5, longest: 0.95, size: 1.2, stretch: 1.3, stoop: 0.86, strideRate: 2.3 };
const RUNNER_LOOK: Record<Intensity, { opacity: number; fogPiercing: number }> = {
  faint: { opacity: 0.72, fogPiercing: 0.4 },
  sharp: { opacity: 1, fogPiercing: 0.68 },
};
/** The smear behind a runner and the fog it stirs up. */
const SMEAR_COUNT = 9;
const SMEAR_SECONDS = 0.24;
const STIRRED_FOG_COUNT = 12;
const STIRRED_FOG_SECONDS = 1.7;

const WATCHER = { appear: 0.5, stay: 2.1, vanish: 0.12 };
/** The nearest window in view within this many tiles is used, or failing that the nearest doorway. */
const WATCHER_REACH = 12;
/** Whoever stands in a doorway for want of a window: paler than a man, dimmer than the unreal figure. */
const DOORWAY_LOOK: Record<Intensity, { opacity: number; fogPiercing: number }> = {
  faint: { opacity: 0.6, fogPiercing: 0.2 },
  sharp: { opacity: 0.92, fogPiercing: 0.4 },
};

const SWIMMER = { seconds: 6.5, fadeShare: 0.2, wanderWithoutGoal: 7 };

const BIRDS = { count: { faint: 9, sharp: 17 }, seconds: 4.2, size: 0.17 };

const LAMP_DIP_REACH = 15;
/** Brightness of the lamps over the course of a dip: [seconds, brightness]. */
const LAMP_DIP: readonly (readonly [number, number])[] = [
  [0, 1], [0.05, 0.12], [0.16, 0.08], [0.2, 0.7], [0.26, 0.05], [0.52, 0.03], [0.56, 0.4], [0.62, 0.05], [0.84, 0.04], [0.92, 0.8], [1.15, 1],
];

/** A scene in progress. `update` returns false once it is over. */
interface Scene {
  age: number;
  update(age: number, frame: OmenFrame): boolean;
  end(): void;
}

interface OmenFrame {
  focus: THREE.Vector3;
  viewAway: THREE.Vector2;
  lampStrength: number;
  sprites: BillboardBatch;
  isOnScreen: (place: THREE.Vector3) => boolean;
}

export class Omens {
  readonly group = new THREE.Group();
  private readonly scenes = new Map<Omen['kind'], Scene>();
  private readonly watcher: WindowFace;
  private readonly swimmer: WaterShadow;
  private readonly figures = new Map<string, Silhouette>();
  /** How the last frame was seen and lit; a watcher needs a window that faces the camera. */
  private readonly lastFrame = { viewAway: new THREE.Vector2(0, -1), lampStrength: 0, isOnScreen: (_place: THREE.Vector3): boolean => true };

  constructor(
    private readonly models: ModelLibrary, private readonly ground: HeightField, private readonly atmosphere: Atmosphere,
    private readonly buildings: Buildings, private readonly lamps: LampGlow,
  ) {
    this.watcher = new WindowFace(atmosphere);
    this.swimmer = new WaterShadow(atmosphere);
    this.group.add(this.watcher.mesh, this.swimmer.mesh);
  }

  /** Begins an omen, cutting short any other of its kind. Kinds that are only heard do nothing here. */
  show(omen: Omen): void {
    const { kind, tile } = omen;
    if (!tile) return;
    const scene = this.stage(omen, tile);
    if (!scene) return;
    this.scenes.get(kind)?.end();
    this.scenes.set(kind, scene);
  }

  update(deltaSeconds: number, frame: OmenFrame): void {
    this.lastFrame.viewAway.copy(frame.viewAway);
    this.lastFrame.lampStrength = frame.lampStrength;
    this.lastFrame.isOnScreen = frame.isOnScreen;
    for (const [kind, scene] of this.scenes) {
      scene.age += deltaSeconds;
      if (scene.update(scene.age, frame)) continue;
      scene.end();
      this.scenes.delete(kind);
    }
  }

  dispose(): void {
    this.watcher.dispose();
    this.swimmer.dispose();
    for (const figure of this.figures.values()) figure.dispose();
  }

  private stage({ kind, towards, intensity, unreal }: Omen, tile: GridPoint): Scene | null {
    switch (kind) {
      case 'figure_in_fog': return unreal ? this.uncle(tile) : this.figureInFog(tile, intensity);
      case 'crossing': return this.crossing(tile, towards, intensity);
      case 'watcher_at_window': return this.watcherAtWindow(tile, intensity);
      case 'shape_in_water': return this.shapeInWater(tile, towards, intensity);
      case 'birds_rise': return this.birdsRise(tile, intensity);
      case 'lamps_flicker': return this.lampsFlicker(tile);
      case 'door_slams':
        this.buildings.slamDoorNear(tile.x + 0.5, tile.y + 0.5);
        return null;
      default: return null;
    }
  }

  private figureInFog(tile: GridPoint, intensity: Intensity): Scene {
    const figure = this.silhouette('figure', () => this.models.createSurvivor(FIGURE.seed));
    const place = this.standingPlace(tile);
    const look = FIGURE_LOOK[intensity];
    const standsUntil = FIGURE.appear + FIGURE.stand[intensity];
    let presence = 0;
    let lastAge = 0;
    let isDiscovered = false;
    figure.root.position.copy(place);
    figure.root.scale.setScalar(FIGURE.stature);
    let isPosed = false;
    return {
      age: 0,
      update: (age, { focus }) => {
        const elapsed = age - lastAge;
        lastAge = age;
        const distance = Math.hypot(focus.x - place.x, focus.z - place.z);
        isDiscovered ||= distance < FIGURE_SHYNESS;
        if (!isPosed) {
          // It turns to face the player once, and after that does not so much as breathe.
          figure.root.rotation.y = Math.atan2(focus.x - place.x, focus.z - place.z);
          figure.pose('idle', 0);
          isPosed = true;
        }
        const wanted = smoothstep(0, FIGURE.appear, age) * (1 - smoothstep(standsUntil, standsUntil + FIGURE.fade, age));
        presence = isDiscovered ? Math.min(wanted, presence - elapsed / FLEE_SECONDS) : wanted;
        figure.show(look.opacity * Math.max(0, presence), look.fogPiercing);
        return isDiscovered ? presence > 0 : age < standsUntil + FIGURE.fade;
      },
      end: () => figure.show(0, 0),
    };
  }

  private uncle(tile: GridPoint): Scene {
    const figure = this.silhouette('uncle', () => this.models.createSurvivor(UNCLE.seed), UNCLE_COLOUR);
    // In a doorway he stands on the step, or the shut door would hide him; on the water, he stands on the water.
    const place = this.buildings.doorwayAt(tile)?.position ?? this.standingPlace(tile);
    place.y = Math.max(place.y, SEA_LEVEL);
    figure.root.position.copy(place);
    figure.root.scale.setScalar(UNCLE.stature);
    figure.pose('idle', 0);
    let hasGone = false;
    return {
      age: 0,
      update: (age, { focus }) => {
        const [x, z] = [focus.x - place.x, focus.z - place.z];
        hasGone ||= Math.hypot(x, z) < UNCLE.shyness;
        // He does not stir, yet he is always facing the player.
        figure.root.rotation.y = Math.atan2(x, z);
        const presence = smoothstep(0, UNCLE.appear, age) * (1 - smoothstep(UNCLE.stand, UNCLE.stand + UNCLE.fade, age));
        figure.show(hasGone ? 0 : UNCLE.opacity * presence, UNCLE.fogPiercing);
        return !hasGone && age < UNCLE.stand + UNCLE.fade;
      },
      end: () => figure.show(0, 0),
    };
  }

  private crossing(tile: GridPoint, towards: GridPoint | null, intensity: Intensity): Scene {
    const runner = this.silhouette('runner', () => this.models.createMonster('gaunt_hound'));
    const start = { x: tile.x + 0.5, y: tile.y + 0.5 };
    const goal = towards ? { x: towards.x + 0.5, y: towards.y + 0.5 } : { x: start.x + 6, y: start.y };
    const distance = Math.max(0.5, Math.hypot(goal.x - start.x, goal.y - start.y));
    const heading = { x: (goal.x - start.x) / distance, y: (goal.y - start.y) / distance };
    const runSeconds = THREE.MathUtils.clamp(distance / RUNNER.speed, RUNNER.briefest, RUNNER.longest);
    const look = RUNNER_LOOK[intensity];
    runner.root.rotation.set(0, Math.atan2(heading.x, heading.y), 0);
    runner.root.rotation.order = 'YXZ';
    runner.root.scale.set(RUNNER.size, RUNNER.size * RUNNER.stoop, RUNNER.size * RUNNER.stretch);
    const placeAt = (progress: number): THREE.Vector3 => {
      const x = start.x + (goal.x - start.x) * progress;
      const y = start.y + (goal.y - start.y) * progress;
      return new THREE.Vector3(x, this.ground.surfaceAt(x, y), y);
    };
    return {
      age: 0,
      update: (age, { sprites }) => {
        const progress = age / runSeconds;
        if (progress < 1) {
          const place = placeAt(progress);
          const bound = Math.abs(Math.sin(progress * Math.PI * Math.max(2, Math.round(distance / 2.2))));
          runner.root.position.copy(place).setY(place.y + bound * 0.16);
          runner.root.rotation.x = 0.16 - bound * 0.3; // shoulders low, haunches high: it does not run like a dog
          runner.root.rotation.z = Math.sin(age * 31) * 0.07;
          runner.pose('walk', age * RUNNER.strideRate);
        }
        const presence = smoothstep(0, 0.1, progress) * (1 - smoothstep(0.84, 1, progress));
        runner.show(look.opacity * presence, look.fogPiercing);
        this.addSmear(age, runSeconds, placeAt, look.opacity, sprites);
        this.addStirredFog(age, runSeconds, placeAt, tile, sprites);
        return age < runSeconds + STIRRED_FOG_SECONDS;
      },
      end: () => runner.show(0, 0),
    };
  }

  /** Darkness hanging for a moment where the runner has just been. */
  private addSmear(age: number, runSeconds: number, placeAt: (progress: number) => THREE.Vector3, opacity: number, sprites: BillboardBatch): void {
    for (let i = 1; i <= SMEAR_COUNT; i++) {
      const lag = (i / SMEAR_COUNT) * SMEAR_SECONDS;
      const progress = (age - lag) / runSeconds;
      if (progress < 0.05 || progress > 1) continue;
      const place = placeAt(progress);
      sprites.add(place.setY(place.y + 0.42), 0.62 - 0.22 * (lag / SMEAR_SECONDS), SMEAR_COLOUR, opacity * 0.55 * (1 - lag / SMEAR_SECONDS), 'smoke');
    }
  }

  /** Mist kicked up along the path, which hangs, rolls outwards and settles after the runner has gone. */
  private addStirredFog(
    age: number, runSeconds: number, placeAt: (progress: number) => THREE.Vector3, tile: GridPoint, sprites: BillboardBatch,
  ): void {
    for (let i = 0; i < STIRRED_FOG_COUNT; i++) {
      const progress = (i + 0.5) / STIRRED_FOG_COUNT;
      const puffAge = (age - progress * runSeconds) / STIRRED_FOG_SECONDS;
      if (puffAge <= 0 || puffAge >= 1) continue;
      const sideways = (latticeHash(tile.x + i, tile.y, 5) - 0.5) * 1.6 * (0.4 + puffAge);
      const place = placeAt(progress);
      place.x += sideways;
      place.z += (latticeHash(tile.x + i, tile.y, 6) - 0.5) * 1.6 * (0.4 + puffAge);
      place.y += 0.25 + puffAge * 0.55;
      sprites.add(place, 0.5 + puffAge * 0.95, STIRRED_FOG_COLOUR, 0.3 * smoothstep(0, 0.12, puffAge) * (1 - puffAge) ** 1.5, 'smoke');
    }
  }

  private watcherAtWindow(tile: GridPoint, intensity: Intensity): Scene | null {
    const { viewAway, isOnScreen } = this.lastFrame;
    const pane = this.buildings.windowNear(tile.x + 0.5, tile.y + 0.5, WATCHER_REACH, viewAway, isOnScreen);
    if (!pane) return this.watcherInDoorway(tile, intensity);
    this.watcher.standAt(pane.position, pane.outward, pane.isLit ? this.lastFrame.lampStrength : 0);
    const strongest = intensity === 'sharp' ? 1 : 0.7;
    return {
      age: 0,
      update: (age) => {
        // It comes up slowly out of the dark, and then between one blink and the next it is not there.
        this.watcher.setOpacity(strongest * watcherPresence(age));
        return age < WATCHER_SECONDS;
      },
      end: () => this.watcher.setOpacity(0),
    };
  }

  /** With no window to look out of, it stands at the nearest door. */
  private watcherInDoorway(tile: GridPoint, intensity: Intensity): Scene | null {
    const { viewAway, isOnScreen } = this.lastFrame;
    const doorway = this.buildings.doorwayNear(tile.x + 0.5, tile.y + 0.5, WATCHER_REACH, viewAway, isOnScreen);
    if (!doorway) return null;
    const figure = this.silhouette('doorway', () => this.models.createSurvivor(FIGURE.seed), DOORWAY_COLOUR);
    const look = DOORWAY_LOOK[intensity];
    figure.root.position.copy(doorway.position);
    figure.root.rotation.y = Math.atan2(doorway.outward.x, doorway.outward.z);
    figure.pose('idle', 0);
    return {
      age: 0,
      update: (age) => {
        figure.show(look.opacity * watcherPresence(age), look.fogPiercing);
        return age < WATCHER_SECONDS;
      },
      end: () => figure.show(0, 0),
    };
  }

  private shapeInWater(tile: GridPoint, towards: GridPoint | null, intensity: Intensity): Scene {
    const start = { x: tile.x + 0.5, y: tile.y + 0.5 };
    const goal = towards ? { x: towards.x + 0.5, y: towards.y + 0.5 } : { x: start.x + SWIMMER.wanderWithoutGoal, y: start.y };
    const distance = Math.max(0.5, Math.hypot(goal.x - start.x, goal.y - start.y));
    const heading = { x: (goal.x - start.x) / distance, y: (goal.y - start.y) / distance };
    const strongest = intensity === 'sharp' ? 1 : 0.65;
    return {
      age: 0,
      update: (age) => {
        const progress = age / SWIMMER.seconds;
        this.swimmer.swimAt(start.x + (goal.x - start.x) * progress, start.y + (goal.y - start.y) * progress, heading);
        this.swimmer.setOpacity(strongest * smoothstep(0, SWIMMER.fadeShare, progress) * (1 - smoothstep(1 - SWIMMER.fadeShare, 1, progress)));
        return progress < 1;
      },
      end: () => this.swimmer.setOpacity(0),
    };
  }

  private birdsRise(tile: GridPoint, intensity: Intensity): Scene {
    const base = this.standingPlace(tile);
    const count = BIRDS.count[intensity];
    const chance = (bird: number, salt: number): number => latticeHash(tile.x * 64 + bird, tile.y, salt);
    return {
      age: 0,
      update: (age, { sprites }) => {
        for (let bird = 0; bird < count; bird++) {
          const flight = (age - chance(bird, 1) * 0.45) / BIRDS.seconds;
          if (flight <= 0 || flight >= 1) continue;
          const direction = chance(bird, 2) * Math.PI * 2;
          const outward = 0.7 * chance(bird, 3) + flight ** 1.2 * (4 + 6 * chance(bird, 4));
          const place = base.clone();
          place.x += Math.cos(direction + flight * 0.9) * outward;
          place.z += Math.sin(direction + flight * 0.9) * outward;
          place.y += 0.2 + flight ** 0.75 * (4.5 + 4 * chance(bird, 5)) + Math.sin(age * 9 + bird) * 0.06;
          sprites.add(place, BIRDS.size * (0.8 + 0.5 * chance(bird, 6)), BIRD_COLOUR, 1 - smoothstep(0.7, 1, flight), 'bird');
        }
        return age < BIRDS.seconds + 0.45;
      },
      end: () => undefined,
    };
  }

  private lampsFlicker(tile: GridPoint): Scene {
    const lastBeat = LAMP_DIP[LAMP_DIP.length - 1]![0];
    return {
      age: 0,
      update: (age) => {
        this.lamps.dim(tile.x + 0.5, tile.y + 0.5, LAMP_DIP_REACH, brightnessAt(age));
        return age < lastBeat;
      },
      end: () => this.lamps.dim(0, 0, 0, 1),
    };
  }

  /** Built on first use, then kept for the next time. */
  private silhouette(role: 'figure' | 'runner' | 'uncle' | 'doorway', create: () => AnimatedModel, paleColour?: THREE.Color): Silhouette {
    let silhouette = this.figures.get(role);
    if (!silhouette) {
      silhouette = new Silhouette(create(), this.atmosphere, paleColour);
      this.figures.set(role, silhouette);
      this.group.add(silhouette.root);
    }
    return silhouette;
  }

  private standingPlace(tile: GridPoint): THREE.Vector3 {
    return new THREE.Vector3(tile.x + 0.5, this.ground.surfaceAt(tile.x + 0.5, tile.y + 0.5), tile.y + 0.5);
  }
}

const UNCLE_COLOUR = new THREE.Color(PALETTE.monsterPale).multiplyScalar(0.8);
const DOORWAY_COLOUR = new THREE.Color(PALETTE.monsterPale).multiplyScalar(0.55);
const SMEAR_COLOUR = new THREE.Color(PALETTE.monsterDark).multiplyScalar(0.3);
const STIRRED_FOG_COLOUR = new THREE.Color(PALETTE.foam);
const BIRD_COLOUR = new THREE.Color(PALETTE.monsterDark);

const WATCHER_SECONDS = WATCHER.appear + WATCHER.stay + WATCHER.vanish;

/** 0..1 over the time a watcher is there. */
function watcherPresence(age: number): number {
  return smoothstep(0, WATCHER.appear, age) * (1 - smoothstep(WATCHER_SECONDS - WATCHER.vanish, WATCHER_SECONDS, age));
}

function brightnessAt(age: number): number {
  const next = LAMP_DIP.findIndex(([time]) => time > age);
  if (next <= 0) return 1;
  const [fromTime, from] = LAMP_DIP[next - 1]!;
  const [toTime, to] = LAMP_DIP[next]!;
  return from + ((to - from) * (age - fromTime)) / (toTime - fromTime);
}
