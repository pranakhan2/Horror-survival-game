/** Who the nephew is, and what the island is making of him: background, level and perks. */
import { BACKGROUNDS, PERKS, availablePerks, choosePerk, experienceProgress } from '../../sim/gameplay';
import type { PerkDef } from '../../content/defs';
import { element, fillWith } from '../dom';
import type { UiContext } from '../uiContext';
import { button, meter, sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';

const PERK_GROUPS: readonly { id: PerkDef['group']; label: string }[] = [
  { id: 'body', label: 'Body' }, { id: 'mind', label: 'Mind' }, { id: 'hands', label: 'Hands' },
];

export function createCharacterSheet(ui: UiContext): Sheet {
  const { context, state } = ui.game;
  const { player } = state;
  const body = element('div', { class: 'sheet__body scroll' });
  let considered: PerkDef | null = null;

  const draw = (): void => {
    const background = BACKGROUNDS[player.background];
    const { experience, neededForNextLevel: needed } = experienceProgress(state);
    fillWith(body,
      element('div', { class: 'stack' },
        element('section', { class: 'background-note' },
          element('h3', { text: background.name }), element('p', { class: 'prose', text: background.description }),
          element('p', { class: 'benefit', text: background.benefit })),
        element('section', { class: 'experience' },
          element('div', { class: 'section-heading' }, element('h3', { text: `Level ${player.level}` }),
            element('span', { class: 'count', text: needed === null ? 'As far as it goes' : `${Math.floor(experience)} of ${needed} to level ${player.level + 1}` })),
          meter(needed === null ? 1 : experience / needed, 'meter--experience'),
          element('p', { class: 'hint', text: 'You learn by finding places, reading what was left, and helping people.' })),
        player.unspentPerkPoints > 0 && drawChooser(),
        sectionHeading('What you have become good at'),
        player.perks.length === 0
          ? element('p', { class: 'hint', text: 'Nothing yet that you had not brought with you.' })
          : element('ul', { class: 'perks' }, ...player.perks.map((id) => element('li', { class: 'perk perk--owned' }, ...perkText(PERKS[id]))))));
  };

  const drawChooser = (): HTMLElement => {
    const offered = availablePerks(context).filter((option) => option.canChoose).map((option) => option.perk);
    return element('section', { class: 'perk-chooser' },
      sectionHeading(player.unspentPerkPoints > 1 ? `Choose ${player.unspentPerkPoints} talents` : 'Choose a talent'),
      ...PERK_GROUPS.map(({ id, label }) => {
        const perks = offered.filter((perk) => perk.group === id);
        return perks.length > 0 && element('div', { class: 'perk-group' },
          element('h4', { class: 'perk-group__name', text: label }),
          ...perks.map((perk) => {
            const isConsidered = considered?.id === perk.id;
            return element('div', { class: `perk${isConsidered ? ' is-selected' : ''}` },
              element('button', { class: 'perk__choice', attributes: { type: 'button', 'aria-pressed': String(isConsidered) }, onClick: () => { considered = perk; draw(); } }, ...perkText(perk)),
              isConsidered && button({ label: 'Take this', kind: 'primary', onPress: () => { if (ui.attempt(choosePerk(context, perk.id))) considered = null; draw(); } }));
          }));
      }));
  };

  draw();
  return { id: 'character', title: 'Yourself', className: 'sheet--side', body };
}

function perkText(perk: PerkDef): HTMLElement[] {
  return [
    element('span', { class: 'perk__name', text: perk.name }),
    element('span', { class: 'perk__description', text: perk.description }),
    element('span', { class: 'benefit', text: perk.benefit }),
  ];
}
