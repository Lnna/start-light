import { describe, it, expect } from 'vitest';
import { tryAdsorb } from '../../assets/scripts/core/Adsorption';
import type { Stardust } from '../../assets/scripts/core/types';

describe('tryAdsorb', () => {
  it('collects within radius once', () => {
    const dust: Stardust[] = [
      { id: 0, collected: false, position: { x: 0, y: 0 } },
      { id: 1, collected: false, position: { x: 1, y: 0 } },
    ];
    const first = tryAdsorb(dust, { x: 0.01, y: 0 }, 0.05);
    expect(first).toEqual([0]);
    expect(dust[0].collected).toBe(true);
    const second = tryAdsorb(dust, { x: 0.01, y: 0 }, 0.05);
    expect(second).toEqual([]);
  });

  it('misses when outside small radius', () => {
    const dust: Stardust[] = [
      { id: 0, collected: false, position: { x: 0, y: 0 } },
    ];
    expect(tryAdsorb(dust, { x: 0.2, y: 0 }, 0.05)).toEqual([]);
  });
});