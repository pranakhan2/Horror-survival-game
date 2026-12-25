/**
 * What happens when the player lays hands on a device. Those that need a decision
 * become the "active device", and choices.ts offers what can be done with them.
 */
import {
  ALTAR_CARD, DEVICE_LINES, FERRY_ARRIVES, GRAVE_BEAT, GRAVE_JOURNAL, HIEROPHANT_STANDS, LAMP_LIT, SHRINE_CARD, STONES_RIGHT,
  STONES_WRONG, TRANSMITTER_WORKS,
} from '../../content/text/storyText';
import { glyphName } from '../../content/text/runes';
import type { DeviceSpot } from '../../world/types';
import type { SimContext } from '../context';
import type { LogTone } from '../events';
import type { InteractableState } from '../types';
import { showCard } from './cards';
import { examineCurio } from './curios';
import { shrineOutOfOrder } from './choices';
import { activate, isActivated, isHierophantAlive } from './deviceState';
import { changeSanity, takeFromPack } from './effects';
import { hasRadioSet, isAirClearing, startRadioQuest } from './ferry';
import { FLAGS, flagNumber, flagSet } from './flags';
import { writeJournal } from './journal';
import { readUnclesDesk } from './mainStory';
import { fill, worldSlots } from './phrases';
import { devicesOfKind } from './places';
import { findQuest, settleQuest } from './quests/engine';
import { startStonesQuest } from './runes';
import { lookThroughDesk } from './scenes/roleScenes';
import { assemblyRefusal } from './seal';
import { SANITY } from './tuning';

export function useDevice(ctx: SimContext, device: DeviceSpot): void {
  ctx.state.flags[FLAGS.activeDevice] = device.id;
  switch (device.kind) {
    case 'generator': return tendGenerator(ctx, device);
    case 'lighthouse_lamp': return lightLamp(ctx, device);
    case 'radio_transmitter': return mendTransmitter(ctx, device);
    case 'rune_stone': return touchStone(ctx, device);
    case 'uncle_desk': return searchDesk(ctx, device);
    case 'grave': return visitGrave(ctx, device);
    case 'ritual_altar': return standAtAltar(ctx);
    case 'shrine': return approachShrine(ctx, device);
    case 'ferry_ramp': return standAtRamp(ctx, device);
    case 'curio': return examineCurio(ctx, device);
  }
}

function progressOf(ctx: SimContext, device: DeviceSpot): InteractableState {
  return (ctx.state.interactables[device.id] ??= {});
}

function say(ctx: SimContext, text: string, tone: LogTone = 'neutral'): void {
  ctx.events.emit('log', { text, tone });
}

/** Fits whatever the player has brought; starts when both parts are in. */
function tendGenerator(ctx: SimContext, generator: DeviceSpot): void {
  if (isActivated(ctx, generator)) return say(ctx, DEVICE_LINES.generatorRunning);
  const progress = progressOf(ctx, generator);
  const fitted = (progress.fitted ??= []);
  for (const [part, line] of [['fuel_can', DEVICE_LINES.generatorFuel], ['fuse', DEVICE_LINES.generatorFuse]] as const) {
    if (fitted.includes(part) || !takeFromPack(ctx, [{ item: part, quantity: 1 }])) continue;
    fitted.push(part);
    say(ctx, line, 'good');
  }
  const hasFuel = fitted.includes('fuel_can');
  const hasFuse = fitted.includes('fuse');
  if (hasFuel && hasFuse) {
    say(ctx, DEVICE_LINES.generatorStarts, 'good');
    activate(ctx, generator);
  } else {
    say(ctx, hasFuse ? DEVICE_LINES.generatorNeedsFuel : hasFuel ? DEVICE_LINES.generatorNeedsFuse : DEVICE_LINES.generatorNeedsBoth);
  }
}

/** A site with no generator of its own is taken to have power. */
function hasPower(ctx: SimContext, siteId: number): boolean {
  const generators = devicesOfKind(ctx, 'generator').filter((d) => d.siteId === siteId);
  return generators.length === 0 || generators.some((generator) => isActivated(ctx, generator));
}

function lightLamp(ctx: SimContext, lamp: DeviceSpot): void {
  if (isActivated(ctx, lamp)) return say(ctx, DEVICE_LINES.lampLitAlready);
  if (!hasPower(ctx, lamp.siteId)) return say(ctx, DEVICE_LINES.noPower);
  ctx.state.flags[FLAGS.lighthouseLit] = true;
  changeSanity(ctx, SANITY.lampLit);
  writeJournal(ctx, 'event', LAMP_LIT.title, fill(LAMP_LIT.text, worldSlots(ctx)));
  showCard(ctx, 'lamp_lit', LAMP_LIT);
  activate(ctx, lamp);
}

