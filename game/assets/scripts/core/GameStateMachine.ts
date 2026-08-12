import type { GamePhase } from './types';

export class GameStateMachine {
  private _phase: GamePhase = 'collecting';

  get phase(): GamePhase {
    return this._phase;
  }

  startCollecting(): void {
    this._phase = 'collecting';
  }

  notifyAllCollected(): void {
    this.assertPhase('collecting');
    this._phase = 'overflow';
  }

  notifyBreathDone(): void {
    this.assertPhase('overflow');
    this._phase = 'developing';
  }

  notifyDevelopDone(): void {
    this.assertPhase('developing');
    this._phase = 'complete';
  }

  restart(): void {
    this._phase = 'collecting';
  }

  private assertPhase(expected: GamePhase): void {
    if (this._phase !== expected) {
      throw new Error(`Illegal transition: expected ${expected}, got ${this._phase}`);
    }
  }
}
