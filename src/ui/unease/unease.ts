/**
 * The interface losing its hold on itself as the player loses his. Below half sanity the
 * limbs creep in and words slip; below a quarter the frames crack. Anything false is put
 * right within a blink, and the whole thing can be switched off in the settings.
 */
import type { SettingsStore } from '../../app/settings';
import { prefersReducedMotion, setVariable } from '../dom';
import { screenTendrils } from '../ornament/ornaments';

/** Shares of full sanity below which things start, and below which they turn bad. */
const UNEASY_BELOW = 0.5;
const UNRAVELLING_BELOW = 0.25;
const SLIP_MILLISECONDS = 210;
/** Seconds between slips: at first, and when sanity is gone. */
const LONGEST_WAIT = 26;
const SHORTEST_WAIT = 8;

/** What a word turns into, for an instant. */
const SLIPS: Readonly<Record<string, string>> = {
  Pack: 'Offerings', Map: 'The Deep', Journal: 'Hymnal', Yourself: 'We', Base: 'The Nest', Menu: 'Below', Health: 'Meat', Sanity: 'Tide',
};

/** How far gone things are: 0 at half sanity or more, 1 at none. */
export function dreadAt(sanityShare: number): number {
  return Math.min(1, Math.max(0, 1 - sanityShare / UNEASY_BELOW));
}

export class Unease {
  readonly element = screenTendrils();
  private secondsUntilSlip = LONGEST_WAIT;

  /** `root` holds the whole interface of a session. */
  constructor(private readonly root: HTMLElement, private readonly settings: SettingsStore) {}

  update(seconds: number, sanityShare: number): void {
    const isActive = this.settings.current.unsettlingEffects;
    const dread = isActive ? dreadAt(sanityShare) : 0;
    setVariable(this.root, '--dread', dread.toFixed(2));
    this.root.classList.toggle('is-uneasy', dread > 0);
    this.root.classList.toggle('is-unravelling', isActive && sanityShare < UNRAVELLING_BELOW);
    if (dread === 0) return;
    this.secondsUntilSlip -= seconds;
    if (this.secondsUntilSlip > 0) return;
    this.secondsUntilSlip = (LONGEST_WAIT + (SHORTEST_WAIT - LONGEST_WAIT) * dread) * (0.6 + Math.random() * 0.8);
    if (!prefersReducedMotion()) this.slip(Math.random() < 0.7);
  }

  private slip(isWord: boolean): void {
    const candidates = [...this.root.querySelectorAll(isWord ? '.navigation__label, .vital__label' : '.vital__number')];
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    const truth = chosen?.textContent;
    if (!chosen || !truth) return;
    const falsehood = isWord ? SLIPS[truth] : String(Math.max(0, Number(truth) + (Math.random() < 0.5 ? -1 : 1) * (7 + Math.floor(Math.random() * 40))));
    if (falsehood === undefined) return;
    chosen.textContent = falsehood;
    // A number may have moved on by itself in the meantime, and then is left alone.
    window.setTimeout(() => { if (chosen.textContent === falsehood) chosen.textContent = truth; }, SLIP_MILLISECONDS);
  }
}