/** The mast reaches the mainland, but there is nothing here to speak into: that is the radio set's part. */
function mendTransmitter(ctx: SimContext, radio: DeviceSpot): void {
  if (isActivated(ctx, radio)) return say(ctx, hasRadioSet(ctx) ? DEVICE_LINES.radioAgain : DEVICE_LINES.radioNeedsSet, 'eerie');
  startRadioQuest(ctx);
  if (!isAirClearing(ctx)) return say(ctx, DEVICE_LINES.radioOnlyMusic, 'eerie');
  if (!hasPower(ctx, radio.siteId)) return say(ctx, DEVICE_LINES.noPower);
  if (!takeFromPack(ctx, [{ item: 'radio_part', quantity: 1 }])) return say(ctx, DEVICE_LINES.radioNeedsPart);
  activate(ctx, radio);
  writeJournal(ctx, 'event', TRANSMITTER_WORKS.title, TRANSMITTER_WORKS.text);
  showCard(ctx, 'transmitter_works', TRANSMITTER_WORKS);
}

function approachShrine(ctx: SimContext, shrine: DeviceSpot): void {
  if (isActivated(ctx, shrine)) return say(ctx, DEVICE_LINES.shrineQuiet);
  showCard(ctx, 'shrine', SHRINE_CARD);
  const warning = shrineOutOfOrder(ctx, shrine);
  if (warning) say(ctx, warning, 'eerie');
}

/** The puzzle of the ring. A wrong stone undoes the sequence; the last right one settles it for good. */
function touchStone(ctx: SimContext, stone: DeviceSpot): void {
  const { state, island } = ctx;
  if (flagSet(state, FLAGS.stonesBoon)) return say(ctx, DEVICE_LINES.stoneAsleep);
  startStonesQuest(ctx);
  const glyph = stone.glyph ?? 0;
  const alreadyTouched = state.runeSequence.includes(glyph);
  const isRight = island.runeOrder[state.runeSequence.length] === glyph;
  // Resting a hand again on a stone that has already answered does no harm.
  if (alreadyTouched && !isRight) return say(ctx, DEVICE_LINES.stoneAsleep, 'eerie');
  if (!isRight) {
    state.runeSequence = [];
    changeSanity(ctx, SANITY.runeWrong);
    return showCard(ctx, 'stones_wrong', STONES_WRONG);
  }
  state.runeSequence.push(glyph);
  say(ctx, fill(DEVICE_LINES.stoneTouched, { glyph: glyphName(glyph) }), 'eerie');
  if (state.runeSequence.length === island.runeOrder.length) settleTheRing(ctx);
}

function settleTheRing(ctx: SimContext): void {
  ctx.state.flags[FLAGS.stonesBoon] = true;
  changeSanity(ctx, SANITY.runeRight);
  writeJournal(ctx, 'event', STONES_RIGHT.title, fill(STONES_RIGHT.text, worldSlots(ctx)));
  showCard(ctx, 'stones_right', STONES_RIGHT);
  for (const stone of devicesOfKind(ctx, 'rune_stone')) activate(ctx, stone);
  // However the order was come by, there is nothing more to learn.
  const quest = findQuest(ctx, 'main:stones');
  if (quest) settleQuest(ctx, quest);
}

function searchDesk(ctx: SimContext, desk: DeviceSpot): void {
  if (isActivated(ctx, desk)) {
    if (lookThroughDesk(ctx)) return;
    const isJoiningTime = ctx.state.storyteller.mainStoryStage === 'the_choice';
    return say(ctx, (isJoiningTime ? assemblyRefusal(ctx) : null) ?? DEVICE_LINES.deskAgain);
  }
  activate(ctx, desk);
  readUnclesDesk(ctx);
}

function visitGrave(ctx: SimContext, grave: DeviceSpot): void {
  if (isActivated(ctx, grave)) return say(ctx, DEVICE_LINES.graveAgain);
  changeSanity(ctx, SANITY.grave);
  writeJournal(ctx, 'event', GRAVE_JOURNAL.title, GRAVE_JOURNAL.text);
  showCard(ctx, 'grave', GRAVE_BEAT);
  activate(ctx, grave);
}

function standAtAltar(ctx: SimContext): void {
  const knowsEnough = !['arrival', 'homecoming'].includes(ctx.state.storyteller.mainStoryStage);
  showCard(ctx, 'altar', ALTAR_CARD);
  if (!knowsEnough) say(ctx, DEVICE_LINES.altarDormant, 'eerie');
  if (flagSet(ctx.state, FLAGS.sealAssembled) && isHierophantAlive(ctx)) showCard(ctx, 'hierophant', HIEROPHANT_STANDS);
}

function standAtRamp(ctx: SimContext, ramp: DeviceSpot): void {
  if (flagSet(ctx.state, FLAGS.ferryArrived)) {
    activate(ctx, ramp);
    return showCard(ctx, 'ferry_ramp', FERRY_ARRIVES);
  }
  if (!flagSet(ctx.state, FLAGS.ferryRecalled)) return say(ctx, DEVICE_LINES.ferryGone);
  say(ctx, flagNumber(ctx.state, FLAGS.ferryArrivesAt) > ctx.state.clockMinutes ? DEVICE_LINES.ferryComing : DEVICE_LINES.ferryStandsOff);
}
