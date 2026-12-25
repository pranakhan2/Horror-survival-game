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
import { SITE_KINDS, THREAT_KINDS } from './choices';
import { CALM_DAY, measureAllSounds, measurePileUp, measureBuffer, measureScene, renderPlay, SCENES, type Levels } from './measure';
import { measureIntensities, measureJourneys, measureMusicStates } from './measureMusic';
import { checkEveryState, EXPECTATIONS } from './musicChecks';
import { HYMN_GUISES, playGuise } from './hymnGuises';
import { sampleBearing, sampleDeviceKind, SAMPLE_ENDINGS, SAMPLE_EVENTS, SAMPLE_OMENS, type Fire } from './sampleEvents';

const TERRAINS: readonly TerrainUnderfoot[] = ['grass', 'road', 'wood', 'sand', 'marsh', 'stone', 'floor'];

const conditions: AudioConditions = {
  ...CALM_DAY, hourOfDay: 14, nearSea: 0.3,
};
const volumes = { master: 1, ambience: 1, effects: 1, music: 1 };
const events = new EventBus<GameEventMap>();
/** Finding a site plays the motif of whichever place is chosen in the music section. */
const DIRECTOR_OPTIONS = { deviceKind: sampleDeviceKind, siteKind: () => conditions.siteKind, bearingOf: sampleBearing };
let director: AudioDirector = createAudioDirector(events, DIRECTOR_OPTIONS);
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

function addCheckbox(parentId: string, label: string, onChange: (checked: boolean) => void): void {
  const row = document.createElement('label');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.addEventListener('change', () => onChange(checkbox.checked));
  row.append(label, checkbox);
  element(parentId).append(row);
}

/** A drop-down whose first entry, "none", means null. */
function addPicker<Choice extends string>(parentId: string, label: string, choices: readonly Choice[], onChange: (choice: Choice | null) => void): void {
  const row = document.createElement('label');
  const picker = document.createElement('select');
  for (const choice of ['none', ...choices]) picker.append(new Option(choice));
  picker.addEventListener('change', () => onChange(choices[picker.selectedIndex - 1] ?? null));
  row.append(label, picker);
  element(parentId).append(row);
}

/** One button per musical state, the fine controls, the hymn in each of its guises, and what to listen to alone. */
function buildMusicSection(): void {
  for (const { name, conditions: wanted } of EXPECTATIONS) {
    if (!name.startsWith('site')) addButton('musicStates', name, () => Object.assign(conditions, CALM_DAY, wanted));
  }
  addSlider('musicControls', 'combatIntensity', 1, 0, (value) => (conditions.combatIntensity = value));
  addPicker('musicControls', 'threatKind', THREAT_KINDS, (kind) => (conditions.threatKind = kind));
  addPicker('musicControls', 'siteKind', SITE_KINDS, (kind) => (conditions.siteKind = kind));
  for (const name of ['stalked', 'atHomeBase', 'inShelter'] as const) {
    addCheckbox('musicControls', name, (checked) => (conditions[name] = checked));
  }
  for (const guise of HYMN_GUISES) addButton('hymnGuises', guise.name, () => void playGuise(guise));
  addButton('hymnGuises', 'arrival cue', () => director.playArrivalCue());

  const listenTo = (music: number, others: number) => (): void => {
    director.setVolumes({ ...volumes, music: volumes.music * music, ambience: volumes.ambience * others, effects: volumes.effects * others });
  };
  addButton('solo', 'Music only', listenTo(1, 0));
  addButton('solo', 'Everything but music', listenTo(0, 1));
  addButton('solo', 'Everything', listenTo(1, 1));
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
  addSlider('conditions', 'dread', 1, conditions.dread, (value) => (conditions.dread = value));
  addCheckbox('conditions', 'hushed', (checked) => (conditions.hushed = checked));
  addCheckbox('conditions', 'inCombat', (checked) => (conditions.inCombat = checked));
  addCheckbox('conditions', 'indoors', (checked) => (conditions.indoors = checked));
  addCheckbox('conditions', 'moving', (checked) => (conditions.moving = checked));
  addTerrainPicker();

  for (const name of ['master', 'ambience', 'effects', 'music'] as const) {
    addSlider('volumes', name, 1, 1, (value) => {
      volumes[name] = value;
      director.setVolumes(volumes);
    });
  }
  buildMusicSection();
  for (const [label, fire] of Object.entries(SAMPLE_OMENS)) addButton('omens', label, () => fire(events));
  for (const [label, fire] of Object.entries({ ...SAMPLE_EVENTS, ...SAMPLE_ENDINGS })) {
    addButton('events', label, () => fire(events));
  }
  element('measure').addEventListener('click', () => void measureEverything().then(showLevels));
}

