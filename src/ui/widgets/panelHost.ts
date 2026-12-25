/**
 * Where panels appear. There are two layers: one SHEET at a time (pack, map,
 * journal...), which the player opens and closes at will, and above it CARDS
 * (a letter, an incident, a decision), which queue and are shown one by one.
 * Play is paused while either is up. Queued cards can be held back during a fight.
 */
import { element, prefersReducedMotion } from '../dom';
import { type Corner, cornerLimbs, cornerSign, cracks, runeRow } from '../ornament/ornaments';
import { button } from './button';

/** What a panel's frame is made of: signs where the player is safe, limbs where he is not. */
export type FrameOrnament = 'signs' | 'limbs';
const CORNERS: Record<FrameOrnament, readonly Corner[]> = {
  signs: ['top-left', 'top-right', 'bottom-left', 'bottom-right'], limbs: ['top-left', 'bottom-right'],
};

function frameArt(ornament: FrameOrnament): SVGSVGElement[] {
  return [...CORNERS[ornament].map(ornament === 'signs' ? cornerSign : cornerLimbs), cracks()];
}

export interface Sheet {
  /** Identifies the sheet, so its button can toggle it. */
  id: string;
  title: string;
  /** Extra class on the frame, which sets its size and place. */
  className?: string;
  /** Goes in the title row, between the title and the close button: usually tabs. */
  toolbar?: HTMLElement;
  body: HTMLElement;
  /** Limbs unless said otherwise. */
  ornament?: FrameOrnament;
  onClose?: () => void;
}

export interface Card {
  label: string;
  className?: string;
  content: HTMLElement;
  /** Limbs unless said otherwise. */
  ornament?: FrameOrnament;
  /** Whether Escape puts it away. */
  isDismissible: boolean;
  /** Whether a tap outside does too. Off for anything to be read, which a stray tap must not lose. */
  closesOnOutsideTap?: boolean;
  onClose?: () => void;
}

/** Builds a card when its turn comes; null when it is no longer wanted. */
export type CardFactory = (close: () => void) => Card | null;

interface QueuedCard {
  tag: string;
  create: CardFactory;
  /** Shown even while cards are being held back. */
  isUrgent: boolean;
  /** Kept back until the open sheet, a conversation say, is put away. */
  waitsForSheet: boolean;
}

const LEAVING_MILLISECONDS = 160;
/** A card or a sheet may appear under a finger already on its way down; taps don't count until this has passed. */
const SETTLING_MILLISECONDS = 350;

export class PanelHost {
  private readonly sheetLayer = element('div', { class: 'layer layer--sheet' });
  private readonly cardLayer = element('div', { class: 'layer layer--card' });
  private sheet: Sheet | null = null;
  private card: Card | null = null;
  private queue: QueuedCard[] = [];
  private isPumpScheduled = false;
  private areCardsHeld = false;

  constructor(root: HTMLElement) {
    root.append(this.sheetLayer, this.cardLayer);
  }

  /** Whether anything is open that should hold the game still. */
  get isPausing(): boolean {
    return this.sheet !== null || this.isShowingCard;
  }

  get isShowingCard(): boolean {
    return this.card !== null || this.queue.some((queued) => this.mayShow(queued));
  }

  get openSheetId(): string | null {
    return this.sheet?.id ?? null;
  }

  openSheet(sheet: Sheet): void {
    this.closeSheet();
    this.sheet = sheet;
    const frame = element('section', {
      class: `sheet ${sheet.className ?? ''}`.trim(), attributes: { role: 'dialog', 'aria-label': sheet.title, tabindex: '-1' },
    },
    element('header', { class: 'sheet__header' },
      element('h2', { class: 'sheet__title', text: sheet.title }), sheet.toolbar,
      button({ label: 'Close', icon: 'close', iconOnly: true, kind: 'quiet', class: 'sheet__close', onPress: () => this.closeSheet() })),
    sheet.ornament === 'signs' && runeRow(), sheet.body, ...frameArt(sheet.ornament ?? 'limbs'));
    // The tap that opened it may still be on its way, and must not count as one outside.
    const openedAt = performance.now();
    const closeIfMeant = (): void => { if (performance.now() - openedAt > SETTLING_MILLISECONDS) this.closeSheet(); };
    this.sheetLayer.append(element('div', { class: 'scrim', onClick: closeIfMeant }), frame);
    frame.focus({ preventScroll: true });
  }

