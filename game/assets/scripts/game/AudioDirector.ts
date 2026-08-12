import { _decorator, AudioSource, Component } from 'cc';
import type { GameSettings } from '../platform/IStorage';
import { Platform } from '../platform/Platform';
import { H5Audio } from '../platform/h5/H5Audio';

const { ccclass, property } = _decorator;

/**
 * 音频导演：启动恢复 settings（白噪音默认开）、吸附叮、设置变更下发 IAudio + IStorage。
 * 可选绑定 Cocos AudioSource；未绑定时 H5Audio 使用 HTMLAudioElement。
 */
@ccclass('AudioDirector')
export class AudioDirector extends Component {
  @property(AudioSource)
  dingSource: AudioSource | null = null;

  @property(AudioSource)
  sandSource: AudioSource | null = null;

  private ready = false;

  /** 在 Platform.initH5() 之后由 GameRoot 调用。 */
  bootstrap(): void {
    const audio = Platform.audio;
    if (audio instanceof H5Audio) {
      audio.bindSources(this.dingSource, this.sandSource);
    }
    const settings = Platform.storage.getSettings();
    this.applySettings(settings, false);
    this.ready = true;
    console.log(
      '[AudioDirector] bootstrap',
      `master=${settings.master}`,
      `whiteNoise=${settings.whiteNoise}`,
    );
  }

  /** 吸附命中：叮一声（受 master） */
  onAdsorbHit(): void {
    if (!this.ready) return;
    Platform.audio.playDing();
  }

  getSettings(): GameSettings {
    return Platform.storage.getSettings();
  }

  /**
   * 应用设置并可选持久化。
   * master∧whiteNoise → startWhiteNoise；否则 stop。
   */
  applySettings(settings: GameSettings, persist = true): void {
    const next: GameSettings = {
      master: !!settings.master,
      whiteNoise: !!settings.whiteNoise,
    };
    Platform.audio.setMasterEnabled(next.master);
    Platform.audio.setWhiteNoiseEnabled(next.whiteNoise);
    if (next.master && next.whiteNoise) {
      Platform.audio.startWhiteNoise();
    } else {
      Platform.audio.stopWhiteNoise();
    }
    if (persist) {
      Platform.storage.setSettings(next);
    }
  }
}
