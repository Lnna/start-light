import { describe, it, expect } from 'vitest';
import { speedToHueT, SPEED_WARM_MAX, SPEED_COLD_MIN } from '../../assets/scripts/core/SpeedColor';

describe('speedToHueT', () => {
  it('maps low speed warmer (near 0) and high colder (near 1)', () => {
    expect(speedToHueT(0)).toBeLessThan(0.2);
    expect(speedToHueT(1000)).toBeGreaterThan(0.8);
  });

  it('uses brief speed thresholds at boundaries', () => {
    expect(SPEED_WARM_MAX).toBe(80);
    expect(SPEED_COLD_MIN).toBe(420);
    expect(speedToHueT(SPEED_WARM_MAX)).toBe(0);
    expect(speedToHueT(SPEED_COLD_MIN)).toBe(1);
  });
});