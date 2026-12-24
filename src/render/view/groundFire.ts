/**
 * Ground that stays on fire: a small cluster of licking flames, drifting embers and
 * smoke on each burning tile. Everything is a function of time and tile, drawn
 * through the shared sprite batch, so any number of fires costs no extra draw calls.
 */
import * as THREE from 'three';
import type { GridPoint } from '../../core/grid';
import { PALETTE } from '../palette';
import type { BillboardBatch } from './billboards';
import type { HeightField } from './heightField';
import { flameFlicker } from './lampGlow';
import type { LightPool } from './lampGlow';
import { latticeHash, smoothstep } from './maths';

const FLAMES_PER_TILE = 14;
const EMBERS_PER_TILE = 3;
const SMOKE_PER_TILE = 2;
/** Seconds for a fire to catch, or to die down once its tile is left out. */
const CATCH_SECONDS = 0.5;
/** Fires further than this from the view's centre are not drawn, in tiles. */
const REACH = 30;
const LIGHT_INTENSITY = 11;
const LIGHT_REACH = 6.5;

interface Fire {
  tile: GridPoint;
  base: THREE.Vector3;
  isBurning: boolean;
  /** 0 = out, 1 = burning fully. */
  strength: number;
}

export class GroundFire {
  private readonly fires = new Map<string, Fire>();
  private readonly core = new THREE.Color(PALETTE.lamplight).multiplyScalar(2.4);
  private readonly tongue = new THREE.Color(0xff6a2a).multiplyScalar(2.2);
  private readonly smoke = new THREE.Color(PALETTE.monsterDark);
  private readonly light = new THREE.Color(0xff8a3c);

  constructor(private readonly ground: HeightField) {}

  /** Sets which tiles are alight; fires on any other tile die down. */
  setTiles(tiles: readonly GridPoint[]): void {
    for (const fire of this.fires.values()) fire.isBurning = false;
    for (const tile of tiles) {
      const key = `${tile.x},${tile.y}`;
      const existing = this.fires.get(key);
      if (existing) {
        existing.isBurning = true;
        continue;
      }
      const base = new THREE.Vector3(tile.x + 0.5, this.ground.surfaceAt(tile.x + 0.5, tile.y + 0.5), tile.y + 0.5);
      this.fires.set(key, { tile: { ...tile }, base, isBurning: true, strength: 0 });
    }
  }

  update(time: number, deltaSeconds: number, focus: THREE.Vector3, sprites: BillboardBatch, lights: LightPool): void {
    for (const [key, fire] of this.fires) {
      const step = deltaSeconds / CATCH_SECONDS;
      fire.strength = fire.isBurning ? Math.min(1, fire.strength + step) : fire.strength - step;
      if (fire.strength <= 0) {
        this.fires.delete(key);
        continue;
      }
      const distance = Math.hypot(fire.base.x - focus.x, fire.base.z - focus.z);
      if (distance > REACH) continue;
      this.addSprites(fire, time, sprites);
      const flicker = flameFlicker(time * 1.6, fire.tile.x * 1.3 + fire.tile.y * 2.1);
      lights.request(fire.base.clone().setY(fire.base.y + 0.9), this.light, LIGHT_INTENSITY * fire.strength * flicker, LIGHT_REACH, distance);
    }
  }

  private addSprites({ tile, base, strength }: Fire, time: number, sprites: BillboardBatch): void {
    const place = new THREE.Vector3();
    const chance = (index: number, salt: number): number => latticeHash(tile.x * 64 + index, tile.y, salt);
    /** Loops 0..1 as one sprite rises, dies and starts again. */
    const cycle = (index: number, seconds: number): number => (time / seconds + chance(index, 1)) % 1;
    const spotFor = (index: number, spread: number): THREE.Vector3 =>
      place.set(base.x + (chance(index, 2) - 0.5) * spread, base.y, base.z + (chance(index, 3) - 0.5) * spread);

    for (let i = 0; i < FLAMES_PER_TILE; i++) {
      const life = cycle(i, 0.55 + 0.4 * chance(i, 4));
      const spot = spotFor(i, 0.78);
      spot.x += Math.sin(time * 5 + i * 2) * 0.04 * life;
      spot.y += 0.08 + life * (0.6 + 0.5 * chance(i, 5));
      const size = 0.44 * (1 - life * 0.75) * strength;
      const opacity = 0.95 * smoothstep(0, 0.12, life) * (1 - life * life) * strength;
      sprites.add(spot, size, i % 3 === 0 ? this.core : this.tongue, opacity, 'glow');
    }
    for (let i = 0; i < EMBERS_PER_TILE; i++) {
      const life = cycle(i + 20, 1.4);
      const spot = spotFor(i + 20, 0.6);
      spot.x += Math.sin(time * 2 + i * 3) * 0.15 * life;
      spot.y += 0.2 + life * 1.5;
      sprites.add(spot, 0.05, this.core, (1 - life) * strength, 'glow');
    }
    for (let i = 0; i < SMOKE_PER_TILE; i++) {
      const life = cycle(i + 40, 2.2);
      const spot = spotFor(i + 40, 0.4);
      spot.x += life * 0.35;
      spot.y += 0.6 + life * 1.6;
      sprites.add(spot, 0.2 + life * 0.45, this.smoke, 0.26 * smoothstep(0, 0.2, life) * (1 - life) * strength, 'smoke');
    }
    sprites.add(place.set(base.x, base.y + 0.3, base.z), 1.1, this.light, 0.3 * strength, 'glow');
  }
}
