import type { IAudio } from '../IAudio';

/** Stub until Task 11/12 wires real audio. */
export class H5Audio implements IAudio {
  setMasterEnabled(_enabled: boolean): void {}

  setWhiteNoiseEnabled(_enabled: boolean): void {}

  playDing(): void {}

  startWhiteNoise(): void {}

  stopWhiteNoise(): void {}
}
