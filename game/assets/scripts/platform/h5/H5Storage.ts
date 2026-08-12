import type { GameSettings, IStorage } from '../IStorage';

export const STORAGE_KEY = 'xinghe-shibei';

const DEFAULT_SETTINGS: GameSettings = {
  master: true,
  whiteNoise: true,
};

interface PersistedState {
  completedCount?: number;
  settings?: Partial<GameSettings>;
}

function defaultState(): Required<PersistedState> {
  return {
    completedCount: 0,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function readState(): Required<PersistedState> {
  const defaults = defaultState();
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (!raw) {
      return defaults;
    }
    const parsed = JSON.parse(raw) as PersistedState;
    return {
      completedCount:
        typeof parsed.completedCount === 'number' && parsed.completedCount >= 0
          ? Math.floor(parsed.completedCount)
          : defaults.completedCount,
      settings: {
        master:
          typeof parsed.settings?.master === 'boolean'
            ? parsed.settings.master
            : defaults.settings.master,
        whiteNoise:
          typeof parsed.settings?.whiteNoise === 'boolean'
            ? parsed.settings.whiteNoise
            : defaults.settings.whiteNoise,
      },
    };
  } catch {
    return defaults;
  }
}

function writeState(state: Required<PersistedState>): void {
  const payload: PersistedState = {
    completedCount: state.completedCount,
    settings: { ...state.settings },
  };
  globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export class H5Storage implements IStorage {
  private state: Required<PersistedState>;

  constructor() {
    this.state = readState();
  }

  getCompletedCount(): number {
    return this.state.completedCount;
  }

  setCompletedCount(n: number): void {
    const count = Math.max(0, Math.floor(n));
    this.state = { ...this.state, completedCount: count };
    writeState(this.state);
  }

  getSettings(): GameSettings {
    return { ...this.state.settings };
  }

  setSettings(settings: GameSettings): void {
    this.state = {
      ...this.state,
      settings: {
        master: settings.master,
        whiteNoise: settings.whiteNoise,
      },
    };
    writeState(this.state);
  }
}
