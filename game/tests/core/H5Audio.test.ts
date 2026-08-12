import { describe, expect, it, vi } from 'vitest';
import { H5Audio, type CocosAudioSourceLike } from '../../assets/scripts/platform/h5/H5Audio';

function mockSource(): CocosAudioSourceLike & { play: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> } {
  return {
    loop: false,
    play: vi.fn(),
    stop: vi.fn(),
  };
}

describe('H5Audio', () => {
  it('plays ding only when master enabled', () => {
    const ding = mockSource();
    const sand = mockSource();
    const audio = new H5Audio({ dingSource: ding, sandSource: sand });

    audio.playDing();
    expect(ding.play).toHaveBeenCalledTimes(1);

    audio.setMasterEnabled(false);
    audio.playDing();
    expect(ding.play).toHaveBeenCalledTimes(1);
  });

  it('starts white noise by default path when master and whiteNoise on', () => {
    const ding = mockSource();
    const sand = mockSource();
    const audio = new H5Audio({ dingSource: ding, sandSource: sand });

    audio.startWhiteNoise();
    expect(sand.loop).toBe(true);
    expect(sand.play).toHaveBeenCalled();

    audio.setWhiteNoiseEnabled(false);
    expect(sand.stop).toHaveBeenCalled();

    audio.setWhiteNoiseEnabled(true);
    expect(sand.play.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('master off stops white noise', () => {
    const ding = mockSource();
    const sand = mockSource();
    const audio = new H5Audio({ dingSource: ding, sandSource: sand });
    audio.startWhiteNoise();
    audio.setMasterEnabled(false);
    expect(sand.stop).toHaveBeenCalled();
    audio.startWhiteNoise();
    // still muted
    expect(sand.play).toHaveBeenCalledTimes(1);
  });
});
