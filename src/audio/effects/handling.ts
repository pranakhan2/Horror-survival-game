/** Hands on things: pockets, latches, keys, paper, tools. Close, dry and small. */
import type { Patch } from '../patch';
import { randomBetween } from '../random';
import { creak, noiseBurst, strike, thump, type Overtone } from './instruments';
import { defineSound } from './soundDefinition';

/** A little piece of metal: the ratios of a small stiff bar, which ring without a clear note. */
const SMALL_METAL: readonly Overtone[] = [
  { ratio: 1, level: 0.5, decaySeconds: 0.12 },
  { ratio: 2.76, level: 0.3, decaySeconds: 0.08 },
  { ratio: 5.4, level: 0.15, decaySeconds: 0.05 },
];

const METAL_ON_WOOD: readonly Overtone[] = [
  { ratio: 1, level: 0.6, decaySeconds: 0.07 },
  { ratio: 2.4, level: 0.3, decaySeconds: 0.05 },
  { ratio: 4.1, level: 0.15, decaySeconds: 0.03 },
];

function rustle(patch: Patch, startTime: number, level: number): void {
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: randomBetween(900, 1300), toHertz: 600,
    attackSeconds: 0.05, decaySeconds: 0.16, level,
  });
}

function clink(patch: Patch, startTime: number, frequencyHertz: number, level: number): void {
  strike(patch, { startTime, frequencyHertz, partials: SMALL_METAL, level });
}

/** Something slipped into a coat pocket, touching something already there. */
function itemAcquired(patch: Patch, startTime: number): void {
  rustle(patch, startTime, 0.8);
  clink(patch, startTime + 0.11, randomBetween(1700, 2300), 0.25);
}

/** A latch lifts and a dry lid is raised. */
function containerOpened(patch: Patch, startTime: number): void {
  clink(patch, startTime, 900, 0.5);
  thump(patch, { startTime: startTime + 0.02, fromHertz: 190, toHertz: 120, decaySeconds: 0.08, level: 0.5 });
  creak(patch, { startTime: startTime + 0.14, durationSeconds: 0.65, fromHertz: 34, toHertz: 88, resonanceHertz: 540, level: 1.6 });
}

/** The key finds its way in, turns, and a heavy bolt slides back. */
function doorUnlocked(patch: Patch, startTime: number): void {
  for (const delay of [0, 0.07, 0.12]) clink(patch, startTime + delay, randomBetween(2100, 2900), 0.3);
  noiseBurst(patch, {
    startTime: startTime + 0.4, colour: 'white', filter: 'bandpass', fromHertz: 1100, toHertz: 1700, quality: 3,
    attackSeconds: 0.09, decaySeconds: 0.05, level: 0.5,
  });
  clink(patch, startTime + 0.53, 620, 0.8);
  thump(patch, { startTime: startTime + 0.53, fromHertz: 170, toHertz: 80, decaySeconds: 0.18, level: 1 });
}

/** A folded sheet opened, and smoothed flat. */
function noteRead(patch: Patch, startTime: number): void {
  const crackles = 7;
  for (let index = 0; index < crackles; index++) {
    noiseBurst(patch, {
      startTime: startTime + index * 0.045 + randomBetween(0, 0.03), colour: 'white', filter: 'highpass',
      fromHertz: randomBetween(2200, 3800), toHertz: 2000, attackSeconds: 0.004, decaySeconds: randomBetween(0.02, 0.06),
      level: randomBetween(0.2, 0.55),
    });
  }
  noiseBurst(patch, {
    startTime: startTime + 0.38, colour: 'white', filter: 'bandpass', fromHertz: 2600, toHertz: 3800,
    attackSeconds: 0.14, decaySeconds: 0.14, level: 0.3,
  });
}

/** Work with the hands: cloth, two taps, and a thing set down finished. */
function itemCrafted(patch: Patch, startTime: number): void {
  rustle(patch, startTime, 0.6);
  for (const delay of [0.24, 0.42]) {
    strike(patch, { startTime: startTime + delay, frequencyHertz: randomBetween(480, 560), partials: METAL_ON_WOOD, level: 0.7 });
  }
  thump(patch, { startTime: startTime + 0.68, fromHertz: 150, toHertz: 95, decaySeconds: 0.12, level: 0.8 });
}

/** A lid, a wrapper, a swallow: deliberately vague, since it serves for everything from tea to bandages. */
function itemUsed(patch: Patch, startTime: number): void {
  clink(patch, startTime, 1300, 0.2);
  rustle(patch, startTime + 0.05, 0.7);
  rustle(patch, startTime + 0.26, 0.5);
}

/** Five unhurried hammer blows, the last one a little surer. */
function structureBuilt(patch: Patch, startTime: number): void {
  let blowTime = startTime;
  for (const force of [0.6, 0.7, 0.65, 0.75, 1]) {
    strike(patch, { startTime: blowTime, frequencyHertz: randomBetween(390, 430), partials: METAL_ON_WOOD, level: force });
    clink(patch, blowTime, 2400, force * 0.3);
    thump(patch, { startTime: blowTime, fromHertz: 210, toHertz: 110, decaySeconds: 0.1, level: force });
    blowTime += randomBetween(0.3, 0.38);
  }
}

export const HANDLING_SOUNDS = {
  itemAcquired: defineSound(itemAcquired, { level: 0.3, shortestGapSeconds: 0.09 }),
  containerOpened: defineSound(containerOpened, { level: 0.35 }),
  doorUnlocked: defineSound(doorUnlocked, { level: 0.35, reverb: 0.2 }),
  noteRead: defineSound(noteRead, { level: 0.25, reverb: 0.05 }),
  itemCrafted: defineSound(itemCrafted, { level: 0.35 }),
  itemUsed: defineSound(itemUsed, { level: 0.3 }),
  structureBuilt: defineSound(structureBuilt, { level: 0.4, reverb: 0.35 }),
} as const;
