/**
 * Matches the decisions the story offers to the scene that led to them, so that a card can tell
 * what has happened and ask what to do about it in one place.
 *
 * The story announces a scene as an incident and offers its answers as choices; the two are
 * known to belong together by the first parts of their ids.
 */
import type { StoryChoice } from '../sim/story';

export interface DecisionScene {
  id: string;
  title: string;
  text: string;
}

/** Things that will not wait for ever. Once nothing can be answered, their card has nothing left to say. */
const PASSING_KINDS = ['encounter', 'guardian'];
/** What the story calls the moments of a puzzle: the last choice was taken, or the whole answer was wrong. The puzzle's own card tells of both. */
const PUZZLE_INCIDENTS = ['puzzle_step', 'puzzle_wrong'];
const PUZZLE = 'puzzle:';
/** Choices that end the game. */
const FINAL_CHOICES = ['perform_ritual', 'accept_fog', 'leave_with_residents', 'leave_alone'];

/** The start of the ids of the choices that answer a scene; empty for an incident that asks nothing. */
function answersTo(incidentId: string): readonly string[] {
  const [kind, name, step] = incidentId.split(':');
  if (PASSING_KINDS.includes(kind!) && name !== undefined) return [`${kind}:${name}:`];
  if (kind === 'examine' && step !== undefined) return [`examine:${step}:`, `${PUZZLE}${step}:`];
  return [];
}

export function isAskingScene(incidentId: string): boolean {
  return answersTo(incidentId).length > 0;
}

/** Whether a scene is gone once it can no longer be answered, rather than still being worth reading. */
export function isPassingScene(incidentId: string): boolean {
  return isAskingScene(incidentId) && PASSING_KINDS.includes(incidentId.split(':')[0]!);
}

/** Whether this only tells how a puzzle is going, which its card has said already. */
export function isPuzzleProgress(incidentId: string): boolean {
  return PUZZLE_INCIDENTS.includes(incidentId);
}

export function belongsTo(incidentId: string, choices: readonly StoryChoice[]): boolean {
  return choices.some(({ id }) => answersTo(incidentId).some((start) => id.startsWith(start)));
}

export function isFinalChoice(choiceId: string): boolean {
  return FINAL_CHOICES.includes(choiceId) || choiceId.startsWith('gate:');
}

/** Whether these are the steps of a puzzle, entered one at a time. */
export function isPuzzle(choices: readonly StoryChoice[]): boolean {
  return choices.length > 0 && choices.every(({ id }) => id.startsWith(PUZZLE));
}

/** Remembers the scenes last told, so that a decision put off can be shown again with its story, and which have been put to the player. */
export class StoryDecisions {
  private scenes: DecisionScene[] = [];
  private readonly offered = new Set<string>();

  /** Notes a scene that asks something. It may be put to the player even if the same choices were before. */
  remember(scene: DecisionScene, choices: readonly StoryChoice[]): void {
    this.scenes = [scene, ...this.scenes.filter(({ id }) => id !== scene.id)].slice(0, 4);
    this.offered.delete(signatureOf(choices));
  }

  sceneFor(choices: readonly StoryChoice[]): DecisionScene | null {
    return this.scenes.find(({ id }) => belongsTo(id, choices)) ?? null;
  }

  /** Whether these choices still have to be put to the player unasked. Asking counts as having done so. */
  takeOffer(choices: readonly StoryChoice[]): boolean {
    const signature = signatureOf(choices);
    if (choices.length === 0 || this.offered.has(signature)) return false;
    this.offered.add(signature);
    return true;
  }

  /** The player has put his hand on something: whatever it offers may be shown again. */
  forgetOffers(): void {
    this.offered.clear();
  }
}

function signatureOf(choices: readonly StoryChoice[]): string {
  return choices.map(({ id }) => id).join();
}
