import type { ICapture } from './ICapture';
import type { IAudio } from './IAudio';
import type { IStorage } from './IStorage';
import { H5Capture } from './h5/H5Capture';
import { H5Audio } from './h5/H5Audio';
import { H5Storage } from './h5/H5Storage';

let storage: IStorage | null = null;
let audio: IAudio | null = null;
let capture: ICapture | null = null;

function requireInit<T>(value: T | null, name: string): T {
  if (value === null) {
    throw new Error(`Platform.${name} is not initialized; call Platform.initH5() first`);
  }
  return value;
}

export const Platform = {
  initH5(): void {
    storage = new H5Storage();
    audio = new H5Audio();
    capture = new H5Capture();
  },

  get storage(): IStorage {
    return requireInit(storage, 'storage');
  },

  get audio(): IAudio {
    return requireInit(audio, 'audio');
  },

  get capture(): ICapture {
    return requireInit(capture, 'capture');
  },
};
