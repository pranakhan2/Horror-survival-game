/** What the player sees of each blow: a flash at the tile, and a number that floats away. */
import type { Stage } from '../../app/stage';
import { ITEMS } from '../../content/items';
import { Game } from '../../game/game';
import type { GameEventMap } from '../../sim/events';
import { findMonster, findSurvivor } from '../../sim/queries';
import type { CombatantRef, GameState, Mover } from '../../sim/types';
import { element } from '../dom';
import type { WorldLabels } from '../widgets/worldLabels';

const FLOATING_MILLISECONDS = 1500;
/** Two blows can land at the same instant (a parting strike, say); the second number waits this long. */
const MILLISECONDS_BETWEEN_BLOWS = 420;
const FLOATING_HEIGHT = 1.7;
/** Sanity numbers start a little lower, so the two do not cover each other. */
const SANITY_HEIGHT = 1.2;

const FIREARM_NAMES: ReadonlySet<string> = new Set(
  Object.values(ITEMS).filter((item) => item.weapon?.style === 'firearm').map((item) => item.name),
);

/** Subscribes to every attack in a game. Returns a function that stops. */
export function showAttackFeedback(game: Game, stage: Stage, labels: WorldLabels): () => void {
  const float = (at: Mover, text: string, kind: string, height: number): void => {
    const { x, y } = Game.positionOf(at);
    labels.add({ content: element('span', { class: `floating floating--${kind}`, text }), x, y, height }, FLOATING_MILLISECONDS);
  };
  let nextBlowAt = 0;
  return game.events.on('attackResolved', (attack) => {
    const attacker = moverOf(game.state, attack.attacker);
    const target = moverOf(game.state, attack.target);
    if (attacker && FIREARM_NAMES.has(attack.attackName)) stage.view.playEffect('gunshot', attacker.tile);
    if (!target) return;
    stage.view.playEffect(attack.hit ? 'hit' : 'miss', target.tile);
    const side = attack.target.type === 'monster' ? 'theirs' : 'ours';
    const { text, kind } = describeBlow(attack);
    const now = performance.now();
    const showAt = Math.max(now, nextBlowAt);
    nextBlowAt = showAt + MILLISECONDS_BETWEEN_BLOWS;
    window.setTimeout(() => {
      if (text) float(target, text, `${kind} floating--${side}`, FLOATING_HEIGHT);
      if (attack.sanityDamage > 0) float(target, `−${Math.round(attack.sanityDamage)} sanity`, 'sanity', SANITY_HEIGHT);
    }, showAt - now);
  });
}

function describeBlow({ hit, damage, killed }: GameEventMap['attackResolved']): { text: string; kind: string } {
  if (!hit) return { text: 'miss', kind: 'miss' };
  if (damage > 0) return { text: `−${Math.round(damage)}`, kind: killed ? 'final' : 'damage' };
  return { text: '', kind: 'damage' };
}

function moverOf(state: GameState, ref: CombatantRef): Mover | undefined {
  if (ref.type === 'player') return state.player;
  return ref.type === 'monster' ? findMonster(state, ref.id) : findSurvivor(state, ref.id);
}
