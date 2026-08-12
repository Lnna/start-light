export interface IAudio {
  setMasterEnabled(enabled: boolean): void;
  setWhiteNoiseEnabled(enabled: boolean): void;
  playDing(): void;
  startWhiteNoise(): void;
  stopWhiteNoise(): void;
}
