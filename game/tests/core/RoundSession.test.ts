import { describe, it, expect } from 'vitest';
import { RoundSession } from '../../assets/scripts/core/RoundSession';
import type { ContourDef } from '../../assets/scripts/core/types';

const square: ContourDef = {
  id: 'square',
  displayName: 'square',
  path: [
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.8, y: 0.8 },
    { x: 0.2, y: 0.8 },
    { x: 0.2, y: 0.2 },
  ],
  targetCount: 8,
};

describe('RoundSession', () => {
  it('starts with progress 0 after start', () => {
    const session = new RoundSession();
    session.start(square, 1);
    expect(session.progress).toBe(0);
    expect(session.collected).toBe(0);
    expect(session.total).toBe(8);
    expect(session.sm.phase).toBe('collecting');
  });

  it('transitions to overflow when all stardust collected', () => {
    const session = new RoundSession();
    session.start(square, 1);
    for (const d of session.stardust) {
      session.onStrokePoint(d.position, 0.05);
    }
    expect(session.collected).toBe(session.total);
    expect(session.progress).toBe(1);
    expect(session.sm.phase).toBe('overflow');
  });

  it('returns empty hits when not collecting', () => {
    const session = new RoundSession();
    session.start(square, 1);
    for (const d of session.stardust) {
      session.onStrokePoint(d.position, 0.05);
    }
    const hits = session.onStrokePoint({ x: 0.5, y: 0.5 }, 1);
    expect(hits).toEqual([]);
  });
});