  closeSheet(): void {
    const { sheet } = this;
    if (!sheet) return;
    this.sheet = null;
    letLeave(this.sheetLayer);
    sheet.onClose?.();
    this.schedulePump();
  }

  /** Opens the sheet, or closes it when it is the one already open. */
  toggleSheet(id: string, create: () => Sheet): void {
    if (this.sheet?.id === id) this.closeSheet();
    else this.openSheet(create());
  }

  /** Adds a card to the queue. `tag` lets a group of cards be withdrawn again. */
  queueCard(create: CardFactory, tag = '', waitsForSheet = false): void {
    this.queue.push({ tag, create, isUrgent: false, waitsForSheet });
    this.schedulePump();
  }

  /** Keeps queued cards waiting (during a fight), or lets them through again. */
  holdCards(areHeld: boolean): void {
    if (areHeld === this.areCardsHeld) return;
    this.areCardsHeld = areHeld;
    this.schedulePump();
  }

  /** Shows a card at once, ahead of any that are waiting or held back. */
  showCardNext(create: CardFactory, tag = ''): void {
    this.queue.unshift({ tag, create, isUrgent: true, waitsForSheet: false });
    this.schedulePump();
  }

  /** Removes waiting cards that carry a tag. */
  withdrawCards(tag: string): void {
    this.queue = this.queue.filter((queued) => queued.tag !== tag);
  }

  closeCard(): void {
    const { card } = this;
    if (!card) return;
    this.card = null;
    letLeave(this.cardLayer);
    card.onClose?.();
    this.schedulePump();
  }

  closeEverything(): void {
    this.queue = [];
    this.closeCard();
    this.closeSheet();
  }

  /** What Escape does: puts away the topmost thing that may be put away. Returns whether anything was open. */
  dismissTopmost(): boolean {
    if (this.card) {
      if (this.card.isDismissible) this.closeCard();
      return true;
    }
    if (!this.sheet) return false;
    this.closeSheet();
    return true;
  }

  destroy(): void {
    this.closeEverything();
    this.sheetLayer.remove();
    this.cardLayer.remove();
  }

  /** Cards wait until the events of the moment have all arrived, so an ending can withdraw what it replaces. */
  private schedulePump(): void {
    if (this.isPumpScheduled) return;
    this.isPumpScheduled = true;
    queueMicrotask(() => {
      this.isPumpScheduled = false;
      this.showNextCard();
    });
  }

  private mayShow(queued: QueuedCard): boolean {
    return queued.isUrgent || (!this.areCardsHeld && !(queued.waitsForSheet && this.sheet !== null));
  }

  private showNextCard(): void {
    while (!this.card) {
      const next = this.queue.findIndex((queued) => this.mayShow(queued));
      if (next < 0) return;
      const [queued] = this.queue.splice(next, 1);
      const card = queued!.create(() => this.closeCard());
      if (!card) continue;
      this.card = card;
      const frame = element('section', {
        class: `card ${card.className ?? ''}`.trim(), attributes: { role: 'dialog', 'aria-label': card.label, tabindex: '-1' },
      }, card.content, ...frameArt(card.ornament ?? 'limbs'));
      const scrim = element('div', { class: 'scrim scrim--dark', onClick: () => { if (card.closesOnOutsideTap) this.closeCard(); } });
      frame.inert = true;
      window.setTimeout(() => { frame.inert = false; frame.focus({ preventScroll: true }); }, SETTLING_MILLISECONDS);
      this.cardLayer.append(scrim, frame);
    }
  }
}

/** Fades out whatever a layer holds, without getting in the way of what comes next. */
function letLeave(layer: HTMLElement): void {
  for (const child of [...layer.children]) {
    if (prefersReducedMotion()) { child.remove(); continue; }
    child.classList.add('is-leaving');
    window.setTimeout(() => child.remove(), LEAVING_MILLISECONDS);
  }
}
