/** The name of whatever is under the cursor or a resting finger, and a word about its state where that matters. */
import type { Stage } from '../../app/stage';
import { MONSTERS } from '../../content/monsters';
import type { Game } from '../../game/game';
import type { PickResult } from '../../render/api';
import { combatSummary } from '../../sim/gameplay';
import { findMonster, findSurvivor } from '../../sim/queries';
import { type NameAndDetail, shutDoorInWords } from '../innerDoorWords';
import { describeCombatant } from '../combat/turnOrder';
import { element } from '../dom';
import type { WorldLabel, WorldLabels } from '../widgets/worldLabels';
import { sceneWaiting } from '../../sim/story';
import { WAITING_TO_TELL, healthInWords, interactableName, isLookedAt } from '../wording';

const CREATURE_LABEL_HEIGHT = 1.9;
const OBJECT_LABEL_HEIGHT = 0.9;
/** How long the name stays to be read once the finger that hid it has been lifted. */
const LINGER_MILLISECONDS = 2500;

export class Nameplate {
  private label: WorldLabel | null = null;
  private shownText = '';
  private lingerTimer = 0;

  constructor(private readonly game: Game, private readonly stage: Stage, private readonly labels: WorldLabels) {}

  /** Names what lies under a point of the scene, if it has a name. */
  showAt(x: number, y: number): void {
    const picked = this.stage.view.pick(x, y);
    const found = picked && this.describe(picked);
    const text = found ? `${found.name}\n${found.detail ?? ''}` : '';
    window.clearTimeout(this.lingerTimer);
    if (!picked || !found) {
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
      content: element('div', { class: 'nameplate' }, found.name, found.detail !== undefined && element('span', { class: 'nameplate__detail', text: found.detail })), x: picked.tile.x + 0.5, y: picked.tile.y + 0.5,
      height: picked.type === 'entity' ? CREATURE_LABEL_HEIGHT : OBJECT_LABEL_HEIGHT,
    });
  }

  /** Leaves the name up a moment longer. */
  hideSoon(): void {
    window.clearTimeout(this.lingerTimer);
    this.lingerTimer = window.setTimeout(() => this.hide(), LINGER_MILLISECONDS);
  }

  hide(): void {
    window.clearTimeout(this.lingerTimer);
    if (this.label) this.labels.remove(this.label);
    this.label = null;
    this.shownText = '';
  }

  private describe(picked: NonNullable<PickResult>): NameAndDetail | null {
    const { island, context } = this.game;
    if (picked.type === 'tile') return shutDoorInWords(context, picked.tile);
    if (picked.type === 'interactable') {
      const thing = island.interactables[picked.id]!;
      return { name: interactableName(thing), detail: isLookedAt(context, thing) ? 'Looked at' : undefined };
    }
    const name = this.nameOfCreature(picked);
    return name ? { name, detail: this.hasSomethingToTell(picked.key) ? WAITING_TO_TELL : undefined } : null;
  }

  /** Whether this is somebody the player knows, who would go on with their own story if he spoke to them. */
  private hasSomethingToTell(entityKey: string): boolean {
    const { state, context } = this.game;
    const [type, id] = entityKey.split(':');
    if (type !== 'survivor' || state.combat || findSurvivor(state, Number(id))?.status === 'stranger') return false;
    return sceneWaiting(context, Number(id))?.isTrusted === true;
  }

  private nameOfCreature(picked: Extract<PickResult, { type: 'entity' }>): string {
    const { state, context } = this.game;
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
