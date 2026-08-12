import { describe, it, expect } from 'vitest';
import { StrokeRecorder } from '../../assets/scripts/core/StrokeRecorder';
import { speedToHueT } from '../../assets/scripts/core/SpeedColor';

describe('StrokeRecorder', () => {
  it('begin/append/end produces one stroke with correct point count', () => {
    const rec = new StrokeRecorder();
    rec.begin();
    rec.append({ x: 0, y: 0 }, 0);
    rec.append({ x: 0.1, y: 0 }, 100);
    rec.append({ x: 0.2, y: 0 }, 200);
    const stroke = rec.end();
    expect(stroke).not.toBeNull();
    expect(stroke!.points).toHaveLength(3);
    expect(rec.strokes).toHaveLength(1);
    expect(rec.strokes[0].id).toBe(0);
  });

  it('sets hueT from average point speed at end', () => {
    const rec = new StrokeRecorder();
    rec.begin();
    rec.append({ x: 0, y: 0 }, 0);
    rec.append({ x: 1, y: 0 }, 1);
    const stroke = rec.end();
    expect(stroke).not.toBeNull();
    const avg =
      stroke!.points.reduce((s, p) => s + p.speed, 0) / stroke!.points.length;
    expect(stroke!.hueT).toBe(speedToHueT(avg));
  });

  it('clear resets strokes and ids', () => {
    const rec = new StrokeRecorder();
    rec.begin();
    rec.append({ x: 0, y: 0 }, 0);
    rec.end();
    rec.clear();
    expect(rec.strokes).toHaveLength(0);
    rec.begin();
    rec.append({ x: 0, y: 0 }, 0);
    const stroke = rec.end();
    expect(stroke!.id).toBe(0);
  });
});