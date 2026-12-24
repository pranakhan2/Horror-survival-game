/** Violence, kept short: air, impact, and the terrible loudness of a gun in a quiet place. */
import { connectInSeries, type Patch } from '../patch';
import { randomBetween } from '../random';
import { bow, creak, noiseBurst, noiseSwell, strike, sustainedTone, thump } from './instruments';
import { defineSound, PRIORITY } from './soundDefinition';

/** Something heavy passing through empty air. */
function whoosh(patch: Patch, startTime: number): void {
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 420, toHertz: randomBetween(1300, 1700), quality: 1.6,
    riseSeconds: 0.13, fallSeconds: 0.12, level: 1.6,
  });
}

/** A blow landing on something clothed and solid. */
function hit(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 170, toHertz: 65, decaySeconds: 0.16, level: 1 });
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'lowpass', fromHertz: 1500, toHertz: 300, attackSeconds: 0.003, decaySeconds: 0.09, level: 0.8,
  });
}

/** A blow that breaks something: deeper, longer, with a wet crack inside it. */
function heavyHit(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 150, toHertz: 42, decaySeconds: 0.42, level: 1.3 });
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'bandpass', fromHertz: 1900, toHertz: 700, quality: 1.5,
    attackSeconds: 0.002, decaySeconds: 0.07, level: 1,
  });
  noiseBurst(patch, {
    startTime: startTime + 0.05, colour: 'brown', filter: 'lowpass', fromHertz: 900, toHertz: 160,
    attackSeconds: 0.02, decaySeconds: 0.35, level: 1,
  });
}

/** Harm done to the mind rather than the body: two close glassy tones and an indrawn hiss. */
function mindAttack(patch: Patch, startTime: number): void {
  for (const frequencyHertz of [587, 622]) {
    sustainedTone(patch, {
      startTime, type: 'sine', frequencyHertz, endFrequencyHertz: frequencyHertz * 0.88,
      riseSeconds: 0.35, holdSeconds: 0.05, fallSeconds: 1.1, level: 0.4,
    });
  }
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 900, toHertz: 2600, quality: 5,
    riseSeconds: 0.45, fallSeconds: 0.08, level: 1.2,
  });
}

/** A gun: a crack like a plank snapping by your ear, then the whole island answering. */
function gunshot(patch: Patch, startTime: number): void {
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'lowpass', fromHertz: 11000, toHertz: 900, attackSeconds: 0.001, decaySeconds: 0.13, level: 2.2,
  });
  thump(patch, { startTime, fromHertz: 230, toHertz: 45, decaySeconds: 0.3, level: 2, attackSeconds: 0.001 });
  noiseBurst(patch, {
    startTime: startTime + 0.03, colour: 'brown', filter: 'lowpass', fromHertz: 1600, toHertz: 140,
    attackSeconds: 0.03, decaySeconds: 2.2, level: 0.9,
  });
  // The report comes back off the water.
  noiseBurst(patch, {
    startTime: startTime + 0.42, colour: 'pink', filter: 'lowpass', fromHertz: 900, toHertz: 200,
    attackSeconds: 0.05, decaySeconds: 1.3, level: 0.3,
  });
}

/** A flare pistol: a hollow pop, then burning magnesium hissing away into the fog. */
function flareShot(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 320, toHertz: 90, decaySeconds: 0.18, level: 1.6, attackSeconds: 0.001 });
  noiseBurst(patch, {
    startTime, colour: 'white', filter: 'lowpass', fromHertz: 6000, toHertz: 800, attackSeconds: 0.001, decaySeconds: 0.12, level: 1.6,
  });
  noiseSwell(patch, {
    startTime: startTime + 0.08, colour: 'white', filter: 'bandpass', fromHertz: 5200, toHertz: 1500, quality: 1.2,
    riseSeconds: 0.08, holdSeconds: 0.5, fallSeconds: 1.6, level: 0.35,
  });
}

/** Glass breaks, and a sheet of fire takes the air. */
function fireBurst(patch: Patch, startTime: number): void {
  for (let shard = 0; shard < 5; shard++) {
    strike(patch, {
      startTime: startTime + randomBetween(0, 0.09), frequencyHertz: randomBetween(2400, 5200), level: 0.35,
      partials: [{ ratio: 1, level: 0.6, decaySeconds: 0.12 }, { ratio: 1.53, level: 0.4, decaySeconds: 0.08 }],
    });
  }
  noiseSwell(patch, {
    startTime: startTime + 0.08, colour: 'brown', filter: 'lowpass', fromHertz: 300, toHertz: 900,
    riseSeconds: 0.16, holdSeconds: 0.25, fallSeconds: 1.3, level: 2,
  });
}

