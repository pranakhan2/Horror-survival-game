/**
 * A Colour (`whisperer`): not a creature but a hue, from outside any spectrum,
 * standing in the fog as a slow column of light. What it has touched drifts round
 * its foot as brittle grey ash. It has no eyes, and yet.
 */
import { Rng } from '../../../core/rng';
import type { AnimationName } from '../../api';
import { PALETTE } from '../../palette';
import { shadeColour, type Sculptor, type Vec3 } from '../geometry';
import { driftOutsideHues } from '../materials';
import { BODY_JOINT, easeBetween, pulse, RigTemplate, wander, type Rig } from '../rig';

/** The column is a stack of slices, so it can bend and shiver along its height. */
const SLICES = 7;
const SLICE_HEIGHT = 0.27;
const SHARDS = 9;
const ASH_MOTES = 16;
/** White carries the material's drifting hue at full strength; greys mute it. */
const FULL_LIGHT = 0xffffff;

export function sculptColour(): RigTemplate {
  const rig = new RigTemplate(new Rng(1882)); // the year the meteorite fell on Nahum Gardner's farm
  rig.joint('column', BODY_JOINT, [0, 0.16, 0]);
  let parent = 'column';
  for (let slice = 0; slice < SLICES; slice++) {
    const name = `slice${slice}`;
    rig.joint(name, parent, [0, slice === 0 ? 0 : SLICE_HEIGHT, 0]);
    rig.joint(`outer${slice}`, name, [0, 0, 0], (sculptor) => sculptVeil(sculptor, slice, 1, 'outsideEcho'));
    rig.joint(`inner${slice}`, name, [0, 0, 0], (sculptor) => sculptVeil(sculptor, slice, 0.52, 'outside'));
    parent = name;
  }
  for (let shard = 0; shard < SHARDS; shard++) {
    rig.joint(`shard${shard}`, 'column', [0, 0, 0], (sculptor) => {
      const size = sculptor.rng.range(0.05, 0.12);
      sculptor.sheet([[0, size * 1.6, 0], [size * 0.5, 0, 0.02], [0, -size, 0], [-size * 0.4, 0, -0.02]], FULL_LIGHT, { surface: shard % 2 === 0 ? 'outside' : 'outsideEcho' });
    });
  }
  for (let mote = 0; mote < ASH_MOTES; mote++) {
    rig.joint(`ash${mote}`, BODY_JOINT, [0, 0, 0], (sculptor) => {
      const size = sculptor.rng.range(0.018, 0.045);
      sculptor.sheet([[-size, 0, 0], [0, size * 0.3, size], [size, 0, 0], [0, 0, -size]], sculptor.rng.pick([PALETTE.ash, PALETTE.concrete, PALETTE.stone]));
    });
  }
  // The blighted ground beneath it
  rig.joint('blight', BODY_JOINT, [0, 0, 0], (sculptor) => {
    for (let flake = 0; flake < 14; flake++) {
      const angle = sculptor.rng.range(0, Math.PI * 2);
      const reach = Math.sqrt(sculptor.rng.next()) * 0.42;
      const size = sculptor.rng.range(0.035, 0.085);
      sculptor.lump([size, 0.012, size * 0.8], sculptor.rng.pick([PALETTE.ash, PALETTE.stone, PALETTE.concrete]), { at: [Math.cos(angle) * reach, 0.012, Math.sin(angle) * reach], turn: [0, angle, 0], wobble: 0.005 });
    }
  });
  return rig;
}

/** Half-width of the column at a height of 0..1: narrow foot, swelling shoulder, trailing crown. */
function columnRadius(progress: number): number {
  return 0.07 + Math.sin(Math.min(1, progress * 1.08) ** 0.75 * Math.PI) * 0.25;
}

/** One slice of translucent facets with a broken upper edge, so slices flow into each other. */
function sculptVeil(sculptor: Sculptor, slice: number, width: number, surface: 'outside' | 'outsideEcho'): void {
  const { rng } = sculptor;
  const sides = 7;
  const low = columnRadius(slice / SLICES) * width;
  const high = columnRadius((slice + 1) / SLICES) * width;
  const spin = rng.range(0, 1);
  const pointAt = (index: number, radius: number, height: number): Vec3 => {
    const angle = ((index + spin) / sides) * Math.PI * 2;
    return [Math.cos(angle) * radius, height, Math.sin(angle) * radius];
  };
  for (let side = 0; side < sides; side++) {
    if (rng.chance(0.14)) continue;
    const isWisp = rng.chance(0.3);
    const tone = shadeColour(FULL_LIGHT, rng.range(0.35, 1));
    const reach = SLICE_HEIGHT * (isWisp ? rng.range(1.3, 1.9) : rng.range(0.95, 1.12));
    // One-sided facets: the material already draws both faces.
    sculptor.facet([pointAt(side, low, 0), pointAt(side + 1, low, 0), pointAt(side + (isWisp ? 0.5 : 1), high * (isWisp ? 1.15 : 1), reach), pointAt(side, high, SLICE_HEIGHT)], tone, { surface });
  }
}

