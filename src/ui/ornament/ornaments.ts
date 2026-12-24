/**
 * The interface's ornaments, ready to be placed: limbs round the corners of panels and
 * buttons, a coil under the vital signs, eyes, runes and cracks. All are decoration:
 * hidden from screen readers, deaf to touch, and coloured in src/ui/styles/ornament.css.
 */
import { elderSignPath, runeRowPath } from './signs';
import { type Point, coil, tentacle } from './tentacle';

function ornament(name: string, viewBox: string, markup: string): SVGSVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('class', `ornament-art ornament-art--${name}`);
  node.setAttribute('viewBox', viewBox);
  node.setAttribute('aria-hidden', 'true');
  node.innerHTML = markup;
  return node;
}

/** Comes over the top edge near a corner, runs along it, and hooks down round the side. Drawn for the top left. */
const CORNER_LIMB = tentacle({
  spine: [[196, 4], [160, 15], [126, 10], [92, 19], [58, 13], [31, 19], [17, 38], [19, 66], [13, 92], ...coil([24, 112], { radius: 14, turn: 0.52 }, { radius: 3, turn: -0.7 })],
  width: 17, suckerSide: -1, still: 0.55, rootTaper: 0.3,
});
/** A thinner one that crosses it. */
const CORNER_SECOND = tentacle({
  spine: [[4, 150], [15, 122], [8, 92], [20, 60], [12, 32], [28, 12], [54, 22], [78, 12], ...coil([98, 20], { radius: 11, turn: 0.55 }, { radius: 2.5, turn: 1.5 })],
  width: 9, suckerSide: 1, still: 0.6, rootTaper: 0.25,
});

export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

/** Limbs wrapped round a panel's corner. The stylesheet mirrors them into place. */
export function cornerLimbs(corner: Corner): SVGSVGElement {
  return ornament(`corner ornament-art--${corner}`, '0 0 200 160', corner.startsWith('top') ? CORNER_LIMB + CORNER_SECOND : CORNER_LIMB);
}

/** For what keeps the player safe: an Elder Sign at the corner, within two ruled lines. */
export function cornerSign(corner: Corner): SVGSVGElement {
  return ornament(`corner-sign ornament-art--${corner}`, '0 0 60 60',
    `<path class="ornament-art__plate" d="M4 4h40L4 44z"/><path class="ornament-art__line" d="M4 56V4h52M9 40V9h31"/><path class="ornament-art__sign" d="${elderSignPath(18, 28, 18)}"/>`);
}

/** A line of runes, for the edge of safe panels. */
export function runeRow(): SVGSVGElement {
  const node = ornament('runes', '0 0 640 16', `<path class="ornament-art__sign" d="${runeRowPath(32, 20, 11)}"/>`);
  node.setAttribute('preserveAspectRatio', 'xMinYMid slice');
  return node;
}

/** Two limbs reaching for each other across a page, between a title and what follows. */
export function divider(): SVGSVGElement {
  const reach: Point[] = [[2, 14], [26, 8], [50, 15], [74, 9], ...coil([92, 13], { radius: 8, turn: 0.6 }, { radius: 1.5, turn: 1.6 })];
  const limb = tentacle({ spine: reach, width: 7, still: 0.5, rootTaper: 0.3 });
  return ornament('divider', '0 0 240 26', `${limb}<g transform="matrix(-1 0 0 1 240 0)">${limb}</g><path class="ornament-art__sign" d="${elderSignPath(120, 23, 20)}"/>`);
}

/** A small limb that has taken hold of a button. */
export function grip(): SVGSVGElement {
  return ornament('grip', '0 0 60 40',
    tentacle({ spine: [[0, 33], [14, 37], [30, 34], [44, 36], [54, 27], [52, 14], ...coil([46, 11], { radius: 6, turn: 0 }, { radius: 1.5, turn: -0.9 })], width: 8.5, suckerSide: -1, still: 0.55, rootTaper: 0.3 }));
}

