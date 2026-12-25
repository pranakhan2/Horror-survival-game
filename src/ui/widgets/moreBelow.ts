/** Shows, at the foot of anything that scrolls, that there is more to be read below, and goes down to it when tapped. */
import { element, prefersReducedMotion, setShown } from '../dom';
import { button } from './button';

/** What may be left out of sight, in CSS pixels, without its being worth mentioning. */
const NEGLIGIBLE = 24;
/** How far down one tap goes, as a share of what can be seen at once. */
const SHARE_PER_TAP = 0.75;

/** Puts content into something that scrolls, with the cue after it. The content may change in size whenever it likes. */
export function fillWithCue(scroller: HTMLElement, content: HTMLElement): void {
  const goDown = (): void => scroller.scrollBy({ top: scroller.clientHeight * SHARE_PER_TAP, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  const cue = element('div', { class: 'more-below' }, button({ label: 'More below', icon: 'falling', kind: 'quiet', class: 'more-below__button', onPress: goDown }));
  const update = (): void => setShown(cue, scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop > NEGLIGIBLE);
  scroller.append(content, cue);
  scroller.addEventListener('scroll', update, { passive: true });
  const observer = new ResizeObserver(update);
  observer.observe(scroller);
  observer.observe(content);
}
