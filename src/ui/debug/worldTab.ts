/** Debug: monsters, fights, locks and the house. */
import { MONSTER_KINDS, type MonsterKind } from '../../content/ids';
import { MONSTERS } from '../../content/monsters';
import { element } from '../dom';
import { segmentedChoice } from '../widgets/button';
import { type DebugTab, buttonRow, dropDown, group, toolButtons } from './debugControls';

const DISTANCES = ['3', '8', '15'] as const;
const NEARBY_TILES = 20;

/** Kept between visits to the tab, so that the same monster can be called again. */
let kind: MonsterKind = 'fogwalker';
let spawnDistance: (typeof DISTANCES)[number] = '8';

export const worldTab: DebugTab = (ui, redraw) => {
  const { port } = ui.debug;
  const tool = toolButtons(ui, redraw);
  return element('div', { class: 'stack debug__tab' },
    group('Monsters',
      dropDown('Monster', MONSTER_KINDS.map((id) => ({ id, label: MONSTERS[id].name })), kind, (chosen) => { kind = chosen; }),
      segmentedChoice(DISTANCES.map((id) => ({ id, label: `${id} tiles away` })), spawnDistance, (chosen) => { spawnDistance = chosen; redraw(); }),
      buttonRow(tool('Put it here', () => port.spawnMonster(kind, Number(spawnDistance))), tool(`Kill all within ${NEARBY_TILES}`, () => port.killNearbyMonsters(NEARBY_TILES)))),
    group('The fight',
      ui.game.state.combat
        ? buttonRow(tool('Win', () => port.endCombat('victory')), tool('Flee', () => port.endCombat('fled')), tool('Lose', () => port.endCombat('defeat')))
        : element('p', { class: 'hint', text: 'There is no fight just now.' })),
    group('The island and the house',
      buttonRow(tool('Unlock everything', () => port.unlockAll()), tool('Build everything', () => port.story.buildAll()), tool('Fill the stash', () => port.story.fillStash()))));
};
