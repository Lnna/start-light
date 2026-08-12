import { describe, it, expect } from 'vitest';
import { GameStateMachine } from '../../assets/scripts/core/GameStateMachine';

describe('GameStateMachine', () => {
  it('starts in collecting after startCollecting', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    expect(sm.phase).toBe('collecting');
  });

  it('collecting → overflow → developing → complete', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    sm.notifyAllCollected();
    expect(sm.phase).toBe('overflow');
    sm.notifyBreathDone();
    expect(sm.phase).toBe('developing');
    sm.notifyDevelopDone();
    expect(sm.phase).toBe('complete');
  });

  it('restart returns to collecting', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    sm.notifyAllCollected();
    sm.notifyBreathDone();
    sm.notifyDevelopDone();
    sm.restart();
    expect(sm.phase).toBe('collecting');
  });

  it('rejects illegal transition', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    expect(() => sm.notifyBreathDone()).toThrow();
  });
});
