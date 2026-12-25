/** Where omens are heard from, and how the unreal ones differ. */
import { describe, expect, it } from 'vitest';
import { createOmenVoice } from '../src/audio/omenSounds';
import type { PlayOptions } from '../src/audio/voices';
import type { Omen } from '../src/sim/events';

function heard(omen: Omen): { played: { name: string; options: PlayOptions }[]; breathsHeld: number } {
  const played: { name: string; options: PlayOptions }[] = [];
  let breathsHeld = 0;
  const perform = createOmenVoice(
    { play: (name, options = {}) => void played.push({ name, options }), holdBreath: () => { breathsHeld++; } },
    ({ x, y }) => ({ pan: x / 20, distanceTiles: Math.hypot(x, y) }),
  );
  perform(omen);
  return { played, breathsHeld };
}

const FIGURE: Omen = { kind: 'figure_in_fog', tile: { x: 10, y: 0 }, towards: null, intensity: 'faint' };

describe('the sound of an omen', () => {
  it('comes from its place, and is weaker for being far off', () => {
    const { played: [figure], breathsHeld } = heard(FIGURE);
    expect(figure!.options.pan).toBeCloseTo(0.5);
    expect(figure!.options.loudness).toBeLessThan(1);
    expect(figure!.options.isInTheMind).toBeUndefined();
    expect(breathsHeld).toBe(0);
  });

  it('is the same sound when unreal, but close, dry and all but without direction', () => {
    const { played: [real] } = heard(FIGURE);
    const { played: [unreal] } = heard({ ...FIGURE, unreal: true });
    expect(unreal!.name).toBe(real!.name);
    expect(unreal!.options).toMatchObject({ loudness: 1, isInTheMind: true });
    expect(unreal!.options.pan).toBeLessThan(0.2);
  });

  it('is a stab and a held breath as well when sharp', () => {
    const { played, breathsHeld } = heard({ kind: 'crossing', tile: { x: -8, y: 2 }, towards: { x: 8, y: 2 }, intensity: 'sharp' });
    expect(played.map(({ name }) => name)).toEqual([expect.stringMatching(/^stinger/), 'scurry', 'scurry']);
    expect(Math.sign(played[1]!.options.pan!)).toBe(-Math.sign(played[2]!.options.pan!));
    expect(breathsHeld).toBe(1);
  });
});
