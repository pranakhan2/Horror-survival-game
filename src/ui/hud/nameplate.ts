/** The name of whatever is under the cursor or a resting finger. */
import type { Stage } from '../../app/stage';
import { MONSTERS } from '../../content/monsters';
import type { Game } from '../../game/game';
import type { PickResult } from '../../render/api';
import { combatSummary } from '../../sim/gameplay';
import { findMonster, findSurvivor } from '../../sim/queries';
import { describeCombatant } from '../combat/turnOrder';
import { element } from '../dom';
import type { WorldLabel, WorldLabels } from '../widgets/worldLabels';
import { healthInWords, interactableName } from '../wording';

const CREATURE_LABEL_HEIGHT = 1.9;
const OBJECT_LABEL_HEIGHT = 0.9;

export class Nameplate {
  private label: WorldLabel | null = null;
  private shownText = '';

  constructor(private readonly game: Game, private readonly stage: Stage, private readonly labels: WorldLabels) {}

  /** Names what lies under a point of the scene, if it has a name. */
  showAt(x: number, y: number): void {
    const picked = this.stage.view.pick(x, y);
    const text = picked && this.nameOf(picked);
    if (!picked || !text) {
      this.hide();
      return;
    }
    if (text === this.shownText && this.label) {
      this.label.x = picked.tile.x + 0.5;
      this.label.y = picked.tile.y + 0.5;
      return;
    }
    this.hide();
    this.shownText = text;
    this.label = this.labels.add({
      element: element('div', { class: 'nameplate', text }), x: picked.tile.x + 0.5, y: picked.tile.y + 0.5,
      height: picked.type === 'entity' ? CREATURE_LABEL_HEIGHT : OBJECT_LABEL_HEIGHT,
    });
  }

  hide(): void {
    if (this.label) this.labels.remove(this.label);
    this.label = null;
    this.shownText = '';
  }

  private nameOf(picked: NonNullable<PickResult>): string {
    const { island, state, context } = this.game;
    if (picked.type === 'tile') return '';
    if (picked.type === 'interactable') return interactableName(island.interactables[picked.id]!);
    const [type, id] = picked.key.split(':');
    const fighter = combatSummary(context).find(({ ref }) => ref.type !== 'player' && ref.type === type && ref.id === Number(id));
    if (fighter) return `${fighter.name}: ${describeCombatant(fighter)}`;
    if (type === 'survivor') {
      const survivor = findSurvivor(state, Number(id));
      return survivor?.status === 'stranger' ? 'Someone' : survivor?.name ?? '';
    }
    const monster = findMonster(state, Number(id));
    if (!monster) return '';
    const { name, maxHealth } = MONSTERS[monster.kind];
    return monster.mood === 'dead' ? name : `${name}: ${healthInWords(monster.health / maxHealth)}`;
  }
}
