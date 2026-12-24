/**
 * Connects the interface's `StoryPort` to the story system. For now it hands back a
 * placeholder; the integrator replaces the body of `createStoryPort`.
 */
import { type StoryPort, createPlaceholderStoryPort } from '../ui/storyPort';
import type { Game } from './game';

export function createStoryPort(_game: Game): StoryPort {
  return createPlaceholderStoryPort();
}
