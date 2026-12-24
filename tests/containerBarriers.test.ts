/** The hook that lets one system hold a container shut for another. */
import { describe, expect, it } from 'vitest';
import { containerBarredReason, registerContainerBarrier } from '../src/sim/containerBarriers';
import type { SimContext } from '../src/sim/context';

const NO_CONTEXT = {} as SimContext;
const BARRED_CONTAINER_ID = 987_654;

describe('container barriers', () => {
  it('reports the reason a registered rule gives, and nothing for other containers', () => {
    registerContainerBarrier((_context, interactableId) =>
      interactableId === BARRED_CONTAINER_ID ? 'The deck is out of reach.' : null);
    expect(containerBarredReason(NO_CONTEXT, BARRED_CONTAINER_ID)).toBe('The deck is out of reach.');
    expect(containerBarredReason(NO_CONTEXT, BARRED_CONTAINER_ID + 1)).toBeNull();
  });
});
