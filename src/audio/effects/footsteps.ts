/** One footfall on each kind of ground. Always quiet: the player should half forget them. */
import type { Patch } from '../patch';
import { randomBetween } from '../random';
import { creak, noiseBurst, thump } from './instruments';
import { defineSound, PRIORITY, type SoundDefinition } from './soundDefinition';

function footstep(perform: SoundDefinition['perform'], level: number): SoundDefinition {
  return defineSound(perform, { level, reverb: 0.04, priority: PRIORITY.incidental, shortestGapSeconds: 0.12 });
}

/** The heel: a soft weight under every step. */
function heel(patch: Patch, startTime: number, pitchHertz: number, level: number): void {
  const pitch = pitchHertz * randomBetween(0.9, 1.1);
  thump(patch, { startTime, fromHertz: pitch, toHertz: pitch * 0.6, decaySeconds: 0.09, level });
}

/** Wet grass brushing a boot. */
function grass(patch: Patch, startTime: number): void {
  heel(patch, startTime, 85, 0.35);
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: randomBetween(1700, 2300), toHertz: 1100,
    attackSeconds: 0.03, decaySeconds: 0.17, level: 0.8,
  });
}

/** Packed dirt and grit: heel, then a scatter of gravel. */
function road(patch: Patch, startTime: number): void {
  heel(patch, startTime, 110, 0.6);
  for (const delay of [0, randomBetween(0.03, 0.06)]) {
    noiseBurst(patch, {
      startTime: startTime + delay, colour: 'white', filter: 'bandpass', fromHertz: randomBetween(2200, 3000), toHertz: 1600,
      quality: 1.4, attackSeconds: 0.004, decaySeconds: 0.07, level: 0.5,
    });
  }
}

/** Leaf litter and the occasional twig. */
function wood(patch: Patch, startTime: number): void {
  heel(patch, startTime, 90, 0.4);
  for (let leaf = 0; leaf < 3; leaf++) {
    noiseBurst(patch, {
      startTime: startTime + randomBetween(0, 0.1), colour: 'white', filter: 'bandpass',
      fromHertz: randomBetween(2500, 4200), toHertz: 2000, quality: 2, attackSeconds: 0.003, decaySeconds: 0.05, level: 0.6,
    });
  }
}

/** Sand giving way: no heel to speak of, only a long hush. */
function sand(patch: Patch, startTime: number): void {
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 900, toHertz: 600, attackSeconds: 0.04, decaySeconds: 0.22, level: 1,
  });
}

/** The marsh takes the boot, and gives it back reluctantly. */
function marsh(patch: Patch, startTime: number): void {
  noiseBurst(patch, {
    startTime, colour: 'brown', filter: 'lowpass', fromHertz: 700, toHertz: 220, attackSeconds: 0.02, decaySeconds: 0.16, level: 1,
  });
  noiseBurst(patch, {
    startTime: startTime + 0.15, colour: 'pink', filter: 'bandpass', fromHertz: 350, toHertz: randomBetween(900, 1300),
    quality: 5, attackSeconds: 0.07, decaySeconds: 0.06, level: 0.9,
  });
}

/** Bare stone: a dry, hard click. */
function stone(patch: Patch, startTime: number): void {
  heel(patch, startTime, 150, 0.6);
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'bandpass', fromHertz: randomBetween(1800, 2400), toHertz: 1400,
    quality: 3, attackSeconds: 0.002, decaySeconds: 0.045, level: 0.9,
  });
}

/** Old floorboards over a hollow space; now and then one complains. */
function floor(patch: Patch, startTime: number): void {
  heel(patch, startTime, 125, 1);
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 420, toHertz: 260, quality: 3,
    attackSeconds: 0.003, decaySeconds: 0.08, level: 0.7,
  });
  const boardComplains = Math.random() < 0.12;
  if (!boardComplains) return;
  creak(patch, {
    startTime: startTime + 0.05, durationSeconds: 0.3, fromHertz: 45, toHertz: 80, resonanceHertz: 620, level: 0.5,
  });
}

export const FOOTSTEP_SOUNDS = {
  footstepGrass: footstep(grass, 0.16),
  footstepRoad: footstep(road, 0.14),
  footstepWood: footstep(wood, 0.16),
  footstepSand: footstep(sand, 0.16),
  footstepMarsh: footstep(marsh, 0.2),
  footstepStone: footstep(stone, 0.14),
  footstepFloor: footstep(floor, 0.16),
} as const;
