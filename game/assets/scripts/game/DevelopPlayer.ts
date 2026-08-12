import { _decorator, Component } from 'cc';
import type { Stroke } from '../core/types';
import type { TrailRenderer } from './TrailRenderer';

const { ccclass } = _decorator;

/** 显影总时长上限（秒） */
export const DEVELOP_MAX_SEC = 10;
/** 单笔最短时长，避免瞬时闪过 */
const MIN_STROKE_SEC = 0.05;

/**
 * 显影播放：按笔画时间序将残留亮带 0.3→1.0，总时长 ≤10s。
 */
@ccclass('DevelopPlayer')
export class DevelopPlayer extends Component {
  private trail: TrailRenderer | null = null;
  private playing = false;
  private strokes: Stroke[] = [];
  private durations: number[] = [];
  private index = 0;
  private strokeElapsed = 0;
  private onDone: (() => void) | null = null;

  bind(trail: TrailRenderer | null): void {
    this.trail = trail;
  }

  /**
   * 按序提亮 strokes；结束后调用 onDone（仅一次）。
   * 已在播放则忽略。空数组立即完成。
   */
  play(strokes: Stroke[], onDone: () => void): void {
    if (this.playing) return;

    this.strokes = strokes.slice();
    this.onDone = onDone;
    this.index = 0;
    this.strokeElapsed = 0;
    this.durations = allocateDurations(this.strokes.length);

    if (this.strokes.length === 0) {
      console.log('[DevelopPlayer] no strokes → done');
      const cb = this.onDone;
      this.onDone = null;
      cb?.();
      return;
    }

    this.playing = true;
    this.trail?.setDevelopProgress(0, 0);
    const total = this.durations.reduce((s, d) => s + d, 0);
    console.log(
      `[DevelopPlayer] start ${this.strokes.length} strokes, ${total.toFixed(2)}s`,
    );
  }

  /** 停止（不触发 onDone） */
  reset(): void {
    this.playing = false;
    this.strokes = [];
    this.durations = [];
    this.index = 0;
    this.strokeElapsed = 0;
    this.onDone = null;
  }

  update(dt: number): void {
    if (!this.playing) return;

    this.strokeElapsed += dt;
    const dur = this.durations[this.index] ?? MIN_STROKE_SEC;
    const t = Math.min(1, this.strokeElapsed / Math.max(MIN_STROKE_SEC, dur));
    this.trail?.setDevelopProgress(this.index, t);

    if (this.strokeElapsed >= dur) {
      this.trail?.setDevelopProgress(this.index, 1);
      this.index += 1;
      this.strokeElapsed = 0;
      if (this.index >= this.strokes.length) {
        this.finish();
      } else {
        this.trail?.setDevelopProgress(this.index, 0);
      }
    }
  }

  private finish(): void {
    this.playing = false;
    const cb = this.onDone;
    this.onDone = null;
    console.log('[DevelopPlayer] done → notifyDevelopDone');
    cb?.();
  }
}

/** 均分总时长，总和恰好 DEVELOP_MAX_SEC */
export function allocateDurations(count: number): number[] {
  if (count <= 0) return [];
  const each = DEVELOP_MAX_SEC / count;
  return Array.from({ length: count }, () => each);
}
