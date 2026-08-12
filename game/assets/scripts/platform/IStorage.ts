export interface GameSettings {
  master: boolean;
  whiteNoise: boolean;
}

export interface IStorage {
  getCompletedCount(): number;
  setCompletedCount(n: number): void;
  getSettings(): GameSettings;
  setSettings(settings: GameSettings): void;
}
