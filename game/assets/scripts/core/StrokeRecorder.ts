import type { Stroke, StrokePoint, Vec2 } from './types';
import { speedToHueT } from './SpeedColor';

export class StrokeRecorder {
  private _strokes: Stroke[] = [];
  private current: StrokePoint[] | null = null;
  private nextId = 0;
  private last: StrokePoint | null = null;

  get strokes(): Stroke[] {
    return this._strokes;
  }

  clear(): void {
    this._strokes = [];
    this.current = null;
    this.last = null;
    this.nextId = 0;
  }

  begin(): void {
    this.current = [];
    this.last = null;
  }

  append(pos: Vec2, timeMs: number): void {
    if (!this.current) return;
    let speed = 0;
    if (this.last) {
      const dt = Math.max(1, timeMs - this.last.timeMs) / 1000;
      const dist = Math.hypot(pos.x - this.last.position.x, pos.y - this.last.position.y);
      speed = dist / dt;
    }
    const pt: StrokePoint = { position: { ...pos }, timeMs, speed };
    this.current.push(pt);
    this.last = pt;
  }

  end(): Stroke | null {
    if (!this.current || this.current.length === 0) {
      this.current = null;
      return null;
    }
    const avg =
      this.current.reduce((s, p) => s + p.speed, 0) / this.current.length;
    const stroke: Stroke = {
      id: this.nextId++,
      points: this.current,
      hueT: speedToHueT(avg),
    };
    this._strokes.push(stroke);
    this.current = null;
    this.last = null;
    return stroke;
  }
}