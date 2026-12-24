/**
 * Brief visual punctuation: sparks, muzzle flashes, dispersing fog. Every effect is
 * a burst of simple particles drawn through the shared billboard batch, sometimes
 * with a flash of real light. The jitter is cosmetic, so it need not be seeded.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import type { WorldView } from '../api';
import { PALETTE } from '../palette';
import type { BillboardBatch, SpriteStyle } from './billboards';
import type { HeightField } from './heightField';
import type { LightPool } from './lampGlow';

export type EffectKind = Parameters<WorldView['playEffect']>[0];

const MAXIMUM_PARTICLES = 420;

interface ParticleRecipe {
  count: number;
  colour: number;
  /** Multiplies the colour; above 1 the particle blooms. */
  brightness: number;
  style: SpriteStyle;
  /** Lifetime range in seconds. */
  life: readonly [number, number];
  /** Half-size at birth and at death, in tiles. */
  size: readonly [number, number];
  opacity: number;
  /** Radius of the ring or ball the particles start on, in tiles. */
  spawnRadius: number;
  /** Speed away from the centre in tiles per second; negative draws particles inwards. */
  outwardSpeed: readonly [number, number];
  upwardSpeed: readonly [number, number];
  /** Downward acceleration, in tiles per second squared; negative rises. */
  gravity: number;
  /** Height above the ground where the burst is centred. */
  height: number;
  /** Seconds to wait before the burst. */
  delay?: number;
}

interface FlashRecipe {
  colour: number;
  intensity: number;
  reach: number;
  seconds: number;
}

interface EffectRecipe {
  particles: readonly ParticleRecipe[];
  flash?: FlashRecipe;
}

const EFFECTS: Record<EffectKind, EffectRecipe> = {
  hit: {
    particles: [
      { count: 1, colour: PALETTE.pathMarker, brightness: 2, style: 'spark', life: [0.14, 0.14], size: [0.75, 0.3], opacity: 1, spawnRadius: 0, outwardSpeed: [0, 0], upwardSpeed: [0, 0], gravity: 0, height: 0.8 },
      { count: 12, colour: PALETTE.pathMarker, brightness: 1.5, style: 'glow', life: [0.18, 0.4], size: [0.08, 0.02], opacity: 1, spawnRadius: 0.08, outwardSpeed: [1.2, 3], upwardSpeed: [0.6, 2.4], gravity: 8, height: 0.8 },
      { count: 9, colour: PALETTE.blood, brightness: 0.8, style: 'smoke', life: [0.3, 0.55], size: [0.05, 0.1], opacity: 0.8, spawnRadius: 0.1, outwardSpeed: [0.6, 1.8], upwardSpeed: [0.4, 1.6], gravity: 7, height: 0.8 },
    ],
  },
  miss: {
    particles: [
      { count: 8, colour: PALETTE.fogDay, brightness: 0.55, style: 'smoke', life: [0.35, 0.7], size: [0.1, 0.34], opacity: 0.32, spawnRadius: 0.2, outwardSpeed: [0.5, 1.1], upwardSpeed: [0.1, 0.5], gravity: 0, height: 0.6 },
    ],
  },
  gunshot: {
    particles: [
      { count: 1, colour: PALETTE.lamplight, brightness: 5, style: 'spark', life: [0.1, 0.1], size: [1.2, 0.5], opacity: 1, spawnRadius: 0, outwardSpeed: [0, 0], upwardSpeed: [0, 0], gravity: 0, height: 0.95 },
      { count: 1, colour: PALETTE.lamplight, brightness: 2.5, style: 'glow', life: [0.16, 0.16], size: [1.5, 2.2], opacity: 0.8, spawnRadius: 0, outwardSpeed: [0, 0], upwardSpeed: [0, 0], gravity: 0, height: 0.95 },
      { count: 9, colour: PALETTE.fogDay, brightness: 0.45, style: 'smoke', life: [0.7, 1.4], size: [0.12, 0.5], opacity: 0.3, spawnRadius: 0.1, outwardSpeed: [0.1, 0.6], upwardSpeed: [0.2, 0.6], gravity: 0, height: 0.95 },
    ],
    flash: { colour: PALETTE.lamplight, intensity: 90, reach: 14, seconds: 0.14 },
  },
  fire: {
    particles: [
      { count: 26, colour: PALETTE.lamplight, brightness: 2.6, style: 'glow', life: [0.35, 0.85], size: [0.34, 0.06], opacity: 0.75, spawnRadius: 0.4, outwardSpeed: [-0.2, 0.5], upwardSpeed: [0.8, 2.2], gravity: -1, height: 0.2 },
      { count: 16, colour: 0xff6a2a, brightness: 2.4, style: 'glow', life: [0.5, 1.1], size: [0.4, 0.1], opacity: 0.6, spawnRadius: 0.45, outwardSpeed: [-0.1, 0.4], upwardSpeed: [0.6, 1.6], gravity: -1, height: 0.15 },
      { count: 10, colour: PALETTE.monsterDark, brightness: 1, style: 'smoke', life: [0.9, 1.7], size: [0.2, 0.65], opacity: 0.35, spawnRadius: 0.3, outwardSpeed: [0, 0.3], upwardSpeed: [0.9, 1.6], gravity: -0.4, height: 0.7 },
    ],
    flash: { colour: 0xff8a3c, intensity: 34, reach: 9, seconds: 0.9 },
  },
  dispel: {
    particles: [
      { count: 26, colour: PALETTE.fogDay, brightness: 0.7, style: 'smoke', life: [0.55, 0.8], size: [0.42, 0.08], opacity: 0.42, spawnRadius: 1.35, outwardSpeed: [-2.1, -1.5], upwardSpeed: [0, 0.35], gravity: 0, height: 0.7 },
      { count: 12, colour: PALETTE.eldritch, brightness: 0.9, style: 'glow', life: [0.5, 0.75], size: [0.2, 0.04], opacity: 0.6, spawnRadius: 1.1, outwardSpeed: [-1.9, -1.4], upwardSpeed: [0, 0.6], gravity: 0, height: 0.7 },
      { count: 18, colour: PALETTE.fogDay, brightness: 0.8, style: 'smoke', life: [0.7, 1.5], size: [0.1, 0.55], opacity: 0.28, spawnRadius: 0.1, outwardSpeed: [0.4, 1.3], upwardSpeed: [0.3, 1.3], gravity: 0, height: 0.7, delay: 0.62 },
    ],
  },
  pickup: {
    particles: [
      { count: 9, colour: PALETTE.selection, brightness: 1.4, style: 'spark', life: [0.45, 0.95], size: [0.2, 0.05], opacity: 0.9, spawnRadius: 0.3, outwardSpeed: [0, 0.25], upwardSpeed: [0.5, 1.2], gravity: 0, height: 0.4 },
      { count: 1, colour: PALETTE.selection, brightness: 1, style: 'glow', life: [0.5, 0.5], size: [0.5, 1], opacity: 0.4, spawnRadius: 0, outwardSpeed: [0, 0], upwardSpeed: [0.4, 0.4], gravity: 0, height: 0.4 },
    ],
  },
  rune: {
    particles: [
      { count: 1, colour: PALETTE.eldritch, brightness: 1.6, style: 'glow', life: [1.1, 1.1], size: [0.5, 2.8], opacity: 0.7, spawnRadius: 0, outwardSpeed: [0, 0], upwardSpeed: [0, 0], gravity: 0, height: 0.8 },
      { count: 24, colour: PALETTE.eldritch, brightness: 1.8, style: 'glow', life: [0.8, 1.6], size: [0.13, 0.03], opacity: 0.9, spawnRadius: 0.5, outwardSpeed: [0.1, 0.5], upwardSpeed: [0.5, 1.7], gravity: -0.3, height: 0.2 },
    ],
    flash: { colour: PALETTE.eldritch, intensity: 26, reach: 9, seconds: 1.1 },
  },
};

