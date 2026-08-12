import { GameStateMachine } from './GameStateMachine';
import { sampleContour } from './ContourSampler';
import { StrokeRecorder } from './StrokeRecorder';
import { tryAdsorb } from './Adsorption';
import type { ContourDef, Stardust, Vec2 } from './types';

export class RoundSession {
  readonly sm = new GameStateMachine();
  readonly recorder = new StrokeRecorder();
  private dust: Stardust[] = [];
  private _total = 0;

  get stardust(): Stardust[] {
    return this.dust;
  }
  get total(): number {
    return this._total;
  }
  get collected(): number {
    return this.dust.filter((d) => d.collected).length;
  }
  get progress(): number {
    return this._total === 0 ? 0 : this.collected / this._total;
  }

  start(def: ContourDef, seed = 1): void {
    this.recorder.clear();
    this.dust = sampleContour(def, seed);
    this._total = this.dust.length;
    this.sm.startCollecting();
  }

  onStrokePoint(pos: Vec2, radius: number): number[] {
    if (this.sm.phase !== 'collecting') return [];
    const hit = tryAdsorb(this.dust, pos, radius);
    if (this.collected >= this._total && this._total > 0) {
      this.sm.notifyAllCollected();
    }
    return hit;
  }
}
