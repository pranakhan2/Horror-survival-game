/**
 * The audition page (audio-test.html): sliders for every condition, a button for every
 * event, and offline measurement of every sound. It also exposes `window.audioTest`
 * so that a scripted browser can run the same checks.
 */
import { EventBus } from '../../core/events';
import type { GameEventMap } from '../../sim/events';
import { connectEventSounds } from '../eventSounds';
import { createAudioDirector, type AudioConditions, type AudioDirector, type TerrainUnderfoot } from '../index';
import { Soundscape } from '../soundscape';
import { measureAllSounds, measurePileUp, measureScene, SCENES, type Levels } from './measure';
import { sampleDeviceKind, SAMPLE_ENDINGS, SAMPLE_EVENTS, type Fire } from './sampleEvents';

const TERRAINS: readonly TerrainUnderfoot[] = ['grass', 'road', 'wood', 'sand', 'marsh', 'stone', 'floor'];

const conditions: AudioConditions = {
  hourOfDay: 14, sanity: 1, inCombat: false, indoors: false, nearSea: 0.3, nearRitualSite: 0, moving: false, terrainUnderfoot: 'grass',
};
const volumes = { master: 1, ambience: 1, effects: 1 };
const events = new EventBus<GameEventMap>();
let director: AudioDirector = createAudioDirector(events, { deviceKind: sampleDeviceKind });
let paused = false;

function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`audio-test.html has no element "${id}"`);
  return found;
}

function addButton(parentId: string, label: string, onClick: () => void): void {
  const button = document.createElement('button');
  button.textContent = label;
  button.addEventListener('click', onClick);
  element(parentId).append(button);
}

function addSlider(parentId: string, label: string, maximum: number, initial: number, onChange: (value: number) => void): void {
  const row = document.createElement('label');
  const slider = document.createElement('input');
  const readout = document.createElement('output');
  Object.assign(slider, { type: 'range', min: '0', max: String(maximum), step: 'any', value: String(initial) });
  readout.textContent = initial.toFixed(2);
  slider.addEventListener('input', () => {
    readout.textContent = slider.valueAsNumber.toFixed(2);
    onChange(slider.valueAsNumber);
  });
  row.append(label, slider, readout);
  element(parentId).append(row);
}

function addCheckbox(label: string, onChange: (checked: boolean) => void): void {
  const row = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', () => onChange(checkbox.checked));
  row.append(label, checkbox);
  element('conditions').append(row);
}

function addTerrainPicker(): void {
  const row = document.createElement('label');
  const picker = document.createElement('select');
  for (const terrain of TERRAINS) picker.append(new Option(terrain));
  picker.addEventListener('change', () => {
    conditions.terrainUnderfoot = TERRAINS[picker.selectedIndex] ?? 'grass';
  });
  row.append('terrainUnderfoot', picker);
  element('conditions').append(row);
}

function buildPage(): void {
  addButton('transport', 'Unlock', () => void director.unlock());
  addButton('transport', 'Pause / resume', () => director.setPaused((paused = !paused)));
  addButton('transport', 'Start over', () => void startOver());

  addSlider('conditions', 'hourOfDay', 24, conditions.hourOfDay, (value) => (conditions.hourOfDay = value));
  addSlider('conditions', 'sanity', 1, conditions.sanity, (value) => (conditions.sanity = value));
  addSlider('conditions', 'nearSea', 1, conditions.nearSea, (value) => (conditions.nearSea = value));
  addSlider('conditions', 'nearRitualSite', 1, conditions.nearRitualSite, (value) => (conditions.nearRitualSite = value));
  addCheckbox('inCombat', (checked) => (conditions.inCombat = checked));
  addCheckbox('indoors', (checked) => (conditions.indoors = checked));
  addCheckbox('moving', (checked) => (conditions.moving = checked));
  addTerrainPicker();

  for (const name of ['master', 'ambience', 'effects'] as const) {
    addSlider('volumes', name, 1, 1, (value) => {
      volumes[name] = value;
      director.setVolumes(volumes);
    });
  }
  for (const [label, fire] of Object.entries({ ...SAMPLE_EVENTS, ...SAMPLE_ENDINGS })) {
    addButton('events', label, () => fire(events));
  }
  element('measure').addEventListener('click', () => void measureEverything().then(showLevels));
}

/** An ending silences the ambience for good, so auditioning again needs a new director. */
async function startOver(): Promise<void> {
  director.dispose();
  paused = false;
  director = createAudioDirector(events, { deviceKind: sampleDeviceKind });
  await director.unlock();
  director.setVolumes(volumes);
}

function runFrames(): void {
  let previous = performance.now();
  const frame = (now: number): void => {
    director.update(conditions, (now - previous) / 1000);
    previous = now;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

async function measureEverything(): Promise<Levels[]> {
  const levels = [...(await measureAllSounds()), await measurePileUp()];
  for (const scene of SCENES) levels.push(await measureScene(scene));
  return levels;
}

function showLevels(levels: readonly Levels[]): void {
  const table = element('levels') as HTMLTableElement;
  table.replaceChildren();
  const addRow = (cells: readonly string[], failed: boolean): void => {
    const row = table.insertRow();
    row.classList.toggle('failed', failed);
    for (const cell of cells) row.insertCell().textContent = cell;
  };
  addRow(['sound', 'peak dB', 'loudest 0.4 s, dB RMS', 'average dB RMS', 'audible s'], false);
  for (const level of levels) {
    addRow([
      level.name, level.peakDecibels.toFixed(1), level.loudestDecibels.toFixed(1), level.averageDecibels.toFixed(1), level.audibleSeconds.toFixed(1),
    ], !level.finite || level.peak >= 1);
  }
}

export interface FloodReport {
  nodesBefore: number;
  nodesDuring: number;
  voicesDuring: number;
  nodesAfter: number;
  voicesAfter: number;
}

/** Fires hundreds of events at a live soundscape in one go, then checks that everything is cleared away again. */
async function floodWithEvents(eventCount: number, settleSeconds: number): Promise<FloodReport> {
  const context = new AudioContext();
  await context.resume();
  const soundscape = new Soundscape(context);
  const floodEvents = new EventBus<GameEventMap>();
  connectEventSounds(floodEvents, soundscape, {
    terrainUnderfoot: () => TERRAINS[Math.floor(Math.random() * TERRAINS.length)] ?? 'grass',
    deviceKind: sampleDeviceKind,
    isAtRitualSite: () => false,
  });
  const fires: Fire[] = Object.values(SAMPLE_EVENTS);
  const nodesBefore = soundscape.nodeCount;
  let nodesDuring = 0;
  let voicesDuring = 0;
  for (let index = 0; index < eventCount; index++) {
    fires[index % fires.length]?.(floodEvents);
    nodesDuring = Math.max(nodesDuring, soundscape.nodeCount);
    voicesDuring = Math.max(voicesDuring, soundscape.voices.activeVoiceCount);
    if (index % 10 === 9) await new Promise((resolve) => setTimeout(resolve, 16));
  }
  await new Promise((resolve) => setTimeout(resolve, settleSeconds * 1000));
  soundscape.voices.releaseFinishedVoices();
  const report = {
    nodesBefore, nodesDuring, voicesDuring, nodesAfter: soundscape.nodeCount, voicesAfter: soundscape.voices.activeVoiceCount,
  };
  soundscape.dispose();
  await context.close();
  return report;
}

declare global {
  interface Window {
    audioTest: { measureEverything: typeof measureEverything; floodWithEvents: typeof floodWithEvents };
  }
}
window.audioTest = { measureEverything, floodWithEvents };

buildPage();
runFrames();
