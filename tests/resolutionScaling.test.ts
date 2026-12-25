/** Checks that automatic resolution finds a scale the device can keep up with, and then leaves it alone. */
import { describe, expect, it } from 'vitest';
import type { ScalingState } from '../src/render/view/resolutionScaling';
import { RENDER_SCALE_STEPS, recordFrame, renderScaleOf, startScaling } from '../src/render/view/resolutionScaling';

/** How long a frame takes on some device when drawn at a given scale, in milliseconds. */
type Device = (scale: number, frameIndex: number) => number;

interface Run { state: ScalingState; changes: { at: number; scale: number }[] }

function play(device: Device, seconds: number, from: ScalingState = startScaling()): Run {
  let state = from;
  const changes: Run['changes'] = [];
  for (let clock = 0, index = 0; clock < seconds * 1000; index++) {
    const before = renderScaleOf(state);
    const frame = device(before, index);
    state = recordFrame(state, frame);
    clock += frame;
    if (renderScaleOf(state) !== before) changes.push({ at: clock, scale: renderScaleOf(state) });
  }
  return { state, changes };
}

/** A device whose frames cost a fixed part plus a part that grows with the pixels, shown on a screen refreshing 60 times a second. */
const fillBound = (fixed: number, pixels: number): Device => (scale) => Math.max(1000 / 60, fixed + pixels * scale * scale);

describe('automatic resolution', () => {
  it('stays sharp on a device that keeps up', () => {
    expect(play(fillBound(4, 9), 300).changes).toEqual([]);
  });

  it('brings a 24-frame tablet above 30 frames, and close to 60', () => {
    const device = fillBound(4, 38);
    const { state } = play(device, 60);
    expect(renderScaleOf(state)).toBe(0.7);
    expect(device(0.7, 0)).toBeLessThan(1000 / 30);
  });

  it('goes to the coarsest step only when 30 frames cannot be had otherwise', () => {
    expect(renderScaleOf(play(fillBound(6, 110), 60).state)).toBe(0.5);
    expect(renderScaleOf(play(fillBound(6, 45), 60).state)).toBe(0.7);
  });

  it('waits for loading to finish before judging', () => {
    const { changes } = play((_, index) => (index < 30 ? 120 : 1000 / 60), 60);
    expect(changes).toEqual([]);
  });

  it('ignores hitches and the time spent in a hidden tab', () => {
    const { changes } = play((_, index) => (index % 200 === 0 ? 30_000 : index % 40 === 0 ? 180 : 1000 / 60), 600);
    expect(changes).toEqual([]);
  });

  it('never changes more than once every two seconds', () => {
    const { changes } = play((scale, index) => 8 + 60 * scale * scale + (index % 7) * 3, 120);
    expect(changes.length).toBeGreaterThan(0);
    for (let i = 1; i < changes.length; i++) expect(changes[i]!.at - changes[i - 1]!.at).toBeGreaterThanOrEqual(2000);
  });

  it('does not swing to and fro when the next step up is just too slow', () => {
    for (let pixels = 8; pixels <= 140; pixels += 2) {
      const { changes } = play(fillBound(5, pixels), 1800);
      // Down to its level, then a handful of tries at a sharper picture, further and further apart.
      expect(changes.length, `pixel cost ${pixels}`).toBeLessThan(26);
      const late = changes.filter((change) => change.at > 900_000);
      expect(late.length, `pixel cost ${pixels}, second quarter of an hour`).toBeLessThanOrEqual(4);
    }
  });

  it('sharpens again once the heavy scene is behind it, but only after a calm stretch', () => {
    const heavy = play(fillBound(5, 60), 60);
    expect(renderScaleOf(heavy.state)).toBeLessThan(1);
    const light = play(fillBound(4, 9), 240, heavy.state);
    expect(renderScaleOf(light.state)).toBe(1);
    expect(light.changes[0]!.at).toBeGreaterThan(6000);
  });

  it('gives sharpness back when it was not the pixels that were slow', () => {
    const { state, changes } = play(() => 1000 / 30, 300); // a tablet saving its battery
    expect(renderScaleOf(state)).toBe(1);
    expect(changes.length).toBeLessThan(5);
    expect(renderScaleOf(play(() => 70, 300).state)).toBe(1);
  });

  it('offers only the listed steps, from sharp to coarse', () => {
    expect(RENDER_SCALE_STEPS[0]).toBe(1);
    expect([...RENDER_SCALE_STEPS].sort((a, b) => b - a)).toEqual(RENDER_SCALE_STEPS);
  });
});
