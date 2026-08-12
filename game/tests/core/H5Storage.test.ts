import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { H5Storage } from '../../assets/scripts/platform/h5/H5Storage';

const STORAGE_KEY = 'xinghe-shibei';

function createMockLocalStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('H5Storage', () => {
  let mockStorage: ReturnType<typeof createMockLocalStorage>;
  let originalLocalStorage: Storage | undefined;

  beforeEach(() => {
    mockStorage = createMockLocalStorage();
    originalLocalStorage = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      value: mockStorage,
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    if (originalLocalStorage !== undefined) {
      Object.defineProperty(globalThis, 'localStorage', {
        value: originalLocalStorage,
        configurable: true,
        writable: true,
      });
    } else {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  });

  it('returns default settings with whiteNoise true when storage is empty', () => {
    const storage = new H5Storage();
    expect(storage.getSettings()).toEqual({ master: true, whiteNoise: true });
  });

  it('returns completed count 0 by default and persists updates', () => {
    const storage = new H5Storage();
    expect(storage.getCompletedCount()).toBe(0);

    storage.setCompletedCount(3);
    expect(storage.getCompletedCount()).toBe(3);

    const raw = mockStorage.getItem(STORAGE_KEY);
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!);
    expect(parsed.completedCount).toBe(3);

    const reloaded = new H5Storage();
    expect(reloaded.getCompletedCount()).toBe(3);
  });

  it('persists settings under xinghe-shibei key', () => {
    const storage = new H5Storage();
    storage.setSettings({ master: false, whiteNoise: false });
    expect(storage.getSettings()).toEqual({ master: false, whiteNoise: false });

    const reloaded = new H5Storage();
    expect(reloaded.getSettings()).toEqual({ master: false, whiteNoise: false });
  });
});
