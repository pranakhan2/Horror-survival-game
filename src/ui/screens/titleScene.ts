/** The picture behind the title: the island seen from the water at dusk, and what lies under it. */

import { coil, tentacle } from '../ornament/tentacle';

/** Height of the waterline in the picture. */
const WATERLINE = 566;

/** Limbs spreading from something under the island, far down and barely seen. */
const DEEP_LIMBS = [
  tentacle({ spine: [[800, 960], [620, 850], [430, 800], [270, 700], [160, 716], ...coil([110, 680], { radius: 52, turn: 0.2 }, { radius: 8, turn: 1.3 })], width: 120 }),
  tentacle({ spine: [[830, 960], [700, 790], [560, 730], ...coil([420, 640], { radius: 44, turn: 0 }, { radius: 7, turn: -1.1 })], width: 84, suckerSide: -1 }),
  tentacle({ spine: [[800, 960], [960, 830], [1120, 800], [1290, 700], [1420, 720], ...coil([1480, 690], { radius: 50, turn: 0.35 }, { radius: 8, turn: -0.8 })], width: 124, suckerSide: -1 }),
  tentacle({ spine: [[780, 960], [900, 780], [1050, 720], ...coil([1160, 634], { radius: 42, turn: 0.5 }, { radius: 7, turn: 1.6 })], width: 80 }),
  tentacle({ spine: [[760, 980], [730, 830], [770, 740], [730, 650], [770, 610]], width: 96, suckerSide: -1 }),
].join('');

const PICTURE = `
<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="title-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0b1318"/><stop offset=".55" stop-color="#26363c"/><stop offset=".78" stop-color="#566c66"/><stop offset="1" stop-color="#2a3a3f"/>
    </linearGradient>
    <linearGradient id="title-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#40565a"/><stop offset="1" stop-color="#081014"/>
    </linearGradient>
    <radialGradient id="title-lamp"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".12" stop-color="#ffb469" stop-opacity=".7"/><stop offset="1" stop-color="#ffb469" stop-opacity="0"/></radialGradient>
    <linearGradient id="title-beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffcf96" stop-opacity=".34"/><stop offset="1" stop-color="#ffcf96" stop-opacity="0"/></linearGradient>
    <linearGradient id="title-depth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40565a" stop-opacity=".9"/><stop offset=".3" stop-color="#1f3234" stop-opacity=".45"/><stop offset="1" stop-color="#050b0c" stop-opacity=".6"/></linearGradient>
    <linearGradient id="title-bulk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c3029"/><stop offset="1" stop-color="#0a1311"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#title-sky)"/>
  <g transform="translate(0 ${WATERLINE - 706})">
  <path fill="#3a4c51" d="M180 706c90-22 150-58 236-74 74-14 118-52 196-58 92-8 128 34 214 40 96 6 160-44 252-34 88 10 140 62 224 84 60 16 122 26 180 42z"/>
  <g fill="#17242a">
    <path d="M300 712c70-10 124-34 190-42 60-8 92-30 150-32 82-2 116 26 190 28 88 4 134-34 214-52 66-14 96-54 150-58 40-2 62 20 96 24 44 6 70 48 128 72 40 18 84 38 132 60z"/>
    <path d="M1171 562l6-92h26l6 92zM1172 470v-24h36v24zM1168 446l22-20 22 20zM1174 452h32v14h-32z"/>
    <path d="M640 640v-30l16-14 16 14v30zM664 640v-22h46v22zM652 598v-18l4-10 4 10v18zM726 646v-20l14-10 14 10v20z"/>
    <path d="M430 676l10-44 10 44zM446 674l11-52 11 52zM466 670l9-38 9 38zM880 668l10-46 10 46zM898 664l12-58 12 58zM920 658l10-42 10 42zM940 652l9-34 9 34zM1012 630l9-36 9 36zM1028 626l11-48 11 48z"/>
  </g>
  <path class="title-picture__beam" fill="url(#title-beam)" d="M1190 459 380 330v210z"/>
  <circle class="title-picture__lamp" cx="1190" cy="459" r="120" fill="url(#title-lamp)"/>
  </g>
  <rect y="${WATERLINE}" width="1600" height="${900 - WATERLINE}" fill="url(#title-sea)"/>
  <g class="title-picture__deep" opacity=".5"><path fill="url(#title-bulk)" d="M480 960C500 760 620 636 800 630s300 130 320 330z"/>${DEEP_LIMBS}
    <g fill="#7fd6c2" opacity=".34"><ellipse cx="738" cy="742" rx="17" ry="6" transform="rotate(14 738 742)"/><ellipse cx="862" cy="742" rx="17" ry="6" transform="rotate(-14 862 742)"/></g>
  </g>
  <rect y="${WATERLINE}" width="1600" height="${900 - WATERLINE}" fill="url(#title-depth)"/>
  <g stroke="#8fa5a4" stroke-opacity=".2" stroke-width="2" fill="none">
    <path d="M120 602h210M420 596h90M980 600h260M1330 612h150M640 620h190M240 646h330M900 656h210M1180 672h300M60 698h260M560 706h420"/>
  </g>
</svg>`;

export function createTitlePicture(): HTMLElement {
  const picture = document.createElement('div');
  picture.className = 'title-picture';
  picture.innerHTML = PICTURE;
  for (const layer of ['far', 'near']) {
    const fog = document.createElement('div');
    fog.className = `title-picture__fog title-picture__fog--${layer}`;
    picture.append(fog);
  }
  return picture;
}
