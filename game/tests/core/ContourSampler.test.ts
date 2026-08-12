import { describe, it, expect } from 'vitest';
import { sampleContour } from '../../assets/scripts/core/ContourSampler';
import type { ContourDef } from '../../assets/scripts/core/types';

const square: ContourDef = {
  id: 'square',
  displayName: '方',
  path: [
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.8, y: 0.8 },
    { x: 0.2, y: 0.8 },
    { x: 0.2, y: 0.2 },
  ],
  targetCount: 36,
};

describe('sampleContour', () => {
  it('returns exact targetCount', () => {
    const dust = sampleContour(square, 1);
    expect(dust.length).toBe(36);
  });

  it('marks all uncollected with unique ids', () => {
    const dust = sampleContour(square, 1);
    expect(dust.every((d) => !d.collected)).toBe(true);
    expect(new Set(dust.map((d) => d.id)).size).toBe(36);
  });

  it('keeps points near the path bbox', () => {
    const dust = sampleContour(square, 1);
    for (const d of dust) {
      expect(d.position.x).toBeGreaterThanOrEqual(0.15);
      expect(d.position.x).toBeLessThanOrEqual(0.85);
      expect(d.position.y).toBeGreaterThanOrEqual(0.15);
      expect(d.position.y).toBeLessThanOrEqual(0.85);
    }
  });
});