/** "How to play": every lesson, to look things up in at any time. */
import { element } from '../dom';
import { sectionHeading } from '../widgets/button';
import type { Sheet } from '../widgets/panelHost';
import { fightDiagram, screenDiagram } from './diagrams';
import { LESSON_GROUPS, type LessonGroup } from './lessonGroups';
import { LESSONS } from './lessons';

const DIAGRAMS: Partial<Record<LessonGroup, () => HTMLElement>> = { basics: screenDiagram, fighting: fightDiagram };

export function createHowToPlaySheet(): Sheet {
  const chapters = LESSON_GROUPS.map(({ id, title }) => element('section', { class: 'how-to__chapter' },
    sectionHeading(title), DIAGRAMS[id]?.(),
    element('dl', { class: 'how-to__lessons' }, ...LESSONS.filter((lesson) => lesson.group === id)
      .map((lesson) => element('div', {}, element('dt', { text: lesson.title }), element('dd', { text: lesson.text }))))));
  return { id: 'howToPlay', title: 'How to play', className: 'sheet--wide sheet--paper', body: element('div', { class: 'sheet__body scroll how-to' }, ...chapters) };
}
