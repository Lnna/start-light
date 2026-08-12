import type { IAudio } from '../IAudio';

/** Duck-type for Cocos `AudioSource` (play/stop/loop). */
export type CocosAudioSourceLike = {
  play: () => void;
  stop: () => void;
  loop: boolean;
};

export type H5AudioOptions = {
  dingUrl?: string;
  sandUrl?: string;
  dingSource?: CocosAudioSourceLike | null;
  sandSource?: CocosAudioSourceLike | null;
};

type AudioHandle = {
  play: () => void;
  stop: () => void;
  setLoop: (loop: boolean) => void;
};

const DEFAULT_DING_URL = 'assets/audio/ding.mp3';
const DEFAULT_SAND_URL = 'assets/audio/sand.mp3';

function noopHandle(): AudioHandle {
  return {
    play: () => {},
    stop: () => {},
    setLoop: () => {},
  };
}

function wrapHtmlAudio(el: HTMLAudioElement): AudioHandle {
  return {
    play: () => {
      try {
        el.currentTime = 0;
        const p = el.play();
        if (p && typeof (p as Promise<void>).catch === 'function') {
          void (p as Promise<void>).catch(() => {});
        }
      } catch {
        /* autoplay / missing asset */
      }
    },
    stop: () => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        /* ignore */
      }
    },
    setLoop: (loop: boolean) => {
      el.loop = loop;
    },
  };
}

function wrapCocosSource(src: CocosAudioSourceLike): AudioHandle {
  return {
    play: () => {
      try {
        src.stop();
        src.play();
      } catch {
        /* ignore */
      }
    },
    stop: () => {
      try {
        src.stop();
      } catch {
        /* ignore */
      }
    },
    setLoop: (loop: boolean) => {
      src.loop = loop;
    },
  };
}

function createHtmlAudio(url: string, loop: boolean): AudioHandle {
  if (typeof Audio === 'undefined') return noopHandle();
  try {
    const el = new Audio(url);
    el.preload = 'auto';
    el.loop = loop;
    return wrapHtmlAudio(el);
  } catch {
    return noopHandle();
  }
}

/**
 * H5 音频：默认 HTMLAudioElement；也可 `bindSources` 接入 Cocos AudioSource。
 * master 关：叮与白噪音皆静音；whiteNoise 关：仅停沙沙声。
 */
export class H5Audio implements IAudio {
  private masterEnabled = true;
  private whiteNoiseEnabled = true;
  private whiteNoisePlaying = false;
  private ding: AudioHandle;
  private sand: AudioHandle;

  constructor(options: H5AudioOptions = {}) {
    this.ding = options.dingSource
      ? wrapCocosSource(options.dingSource)
      : createHtmlAudio(options.dingUrl ?? DEFAULT_DING_URL, false);
    this.sand = options.sandSource
      ? wrapCocosSource(options.sandSource)
      : createHtmlAudio(options.sandUrl ?? DEFAULT_SAND_URL, true);
    this.sand.setLoop(true);
  }

  /** 运行时改绑 Cocos AudioSource（有值则替换对应轨）。 */
  bindSources(
    ding?: CocosAudioSourceLike | null,
    sand?: CocosAudioSourceLike | null,
  ): void {
    const wasPlaying = this.whiteNoisePlaying;
    if (wasPlaying) this.stopWhiteNoiseInternal();
    if (ding) this.ding = wrapCocosSource(ding);
    if (sand) {
      this.sand = wrapCocosSource(sand);
      this.sand.setLoop(true);
    }
    if (wasPlaying) this.startWhiteNoise();
  }

  setMasterEnabled(enabled: boolean): void {
    this.masterEnabled = enabled;
    if (!enabled) this.stopWhiteNoiseInternal();
    else if (this.whiteNoiseEnabled) this.startWhiteNoise();
  }

  setWhiteNoiseEnabled(enabled: boolean): void {
    this.whiteNoiseEnabled = enabled;
    if (!enabled) this.stopWhiteNoiseInternal();
    else if (this.masterEnabled) this.startWhiteNoise();
  }

  playDing(): void {
    if (!this.masterEnabled) return;
    this.ding.play();
  }

  startWhiteNoise(): void {
    if (!this.masterEnabled || !this.whiteNoiseEnabled) return;
    if (this.whiteNoisePlaying) return;
    this.sand.setLoop(true);
    this.sand.play();
    this.whiteNoisePlaying = true;
  }

  stopWhiteNoise(): void {
    this.stopWhiteNoiseInternal();
  }

  private stopWhiteNoiseInternal(): void {
    if (!this.whiteNoisePlaying) {
      this.sand.stop();
      return;
    }
    this.sand.stop();
    this.whiteNoisePlaying = false;
  }
}
