/** The chapters of "How to play", in order. */

export const LESSON_GROUPS = [
  { id: 'basics', title: 'Finding your way' }, { id: 'survival', title: 'Staying well' }, { id: 'house', title: 'The house' },
  { id: 'people', title: 'People and talents' }, { id: 'fighting', title: 'Fighting' }, { id: 'tactics', title: 'Fighting well' },
] as const;
export type LessonGroup = (typeof LESSON_GROUPS)[number]['id'];
