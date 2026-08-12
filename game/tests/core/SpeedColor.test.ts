import { describe, it, expect } from 'vitest';
import { speedToHueT, SPEED_WARM_MAX, SPEED_COLD_MIN } from '../../assets/scripts/core/SpeedColor';

describe('speedToHueT', () => {
  it('maps low speed warmer (near 0) and high colder (near 1)', () => {
    expect(speedToHueT(0)).toBeLessThan(0.2);
    expect(speedToHueT(3)).toBeGreaterThan(0.8);
  });

  it('uses brief speed thresholds at boundaries (normalized units/sec)', () => {
    expect(SPEED_WARM_MAX).toBe(0.35);
    expect(SPEED_COLD_MIN).toBe(1.8);
    expect(speedToHueT(SPEED_WARM_MAX)).toBe(0);
    expect(speedToHueT(SPEED_COLD_MIN)).toBe(1);
  });
});