/** The coil that holds the health and sanity bars. */
export function cradle(): SVGSVGElement {
  return ornament('cradle', '0 0 260 96',
    tentacle({ spine: [[-6, 20], [6, 44], [6, 68], [24, 84], [62, 81], [104, 88], [150, 82], [194, 88], [226, 80], [240, 62], ...coil([232, 56], { radius: 9, turn: 0.05 }, { radius: 2, turn: -0.95 })], width: 16, suckerSide: -1, still: 0.68, rootTaper: 0.12 }));
}

/** The ring round an enemy's token in the order of turns. */
export function limbRing(): SVGSVGElement {
  return ornament('ring', '0 0 64 64', tentacle({ spine: coil([32, 32], { radius: 27, turn: 0.1 }, { radius: 25, turn: 1.12 }, 16), width: 10, suckerSide: 1, still: 0.75, rootTaper: 0.25 }));
}

/** The gold ring round a friend's token, with an Elder Sign struck at its foot. */
export function coinRing(): SVGSVGElement {
  return ornament('coin', '0 0 64 64',
    `<circle class="ornament-art__line" cx="32" cy="32" r="29"/><circle class="ornament-art__milling" cx="32" cy="32" r="26"/><circle class="ornament-art__seal" cx="32" cy="58" r="7"/><path class="ornament-art__sign" d="${elderSignPath(32, 62.5, 9)}"/>`);
}

/**
 * An eye. The stylesheet opens its lids by `--lid` (0 shut, 1 wide) and narrows its
 * pupil by `--pupil` (0 a slit, 1 round).
 */
export function eye(): SVGSVGElement {
  return ornament('eye', '0 0 40 24',
    '<g class="eye__opening"><path class="eye__white" d="M2 12C10 1 30 1 38 12 30 23 10 23 2 12z"/><circle class="eye__iris" cx="20" cy="12" r="7.6"/>'
    + '<ellipse class="eye__pupil" cx="20" cy="12" rx="4.4" ry="6.4"/></g><path class="eye__lid" d="M2 12C10 1 30 1 38 12"/><path class="eye__lid eye__lid--lower" d="M2 12c8 11 28 11 36 0"/>');
}

/** Hairline cracks along the edge of a panel, let in when sanity is nearly gone. */
export function cracks(): SVGSVGElement {
  const node = ornament('cracks', '0 0 100 100',
    '<path d="M100 18 93 21 90 19 84 25 86 29 78 32M90 19 91 13 87 9M84 25 79 23M0 63 6 61 9 65 16 64 19 69 27 68M9 65 8 71 12 76M16 64 19 59M62 100 60 94 64 90 61 84 65 80M64 90 70 88M34 0 36 5 33 8 37 13M33 8 28 9"/>');
  node.setAttribute('preserveAspectRatio', 'none');
  return node;
}

/** Weed-dark limbs that grow in from the corners of the screen as the mind gives way. */
export function screenTendrils(): HTMLElement {
  const limbs = tentacle({ spine: [[-10, 330], [50, 300], [66, 236], [38, 176], [74, 120], [128, 96], [150, 48], ...coil([172, 40], { radius: 22, turn: 0.45 }, { radius: 4, turn: 1.4 })], width: 44, still: 0.5 })
    + tentacle({ spine: [[-10, 190], [34, 150], [30, 92], [70, 52], [130, 44], [186, 14], [240, 22], ...coil([262, 34], { radius: 18, turn: 0.8 }, { radius: 3, turn: 1.7 })], width: 34, suckerSide: -1, still: 0.55 })
    + tentacle({ spine: [[60, -10], [96, 26], [160, 20], [214, 42], [276, 26], [330, 46], ...coil([352, 40], { radius: 15, turn: 0.3 }, { radius: 3, turn: -0.7 })], width: 24, still: 0.6 });
  const container = document.createElement('div');
  container.className = 'tendrils';
  for (const corner of ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const) container.append(ornament(`tendril ornament-art--${corner}`, '0 0 380 340', limbs));
  return container;
}