interface ColourState {
  /** 0 gone, 1 full height. */
  presence: number;
  width: number;
  agitation: number;
  lean: number;
}

function poseColumn(rig: Rig, time: number, state: ColourState): void {
  // Hue follows real time, not animation time, so it never jumps when the animation changes.
  driftOutsideHues(performance.now() / 1000);
  rig.move('column', 0, Math.sin(time * 1.1) * 0.05, 0);
  rig.scale('column', state.width, state.presence, state.width);
  for (let slice = 0; slice < SLICES; slice++) {
    const ripple = time * (1.2 + state.agitation) - slice * 0.75;
    rig.turn(`slice${slice}`, Math.sin(ripple) * 0.09 * (1 + state.agitation) + state.lean / SLICES, 0, Math.cos(ripple * 0.83) * 0.09 * (1 + state.agitation));
    rig.turn(`outer${slice}`, 0, time * 0.5 * (slice % 2 === 0 ? 1 : -1) * (1 + state.agitation), 0);
    rig.turn(`inner${slice}`, 0, -time * 0.9 * (1 + state.agitation) + slice, 0);
    const swell = 1 + Math.sin(ripple * 1.4) * 0.12 * (1 + state.agitation * 0.6);
    rig.scale(`outer${slice}`, swell, 1, swell);
    rig.scale(`inner${slice}`, 2 - swell, 1 + Math.sin(ripple * 2) * 0.15, 2 - swell);
  }
  for (let shard = 0; shard < SHARDS; shard++) {
    const climb = (time * 0.16 * (1 + state.agitation) + shard / SHARDS) % 1;
    const angle = time * (0.7 + (shard % 3) * 0.25) + shard * 2.4;
    const reach = columnRadius(climb) + 0.1 + (shard % 3) * 0.05;
    rig.move(`shard${shard}`, Math.cos(angle) * reach, climb * SLICES * SLICE_HEIGHT * 1.1, Math.sin(angle) * reach);
    rig.turn(`shard${shard}`, time + shard, angle, time * 0.7);
    rig.scale(`shard${shard}`, Math.sin(climb * Math.PI));
  }
  for (let mote = 0; mote < ASH_MOTES; mote++) {
    const fall = (time * 0.11 + mote * 0.137) % 1;
    const angle = mote * 2.4 + time * 0.35;
    const reach = 0.12 + ((mote * 0.618) % 1) * 0.34;
    rig.move(`ash${mote}`, Math.cos(angle) * reach, (1 - fall) * 0.75, Math.sin(angle) * reach);
    rig.turn(`ash${mote}`, time * 1.3 + mote, mote, time);
    rig.scale(`ash${mote}`, Math.min(1, fall * 6, (1 - fall) * 6));
  }
}

const CALM: ColourState = { presence: 1, width: 1, agitation: 0, lean: 0 };

export function poseColour(rig: Rig, animation: AnimationName, time: number): void {
  switch (animation) {
    case 'idle':
      poseColumn(rig, time, CALM);
      break;
    case 'walk':
      poseColumn(rig, time, { ...CALM, agitation: 0.5, lean: 0.55 + wander(time, 3) * 0.12 });
      break;
    case 'run':
      poseColumn(rig, time * 1.5, { ...CALM, width: 0.9, agitation: 0.9, lean: 0.95 + wander(time, 3) * 0.12 });
      break;
    case 'attack': {
      // It draws in, thin and tall, then leans over what it is about to drain
      const gather = pulse(time, 0, 0.25, 0.42);
      const pour = pulse(time, 0.25, 0.48, 0.8);
      poseColumn(rig, time, { presence: 1 + gather * 0.3 - pour * 0.1, width: 1 - gather * 0.4 + pour * 0.4, agitation: 1 + gather, lean: pour * 1.7 });
      rig.move(BODY_JOINT, 0, 0, pour * 0.15);
      break;
    }
    case 'hurt': {
      const shiver = pulse(time, 0, 0.06, 0.35);
      poseColumn(rig, time, { presence: 1 - shiver * 0.2, width: 1 + shiver * 0.45, agitation: shiver * 3, lean: -shiver * 0.5 });
      break;
    }
    case 'die': {
      // Pours upwards into the sky it came from, leaving the ash
      const leave = easeBetween(time, 0.15, 1.1);
      poseColumn(rig, time, { presence: 1 + leave * 1.2, width: 1 - leave, agitation: 1 + leave, lean: 0 });
      rig.move('column', 0, leave * leave * 2.2, 0);
      for (let mote = 0; mote < ASH_MOTES; mote++) if (mote % 2 === 0) rig.scale(`ash${mote}`, 1 - leave);
      break;
    }
    case 'dormant':
      // A low shimmer over dead ground
      poseColumn(rig, time * 0.4, { presence: 0.2, width: 0.75, agitation: 0, lean: 0 });
      break;
  }
}
