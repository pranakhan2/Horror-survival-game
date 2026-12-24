/** Two labelled drawings for "How to play": the screen while exploring, and the bar in a fight. */
import { element } from '../dom';

interface Callout { x: number; y: number; label: string }

const BOX = 'fill="none" stroke="currentColor" stroke-width="1.6"';

const HUD_CALLOUTS: readonly Callout[] = [
  { x: 60, y: 38, label: 'Health and sanity' }, { x: 240, y: 38, label: 'The time, the place, and what to do next' },
  { x: 415, y: 38, label: 'Pack, Map, Journal, Base, Yourself, Menu' }, { x: 60, y: 238, label: 'What has just happened' },
  { x: 420, y: 122, label: 'Things you can do here, such as Shelter' }, { x: 420, y: 172, label: 'Turn view: Left and Right' },
  { x: 284, y: 236, label: 'In hand: your weapon, and your light with its fuel' }, { x: 400, y: 236, label: 'Quick use: tap a remedy or some food to use it' },
];
const HUD_DRAWING = `<rect x="4" y="4" width="472" height="272" rx="10" ${BOX}/><rect x="14" y="16" width="92" height="44" ${BOX}/>
  <path d="M185 22h110M200 38h80M190 54h100" ${BOX}/><path d="M346 16h20v44h-20zM370 16h20v44h-20zM394 16h20v44h-20zM418 16h20v44h-20zM442 16h20v44h-20z" ${BOX}/>
  <path d="M16 228h88M16 240h70M16 252h80" ${BOX}/><path d="M378 108h84v28h-84z" ${BOX}/><path d="M378 156h40v32h-40zM422 156h40v32h-40z" ${BOX}/><path d="M240 212h88v52h-88zM284 212v52M338 212h124v52h-124zM379 212v52M421 212v52" ${BOX}/>
  <path d="M240 128v26M232 172l8-18 8 18M230 138h20" ${BOX}/><circle cx="240" cy="120" r="7" ${BOX}/>`;

const FIGHT_CALLOUTS: readonly Callout[] = [
  { x: 240, y: 32, label: 'Whose turn it is, from left to right' }, { x: 330, y: 92, label: 'Your chance to hit. Tap it, or the enemy, to attack' },
  { x: 160, y: 150, label: 'Blue ground: where you can walk. Amber: walking there gives an enemy a free attack' },
  { x: 150, y: 206, label: 'Your action points' }, { x: 62, y: 252, label: 'Weapon, and what an attack costs' }, { x: 240, y: 252, label: 'Aim, Shove, Throw, Use item, Guard, Brace, Flee' },
  { x: 424, y: 252, label: 'End turn' },
];
const FIGHT_DRAWING = `<rect x="4" y="4" width="472" height="272" rx="10" ${BOX}/><circle cx="200" cy="32" r="14" ${BOX}/><circle cx="280" cy="32" r="14" ${BOX}/>
  <path d="M120 160l90-45 90 45-90 45z" ${BOX} stroke-dasharray="5 4"/><circle cx="210" cy="138" r="7" ${BOX}/><path d="M210 145v18" ${BOX}/>
  <path d="M300 76h60v30h-60z" ${BOX}/><ellipse cx="330" cy="150" rx="20" ry="10" ${BOX}/><path d="M330 118v26" ${BOX}/><circle cx="330" cy="113" r="6" ${BOX}/>
  <path d="M182 206l7-7 7 7-7 7zM202 206l7-7 7 7-7 7zM222 206l7-7 7 7-7 7zM242 206l7-7 7 7-7 7z" ${BOX}/><path d="M36 232h52v38h-52zM94 232h292v38h-292zM392 232h64v38h-64z" ${BOX}/>`;

export function screenDiagram(): HTMLElement { return diagram('The screen while exploring', HUD_DRAWING, HUD_CALLOUTS); }
export function fightDiagram(): HTMLElement { return diagram('The screen in a fight', FIGHT_DRAWING, FIGHT_CALLOUTS); }

/** A drawing with numbered discs, and what the numbers mean below it. */
function diagram(title: string, drawing: string, callouts: readonly Callout[]): HTMLElement {
  const numbers = callouts.map(({ x, y }, index) => `<g class="diagram__number"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 5}" text-anchor="middle">${index + 1}</text></g>`).join('');
  const figure = element('figure', { class: 'diagram' });
  figure.innerHTML = `<svg viewBox="0 0 480 280" role="img" aria-label="${title}">${drawing}${numbers}</svg>`;
  figure.append(element('ol', { class: 'diagram__key' }, ...callouts.map(({ label }) => element('li', { text: label }))));
  return figure;
}