/** An ending silences the ambience for good, so auditioning again needs a new director. */
async function startOver(): Promise<void> {
  director.dispose();
  paused = false;
  director = createAudioDirector(events, DIRECTOR_OPTIONS);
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

export interface MarathonReport {
  seconds: number;
  mostNodes: number;
  mostVoices: number;
  nodesAtEnd: number;
  /** Peak level of the last minute, to be sure it was still playing. */
  lastMinutePeak: number;
}

/** Ten minutes of game in one rendering, the state changing every few seconds, events going off throughout. */
async function runMarathon(minutes: number): Promise<MarathonReport> {
  const fires: Fire[] = Object.values({ ...SAMPLE_EVENTS, ...SAMPLE_OMENS });
  const marathonEvents = new EventBus<GameEventMap>();
  const seconds = minutes * 60;
  const report = { seconds, mostNodes: 0, mostVoices: 0, nodesAtEnd: 0, lastMinutePeak: 0 };
  let eventIndex = 0;
  let connected = false;
  const step = (soundscape: Soundscape): void => {
    if (!connected) {
      connected = true;
      connectEventSounds(marathonEvents, soundscape, {
        terrainUnderfoot: () => 'grass', deviceKind: sampleDeviceKind, siteKind: () => 'lighthouse', bearingOf: sampleBearing, isAtRitualSite: () => false,
      });
    }
    fires[eventIndex++ % fires.length]?.(marathonEvents);
    report.mostNodes = Math.max(report.mostNodes, soundscape.nodeCount);
    report.mostVoices = Math.max(report.mostVoices, soundscape.voiceCount);
    report.nodesAtEnd = soundscape.nodeCount;
  };
  const buffer = await renderPlay({
    seconds, volumes: { master: 1, ambience: 1, effects: 1, music: 1 },
    conditionsAt: (time) => ({ ...CALM_DAY, ...EXPECTATIONS[Math.floor(time / 7.3) % EXPECTATIONS.length]?.conditions }),
    cues: Array.from({ length: Math.floor(seconds / 1.7) }, (_, index) => ({ atSeconds: index * 1.7, perform: step })),
  });
  report.lastMinutePeak = measureBuffer('last minute', buffer, seconds - 60).peak;
  return report;
}

const FLOOD_FRAME_SECONDS = 0.016;

/** Fires hundreds of events at a live soundscape in one go, then ends the game, and checks that everything is cleared away again. */
async function floodWithEvents(eventCount: number, settleSeconds: number): Promise<FloodReport> {
  const context = new AudioContext();
  await context.resume();
  const soundscape = new Soundscape(context, 1);
  const floodEvents = new EventBus<GameEventMap>();
  connectEventSounds(floodEvents, soundscape, {
    terrainUnderfoot: () => TERRAINS[Math.floor(Math.random() * TERRAINS.length)] ?? 'grass',
    deviceKind: sampleDeviceKind,
    siteKind: () => 'church',
    bearingOf: sampleBearing, isAtRitualSite: () => false,
  });
  const fires: Fire[] = Object.values({ ...SAMPLE_EVENTS, ...SAMPLE_OMENS });
  const nodesBefore = soundscape.nodeCount;
  let nodesDuring = 0;
  let voicesDuring = 0;
  for (let index = 0; index < eventCount; index++) {
    fires[index % fires.length]?.(floodEvents);
    nodesDuring = Math.max(nodesDuring, soundscape.nodeCount);
    voicesDuring = Math.max(voicesDuring, soundscape.voiceCount);
    if (index % 10 !== 9) continue;
    soundscape.update(CALM_DAY, FLOOD_FRAME_SECONDS);
    await new Promise((resolve) => setTimeout(resolve, FLOOD_FRAME_SECONDS * 1000));
  }
  soundscape.end('died');
  for (let waited = 0; waited < settleSeconds; waited += FLOOD_FRAME_SECONDS) {
    soundscape.update(CALM_DAY, FLOOD_FRAME_SECONDS);
    await new Promise((resolve) => setTimeout(resolve, FLOOD_FRAME_SECONDS * 1000));
  }
  const report = {
    nodesBefore, nodesDuring, voicesDuring, nodesAfter: soundscape.nodeCount, voicesAfter: soundscape.voiceCount,
  };
  soundscape.dispose();
  await context.close();
  return report;
}

const audioTest = {
  measureEverything, floodWithEvents, runMarathon, checkEveryState, measureMusicStates, measureIntensities, measureJourneys,
};

declare global {
  interface Window {
    audioTest: typeof audioTest;
  }
}
window.audioTest = audioTest;

buildPage();
runFrames();
