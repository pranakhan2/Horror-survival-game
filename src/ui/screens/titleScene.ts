/** The picture behind the title: the island seen from the water at dusk, with its fog. */

const PICTURE = `
<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs>
    <linearGradient id="title-sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0b1318"/><stop offset=".55" stop-color="#26363c"/><stop offset=".78" stop-color="#56686a"/><stop offset="1" stop-color="#2a3a3f"/>
    </linearGradient>
    <linearGradient id="title-sea" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#40565a"/><stop offset="1" stop-color="#081014"/>
    </linearGradient>
    <radialGradient id="title-lamp"><stop offset="0" stop-color="#ffd9a0"/><stop offset=".12" stop-color="#ffb469" stop-opacity=".7"/><stop offset="1" stop-color="#ffb469" stop-opacity="0"/></radialGradient>
    <linearGradient id="title-beam" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffcf96" stop-opacity=".34"/><stop offset="1" stop-color="#ffcf96" stop-opacity="0"/></linearGradient>
  </defs>
  <rect width="1600" height="900" fill="url(#title-sky)"/>
  <path fill="#3a4c51" d="M180 706c90-22 150-58 236-74 74-14 118-52 196-58 92-8 128 34 214 40 96 6 160-44 252-34 88 10 140 62 224 84 60 16 122 26 180 42z"/>
  <g fill="#17242a">
    <path d="M300 712c70-10 124-34 190-42 60-8 92-30 150-32 82-2 116 26 190 28 88 4 134-34 214-52 66-14 96-54 150-58 40-2 62 20 96 24 44 6 70 48 128 72 40 18 84 38 132 60z"/>
    <path d="M1171 562l6-92h26l6 92zM1172 470v-24h36v24zM1168 446l22-20 22 20zM1174 452h32v14h-32z"/>
    <path d="M640 640v-30l16-14 16 14v30zM664 640v-22h46v22zM652 598v-18l4-10 4 10v18zM726 646v-20l14-10 14 10v20z"/>
    <path d="M430 676l10-44 10 44zM446 674l11-52 11 52zM466 670l9-38 9 38zM880 668l10-46 10 46zM898 664l12-58 12 58zM920 658l10-42 10 42zM940 652l9-34 9 34zM1012 630l9-36 9 36zM1028 626l11-48 11 48z"/>
  </g>
  <path class="title-picture__beam" fill="url(#title-beam)" d="M1190 459 380 330v210z"/>
  <circle class="title-picture__lamp" cx="1190" cy="459" r="120" fill="url(#title-lamp)"/>
  <rect y="706" width="1600" height="194" fill="url(#title-sea)"/>
  <g stroke="#8fa5a4" stroke-opacity=".22" stroke-width="2" fill="none">
    <path d="M120 742h210M420 736h90M980 740h260M1330 752h150M640 760h190M240 786h330M900 796h210M1180 812h300M60 838h260M560 846h420"/>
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
