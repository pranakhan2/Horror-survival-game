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
    // The outer element is placed in the scene; the inner one does the drifting.
    const node = element('div', {}, element('span', { class: `floating floating--${kind}`, text }));
    labels.add({ element: node, x, y, height }, FLOATING_MILLISECONDS);
  };
  return game.events.on('attackResolved', (attack) => {
    const attacker = moverOf(game.state, attack.attacker);
    const target = moverOf(game.state, attack.target);
    if (attacker && FIREARM_NAMES.has(attack.attackName)) stage.view.playEffect('gunshot', attacker.tile);
    if (!target) return;
    stage.view.playEffect(attack.hit ? 'hit' : 'miss', target.tile);
    const side = attack.target.type === 'monster' ? 'theirs' : 'ours';
    const { text, kind } = describeBlow(attack);
    if (text) float(target, text, `${kind} floating--${side}`, FLOATING_HEIGHT);
    if (attack.sanityDamage > 0) float(target, `−${Math.round(attack.sanityDamage)} sanity`, 'sanity', SANITY_HEIGHT);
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