interface Particle {
  recipe: ParticleRecipe;
  colour: THREE.Color;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  /** Seconds since birth; negative while waiting for its delay. */
  age: number;
  life: number;
}

interface Flash {
  recipe: FlashRecipe;
  colour: THREE.Color;
  position: THREE.Vector3;
  age: number;
}

const between = ([low, high]: readonly [number, number]): number => low + Math.random() * (high - low);

export class Effects {
  private particles: Particle[] = [];
  private flashes: Flash[] = [];

  constructor(private readonly ground: HeightField) {}

  play(kind: EffectKind, tile: GridPoint): void {
    const base = new THREE.Vector3(tile.x + 0.5, this.ground.surfaceAt(tile.x + 0.5, tile.y + 0.5), tile.y + 0.5);
    const effect = EFFECTS[kind];
    for (const recipe of effect.particles) {
      const colour = new THREE.Color(recipe.colour).multiplyScalar(recipe.brightness);
      for (let i = 0; i < recipe.count; i++) this.particles.push(createParticle(recipe, colour, base));
    }
    if (this.particles.length > MAXIMUM_PARTICLES) this.particles.splice(0, this.particles.length - MAXIMUM_PARTICLES);
    if (effect.flash) {
      this.flashes.push({
        recipe: effect.flash, colour: new THREE.Color(effect.flash.colour), age: 0, position: base.clone().setY(base.y + 1.1),
      });
    }
  }

  update(deltaSeconds: number, sprites: BillboardBatch, lights: LightPool): void {
    for (const particle of this.particles) {
      particle.age += deltaSeconds;
      if (particle.age < 0) continue;
      particle.velocity.y -= particle.recipe.gravity * deltaSeconds;
      particle.position.addScaledVector(particle.velocity, deltaSeconds);
      const progress = Math.min(particle.age / particle.life, 1);
      const [startSize, endSize] = particle.recipe.size;
      const fadeIn = Math.min(1, progress * 8 + 0.3);
      const opacity = particle.recipe.opacity * fadeIn * (1 - progress * progress);
      sprites.add(particle.position, startSize + (endSize - startSize) * progress, particle.colour, opacity, particle.recipe.style);
    }
    this.particles = this.particles.filter((particle) => particle.age < particle.life);

    for (const flash of this.flashes) {
      flash.age += deltaSeconds;
      const strength = Math.max(0, 1 - flash.age / flash.recipe.seconds);
      lights.request(flash.position, flash.colour, flash.recipe.intensity * strength * strength, flash.recipe.reach);
    }
    this.flashes = this.flashes.filter((flash) => flash.age < flash.recipe.seconds);
  }
}

function createParticle(recipe: ParticleRecipe, colour: THREE.Color, base: THREE.Vector3): Particle {
  const angle = Math.random() * Math.PI * 2;
  const speed = between(recipe.outwardSpeed);
  return {
    recipe, colour,
    position: new THREE.Vector3(
      base.x + Math.cos(angle) * recipe.spawnRadius,
      base.y + recipe.height + (Math.random() - 0.5) * recipe.spawnRadius,
      base.z + Math.sin(angle) * recipe.spawnRadius,
    ),
    velocity: new THREE.Vector3(Math.cos(angle) * speed, between(recipe.upwardSpeed), Math.sin(angle) * speed),
    age: -(recipe.delay ?? 0),
    life: between(recipe.life),
  };
}
