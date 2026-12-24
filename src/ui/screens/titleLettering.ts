/** The game's name in tarnished gold, with a limb that comes up through the O of "Oath". */
import { coil, tentacle } from '../ornament/tentacle';

const NAME = 'The Third Oath';
const THREADED_LETTER = NAME.indexOf('O');
const WIDTH = 900;
const HEIGHT = 210;
const BASELINE = 128;

/** Drawn about the middle of the letter, for a letter one unit in half-width. */
function limbThrough(centreX: number, centreY: number, halfWidth: number): string {
  const at = (x: number, y: number): [number, number] => [centreX + x * halfWidth, centreY + y * halfWidth];
  return tentacle({
    spine: [at(-1.9, 2.15), at(-1.2, 1.95), at(-0.62, 1.4), at(-0.28, 0.7), at(0.06, -0.2), at(0.42, -1.1), at(1.15, -1.7),
      ...coil(at(2.9, -1.85), { radius: halfWidth * 0.75, turn: 0.42 }, { radius: halfWidth * 0.12, turn: -0.75 })],
    width: halfWidth * 0.78, suckerSide: 1, still: 0.62, rootTaper: 0.35,
  });
}

export function createTitleLettering(): HTMLElement {
  const heading = document.createElement('h1');
  heading.className = 'title__name';
  heading.setAttribute('aria-label', NAME);
  heading.innerHTML = `
<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" aria-hidden="true">
  <defs>
    <linearGradient id="title-gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".1" stop-color="#f3e6b8"/><stop offset=".45" stop-color="#cdb67c"/><stop offset=".62" stop-color="#8d7a4b"/><stop offset=".85" stop-color="#c2ad76"/>
    </linearGradient>
    <clipPath id="title-in-front"><rect id="title-front-half" x="0" y="-60" width="${WIDTH + 100}" height="150"/></clipPath>
  </defs>
  <g id="title-behind"></g>
  <text class="title__lettering" x="${WIDTH / 2}" y="${BASELINE}" font-size="118" text-anchor="middle" textLength="800" lengthAdjust="spacingAndGlyphs" fill="url(#title-gold)">${NAME}</text>
  <g clip-path="url(#title-in-front)"><g id="title-before"></g></g>
</svg>`;
  // Fonts differ from device to device, so the letter is found once it has been set.
  requestAnimationFrame(() => threadLimb(heading));
  return heading;
}

function threadLimb(heading: HTMLElement): void {
  const text = heading.querySelector('text');
  if (!text?.isConnected) return;
  const { x, width } = text.getExtentOfChar(THREADED_LETTER);
  const centreX = x + width / 2;
  const centreY = BASELINE - 38;
  const limb = limbThrough(centreX, centreY, Math.min(44, width / 2));
  heading.querySelector('#title-behind')!.innerHTML = limb;
  heading.querySelector('#title-before')!.innerHTML = limb;
  // Below its middle the limb passes behind the letter, above it in front.
  heading.querySelector('#title-front-half')!.setAttribute('height', String(centreY + 60));
}