/** Something out there has turned its head: one cold bowed note, slightly out of true with itself. */
function monsterNoticed(patch: Patch, startTime: number): void {
  // E flat: a semitone above the music's root, and so always the wrong note.
  const frequencyHertz = 311;
  for (const ratio of [1, 1.06]) {
    bow(patch, {
      startTime, frequencyHertz: frequencyHertz * ratio, endFrequencyHertz: frequencyHertz * ratio * 1.03,
      riseSeconds: 0.09, holdSeconds: 0.25, fallSeconds: 1.1, level: 1,
    });
  }
}

/** No more pretending it has not seen you: a low blow and a clashing stack of bowed metal. */
function combatStarted(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 105, toHertz: 36, decaySeconds: 1.3, level: 1.4 });
  for (const frequencyHertz of [98, 138.6, 147, 208]) {
    bow(patch, { startTime, frequencyHertz, riseSeconds: 0.07, holdSeconds: 0.5, fallSeconds: 2.1, level: 0.75 });
  }
}

/** A long, slow draw of the bow somewhere behind the fight. */
function bowedMetalSwell(patch: Patch, startTime: number): void {
  const frequencyHertz = randomBetween(110, 210);
  for (const ratio of [1, 1.414]) {
    bow(patch, {
      startTime, frequencyHertz: frequencyHertz * ratio, endFrequencyHertz: frequencyHertz * ratio * randomBetween(0.94, 1.05),
      riseSeconds: 1.8, holdSeconds: 0.4, fallSeconds: 2, level: 0.8,
    });
  }
}

/** It is over, and you are still here: a breath held too long, let go. */
function breathOfRelief(patch: Patch, startTime: number): void {
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 1300, toHertz: 1700, riseSeconds: 0.45, fallSeconds: 0.15, level: 0.5,
  });
  noiseSwell(patch, {
    startTime: startTime + 0.75, colour: 'pink', filter: 'bandpass', fromHertz: 1100, toHertz: 420,
    riseSeconds: 0.2, holdSeconds: 0.15, fallSeconds: 1.5, level: 1,
  });
}

/** Got away: three short breaths, none of them deep enough. */
function raggedBreaths(patch: Patch, startTime: number): void {
  for (const [delay, level] of [[0, 1], [0.55, 0.85], [1.15, 0.65]] as const) {
    noiseSwell(patch, {
      startTime: startTime + delay, colour: 'pink', filter: 'bandpass', fromHertz: 1500, toHertz: 800,
      riseSeconds: 0.12, fallSeconds: 0.3, level,
    });
  }
}

/** The floor of the world going: a tone sinking until there is nothing left to hear. */
function fallIntoVoid(patch: Patch, startTime: number): void {
  sustainedTone(patch, {
    startTime, type: 'triangle', frequencyHertz: 120, endFrequencyHertz: 28, riseSeconds: 0.3, holdSeconds: 0.6, fallSeconds: 3, level: 1.2,
  });
}

/** A body with too much water in it gives way, and lets out a long falling moan. */
function monsterKilled(patch: Patch, startTime: number): void {
  noiseBurst(patch, {
    startTime, colour: 'brown', filter: 'lowpass', fromHertz: 1100, toHertz: 180, attackSeconds: 0.03, decaySeconds: 0.55, level: 1.2,
  });
  for (const delay of [0.12, 0.23, 0.31]) {
    noiseBurst(patch, {
      startTime: startTime + delay, colour: 'pink', filter: 'bandpass', fromHertz: randomBetween(300, 500),
      toHertz: randomBetween(700, 1100), quality: 6, attackSeconds: 0.04, decaySeconds: 0.07, level: 1,
    });
  }
  const moanStart = startTime + 0.2;
  const moanEnd = moanStart + 2.2;
  const throat = patch.filter('bandpass', 520, 3);
  throat.frequency.setValueAtTime(640, moanStart);
  throat.frequency.exponentialRampToValueAtTime(260, moanEnd);
  const amplitude = patch.gain(0);
  amplitude.gain.setValueAtTime(0, moanStart);
  amplitude.gain.linearRampToValueAtTime(1.1, moanStart + 0.35);
  amplitude.gain.linearRampToValueAtTime(0, moanEnd);
  for (const pitchHertz of [148, 153]) {
    const cord = patch.oscillator('sawtooth', pitchHertz, moanStart, moanEnd);
    cord.frequency.setValueAtTime(pitchHertz, moanStart);
    cord.frequency.exponentialRampToValueAtTime(pitchHertz * 0.45, moanEnd);
    cord.connect(throat);
  }
  connectInSeries(throat, amplitude, patch.output);
}

/** It was never there: the sound of it is sucked backwards out of the room and shut off. */
function hallucinationDispelled(patch: Patch, startTime: number): void {
  noiseSwell(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 260, toHertz: 3200, quality: 2.2,
    riseSeconds: 1.05, fallSeconds: 0.03, level: 1.5,
  });
  sustainedTone(patch, {
    startTime, type: 'sine', frequencyHertz: 180, endFrequencyHertz: 720, riseSeconds: 1.05, holdSeconds: 0, fallSeconds: 0.03, level: 0.35,
  });
}

