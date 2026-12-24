/**
 * The interface's line icons, drawn on a 24 by 24 grid and coloured by the text
 * around them. Item icons are chosen in itemIcons.ts.
 */

const ICON_SHAPES = {
  // -- Interface --------------------------------------------------------------
  pack: '<path d="M6 10a6 6 0 0 1 12 0v9a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z"/><path d="M9.5 4.6V3h5v1.6M9 14h6v4H9zM6 13H4v5h2M18 13h2v5h-2"/>',
  map: '<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  journal: '<path d="M6 3.5h12v17H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M8 3.5v17M11 8h4M11 11h4"/>',
  house: '<path d="M3.5 11.5 12 5l8.5 6.5"/><path d="M6 10v9.5h12V10M10.5 19.5V14h3v5.5M15.5 7.4V5H17v3.6"/>',
  menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  back: '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  forward: '<path d="M9.5 5.5 16 12l-6.5 6.5"/>',
  rising: '<path d="m7 14 5-5 5 5"/>',
  falling: '<path d="m7 10 5 5 5-5"/>',
  turnLeft: '<path d="M5 9.5A8 8 0 1 1 4.5 14"/><path d="M4.5 4.5v5h5"/>',
  turnRight: '<path d="M19 9.5A8 8 0 1 0 19.5 14"/><path d="M19.5 4.5v5h-5"/>',
  tick: '<path d="m5.5 12.5 4 4 9-9.5"/>',
  cross: '<path d="m8 8 8 8M16 8l-8 8"/>',
  warning: '<path d="M12 4 2.8 20h18.4zM12 10v5M12 17.2v.3"/>',
  swap: '<path d="M4 8.5h14M14.5 5 18 8.5 14.5 12M20 15.5H6M9.5 12 6 15.5 9.5 19"/>',
  debug: '<path d="M8 9h8v6a4 4 0 0 1-8 0zM9 9a3 3 0 0 1 6 0M12 9v10M4 12h4M16 12h4M5 6l3 3M19 6l-3 3M5 19l3-3M19 19l-3-3"/>',
  shuffle: '<path d="M4 7h3.5l9 10H20M4 17h3.5l2.5-2.8M13.5 9.8 16.5 7H20M17.8 4.8 20 7l-2.2 2.2M17.8 14.8 20 17l-2.2 2.2"/>',
  person: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20.5c0-4.5 3-7 7-7s7 2.5 7 7"/>',
  creature: '<path d="M4 12c2.5-4 5-6 8-6s5.5 2 8 6c-2.5 4-5 6-8 6s-5.5-2-8-6z"/><path d="M12 8.5v7"/>',
  moon: '<path d="M18.5 14.5A7.5 7.5 0 0 1 9.5 5.5a7.5 7.5 0 1 0 9 9z"/>',
  hammer: '<path d="M4.5 8.5 9 4l6.5 3-3 3L9.5 9 7 11.5zM11 9.5l9 9-2 2-9-9"/>',
  elderSign: '<path d="M12 21V4M12 16l-5.5-4M12 12.5 7.5 8M12 16l5.5-4M12 12.5 16.5 8M12 9l2.5-4"/>',
  shelter: '<path d="M6 3.5h12v17H6z"/><path d="m4 8 16-1.5v3L4 11zM4 14.5 20 13v3L4 17.5z"/>',
  window: '<path d="M5 4h14v16H5zM12 4v16M5 12h14"/>',

  // -- Combat actions -----------------------------------------------------------
  endTurn: '<path d="M7 3.5h10M7 20.5h10M8 3.5c0 5 8 6 8 8.5s-8 3.5-8 8.5M16 3.5c0 5-8 6-8 8.5s8 3.5 8 8.5"/>',
  flee: '<circle cx="14.5" cy="4.8" r="1.8"/><path d="m6.5 11 3.5-2.5 4 1-2.5 5 3.5 2.5v4M11.5 14.5 9 18l-4 .5M14 9.5l2 3 3 .3"/>',
  aim: '<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>',
  guard: '<path d="M3 12c2.5-4 5.5-6 9-6s6.5 2 9 6c-2.5 4-5.5 6-9 6s-6.5-2-9-6z"/><circle cx="12" cy="12" r="2.8"/>',
  brace: '<path d="M12 3.5 19 6v6c0 4-3 7-7 8.5C8 19 5 16 5 12V6z"/>',
  shove: '<path d="M3.5 12h11M11 8l4 4-4 4M19 5v14"/>',
  throwing: '<path d="M4 19c1-8 6-13 14-13M14 3l4.5 3-3 4.5"/><circle cx="6" cy="19.5" r="1.5"/>',

  // -- Weapons ----------------------------------------------------------------
  iron: '<path d="M5.5 20 16 6.5"/><path d="M14 4.5c2-1.5 4.5-.5 5 1.5M5.5 20l-1.5-1"/>',
  knife: '<path d="M4.5 19.5 9 15M8 13.5 17.5 4c1.5 4-1 8.5-7 12z"/>',
  axe: '<path d="M6 21 15 5"/><path d="M12.5 5.5 15.5 3c1 2.5 3 4 5.5 4.5-1 2.5-3.5 4-6 4l-3.7-2.2z"/>',
  hook: '<path d="M5 21 15 6.5"/><path d="m15 6.5 1.5-3.5M15 6.5c3-.5 5 1.5 4 4.5"/>',
  revolver: '<path d="M3.5 8h16v3.5H12L10.5 14H8l-1.5 5.5H3l1.8-8z"/><path d="M9 8v3.5M13 8v3.5"/>',
  rifle: '<path d="M2.5 16.5 6 13l15.5-6.5.5 1.2L11 13l-1 2H7l-2.5 3.5z"/><path d="m11.5 9.5 4-1.7"/>',
  bottleFire: '<path d="M8 11.5c0-1.5 2-2 2-3.5V6h3v2c0 1.5 2 2 2 3.5V20a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1z"/><path d="M11.5 6c-1-1.5 1.5-2 1-4 2 1 2.5 2.5 1.5 4"/>',
  rounds: '<path d="M6 20.5v-10C6 8 7 6 8 5c1 1 2 3 2 5.5v10zM14 20.5v-10c0-2.5 1-4.5 2-5.5 1 1 2 3 2 5.5v10zM6 17.5h4M14 17.5h4"/>',
  shell: '<path d="M8.5 4h7v16.5h-7zM8.5 15.5h7M10.5 7.5h3"/>',

  // -- Body and mind ------------------------------------------------------------
  bandage: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3"/><path d="M12 19.5h8v-3.5"/>',
  medicalBox: '<path d="M4 8h16v11.5H4zM9 8V5h6v3M12 11v5.5M9.2 13.7h5.6"/>',
  pills: '<path d="M7.5 8.5h9V20a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1zM7 4.5h10v4H7zM7.5 13h9M7.5 17.5h9"/>',
  leaf: '<path d="M5 19C4 10 9.5 4.5 19.5 4.5 20 14 14 19.5 7 17.5"/><path d="M5 20c2-5 5-8 9-10"/>',
  ampoule: '<path d="M9.5 21v-9c0-1.5 1.5-2 1.5-3.5V4h2v4.5c0 1.5 1.5 2 1.5 3.5v9zM9.5 15.5h5"/>',
  bottle: '<path d="M8 12c0-2 2-2.5 2-4.5V4h4v3.5c0 2 2 2.5 2 4.5v8a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1zM8 14h8M8 18h8"/>',
  cup: '<path d="M5 10h11v5.5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 11.5h2a2 2 0 0 1 0 5h-2.2M8.5 7c-1-1.2 1-1.8 0-3.2M12.5 7c-1-1.2 1-1.8 0-3.2"/>',
  photograph: '<path d="M4 5h16v14H4zM6.5 7.5h11v9h-11z"/><circle cx="12" cy="11" r="1.6"/><path d="M9 16.5c.3-2 1.3-3 3-3s2.7 1 3 3"/>',
  tin: '<path d="M6 6v12c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V6"/><ellipse cx="12" cy="6" rx="6" ry="2.5"/><path d="M6 11c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5"/>',
  jar: '<path d="M7 8.5h10V20a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM8 4.5h8v4H8zM9.5 12h5v4.5h-5z"/>',
  fish: '<path d="M3.5 12c3-4.5 8.5-6 13-1.5L20.5 7v10l-4-3.5c-4.5 4.5-10 3-13-1.5z"/><path d="M7.5 11.2v.1M11 9.2c1 1.7 1 3.9 0 5.6"/>',

  // -- Light --------------------------------------------------------------------
  flashlight: '<path d="M3.5 10h9l4-2.5v9L12.5 14h-9zM6.5 10v4M19 9l2-1M19.5 12H22M19 15l2 1"/>',
  battery: '<path d="M7.5 6h9v15h-9zM10 6V3.5h4V6M12 10v5M9.5 12.5h5"/>',
  lantern: '<path d="M8 9h8l1 9H7zM6.5 18h11v2.5h-11zM9.5 9V6.5h5V9M8.5 6.5c0-5 7-5 7 0"/><path d="M12 16c-1.8-1-1-3 0-4 1 1 1.8 3 0 4z"/>',
  oil: '<path d="M7 9h10v11.5H7zM9 5h6v4H9z"/><path d="M12 17.5c-2 0-2.5-2-1.2-3.5L12 12l1.2 2c1.3 1.5.8 3.5-1.2 3.5z"/>',
  torch: '<path d="m10 12 1 9h2l1-9zM9 12h6"/><path d="M12 10c-4-1.5-2-5 0-7 2 2 4 5.5 0 7z"/>',

  // -- Materials and tools --------------------------------------------------------
  planks: '<path d="m3.5 14 13-7 4 2-13 7zM3.5 14v3l4 2v-3M20.5 9v3l-13 7"/>',
  nails: '<path d="M6 4.5h4M8 4.5V20M14 7.5h4M16 7.5v13"/>',
  gear: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="6.5"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"/>',
  cloth: '<path d="M4 7c3-2 5 1 8 0s5-2 8 0v11c-3-2-5 1-8 0s-5 1-8 0zM4 11c3-2 5 1 8 0s5-2 8 0"/>',
  rope: '<ellipse cx="12" cy="8" rx="7.5" ry="3.5"/><path d="M4.5 8v7c0 2 3.5 3.5 7.5 3.5 1.5 0 3 0 4-.5l3 2M19.5 8v3.5c0 2-3.5 3.5-7.5 3.5s-7.5-1.5-7.5-3.5"/>',
  can: '<path d="M5.5 7.5 8 5h7l3.5 3.5v12h-13zM8.5 11l7 6.5M15.5 11l-7 6.5M15 5l2.5-2 2 2"/>',
  wire: '<circle cx="11" cy="12" r="6.5"/><circle cx="11" cy="12" r="3.5"/><path d="M17.5 12c0 4 1 6 3.5 6.5"/>',
  circuit: '<path d="M6.5 6.5h11v11h-11zM10 10h4v4h-4zM9 6.5v-3M15 6.5v-3M9 20.5v-3M15 20.5v-3M6.5 9h-3M6.5 15h-3M20.5 9h-3M20.5 15h-3"/>',
  sack: '<path d="M8.5 7.5C5 11 4.5 14 4.5 17c0 2.5 2 3.5 7.5 3.5s7.5-1 7.5-3.5c0-3-.5-6-4-9.5zM8.5 7.5l-1-3.5c3 1 6 1 9 0l-1 3.5z"/>',
  candle: '<path d="M9 11h6v9.5H9zM12 11V9M7 20.5h10"/><path d="M12 9c-2-1.2-1.2-3.3 0-5 1.2 1.7 2 3.8 0 5z"/>',
  matches: '<path d="M5 10h14v10.5H5zM5 14h14M8.5 10V5.5M12 10V4M15.5 10V5.5"/>',
  toolbox: '<path d="M3.5 10h17v9.5h-17zM8.5 10V6.5h7V10M3.5 14h17M10.5 13v2.5h3V13"/>',
  picks: '<path d="M6 20V6c0-1.5 2-1.5 2.5-.5M12 20V4.5L14 6l-2 1.5M18 20V8c0-2-2-2-2-.5"/>',

  // -- Keys and story ----------------------------------------------------------------
  key: '<circle cx="8" cy="8" r="4"/><path d="m11 11 8.5 8.5M16 16l2.5-2.5M18.5 18.5l2-2"/>',
  fuse: '<path d="M7 7.5h10v9H7zM3 12h4M17 12h4M9 12c1-2 2-2 3 0s2 2 3 0"/>',
  valve: '<path d="M8 17V8a4 4 0 0 1 8 0v9zM8 17h8v2H8zM10 19v2.5M14 19v2.5M10.5 13.5 12 9l1.5 4.5"/>',
  fragment: '<path d="M5 6 15 4l4.5 6-3 3.5 1 5.5L9 20l-4.5-6z"/><path d="M11 17V9M11 13.5 8 11M11 13.5l3-2.5"/>',
  page: '<path d="M6 3.5h9L18.5 7v13.5H6zM15 3.5V7h3.5M9 11h6.5M9 14h6.5M9 17h4"/>',
  pin: '<path d="M12 4c4 2 6 5 5 9-1 3.5-3 5-5 7.5-2-2.5-4-4-5-7.5-1-4 1-7 5-9z"/><circle cx="12" cy="11" r="2"/><path d="M12 13v4"/>',
  letter: '<path d="M3.5 6h17v12.5h-17zM3.5 6.5 12 13l8.5-6.5"/><circle cx="12" cy="14.5" r="1.8"/>',
} as const;

export type IconName = keyof typeof ICON_SHAPES;

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

/** Creates an icon that takes the size and colour of its surroundings. */
export function icon(name: IconName, className = 'icon'): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', className);
  svg.innerHTML = ICON_SHAPES[name];
  return svg;
}