/** Timber giving way under a blow from outside. */
function structureDamaged(patch: Patch, startTime: number): void {
  hit(patch, startTime);
  creak(patch, { startTime: startTime + 0.06, durationSeconds: 0.35, fromHertz: 120, toHertz: 45, resonanceHertz: 700, level: 1.5 });
}

/** A shoulder, or something used as one, against a barred door. You are on the other side of it. */
function barricadeBattered(patch: Patch, startTime: number): void {
  thump(patch, { startTime, fromHertz: 140, toHertz: 48, decaySeconds: 0.5, level: 1.4 });
  noiseBurst(patch, {
    startTime, colour: 'pink', filter: 'bandpass', fromHertz: 620, toHertz: 240, quality: 1.5, attackSeconds: 0.003, decaySeconds: 0.2, level: 1.2,
  });
  creak(patch, { startTime: startTime + 0.09, durationSeconds: 0.6, fromHertz: 70, toHertz: 32, resonanceHertz: 480, level: 1.4 });
}

/** The boards go: a crack, a long splintering, and pieces coming down on the floor. */
function barricadeBroken(patch: Patch, startTime: number): void {
  barricadeBattered(patch, startTime);
  for (let piece = 0; piece < 6; piece++) {
    const landsAt = startTime + 0.05 + piece * randomBetween(0.07, 0.16);
    noiseBurst(patch, {
      startTime: landsAt, colour: 'white', filter: 'bandpass', fromHertz: randomBetween(1100, 2600), toHertz: 700, quality: 2.5, attackSeconds: 0.002, decaySeconds: 0.09, level: 0.9,
    });
    thump(patch, { startTime: landsAt + 0.12, fromHertz: randomBetween(160, 260), toHertz: 90, decaySeconds: 0.1, level: 0.5 });
  }
}

const UNDER_A_BLOW = { level: 0.6, seconds: 0.25 };
const UNDER_A_STINGER = { level: 0.3, seconds: 0.9 };

export const COMBAT_SOUNDS = {
  whoosh: defineSound(whoosh, { level: 0.75 }),
  hit: defineSound(hit, { level: 0.75, reverb: 0.15 }),
  heavyHit: defineSound(heavyHit, { level: 0.75, reverb: 0.25, priority: PRIORITY.important, duckMusic: UNDER_A_BLOW }),
  mindAttack: defineSound(mindAttack, { level: 0.2, reverb: 0.6 }),
  gunshot: defineSound(gunshot, { level: 2, reverb: 0.55, priority: PRIORITY.important, duckMusic: { level: 0.12, seconds: 0.6 } }),
  flareShot: defineSound(flareShot, { level: 1, reverb: 0.5, priority: PRIORITY.important, duckMusic: { level: 0.3, seconds: 0.4 } }),
  fireBurst: defineSound(fireBurst, { level: 0.5, reverb: 0.3, priority: PRIORITY.important, duckMusic: { level: 0.4, seconds: 0.4 } }),
  structureDamaged: defineSound(structureDamaged, { level: 0.4, reverb: 0.4 }),
  barricadeBattered: defineSound(barricadeBattered, { level: 0.6, reverb: 0.3, priority: PRIORITY.important, duckMusic: UNDER_A_BLOW }),
  barricadeBroken: defineSound(barricadeBroken, { level: 0.65, reverb: 0.35, priority: PRIORITY.important, duckMusic: UNDER_A_STINGER }),
  monsterNoticed: defineSound(monsterNoticed, { level: 0.5, reverb: 0.6, priority: PRIORITY.important, shortestGapSeconds: 4, duckMusic: UNDER_A_STINGER, tuneToRootMidi: 62 }),
  combatStarted: defineSound(combatStarted, { level: 0.6, reverb: 0.5, priority: PRIORITY.important, shortestGapSeconds: 2, duckMusic: UNDER_A_STINGER, tuneToRootMidi: 43 }),
  bowedMetalSwell: defineSound(bowedMetalSwell, { level: 0.16, reverb: 0.7, bus: 'ambience' }),
  breathOfRelief: defineSound(breathOfRelief, { level: 0.5, reverb: 0.1, priority: PRIORITY.important }),
  raggedBreaths: defineSound(raggedBreaths, { level: 0.6, reverb: 0.05, priority: PRIORITY.important }),
  fallIntoVoid: defineSound(fallIntoVoid, { level: 0.38, reverb: 0.2, priority: PRIORITY.essential }),
  monsterKilled: defineSound(monsterKilled, { level: 0.5, reverb: 0.4, priority: PRIORITY.important, shortestGapSeconds: 0.3 }),
  hallucinationDispelled: defineSound(hallucinationDispelled, { level: 0.45, reverb: 0.3, priority: PRIORITY.important }),
} as const;
