import type { CaptureResult } from '../ICapture';
import type { ICapture } from '../ICapture';

function resolveCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;

  const byId = document.getElementById('GameCanvas');
  if (byId instanceof HTMLCanvasElement) return byId;

  const cocos = (globalThis as { cc?: { game?: { canvas?: HTMLCanvasElement } } }).cc;
  if (cocos?.game?.canvas instanceof HTMLCanvasElement) return cocos.game.canvas;

  const first = document.querySelector('canvas');
  return first instanceof HTMLCanvasElement ? first : null;
}

function triggerDownload(dataUrl: string, filename: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/**
 * H5 截屏保存：从游戏 canvas `toDataURL` 触发本地下载。
 * 无 canvas / toDataURL 失败时返回 `{ ok: false, reason }`。
 */
export class H5Capture implements ICapture {
  async saveScreenshot(): Promise<CaptureResult> {
    try {
      const canvas = resolveCanvas();
      if (!canvas) {
        return { ok: false, reason: 'canvas unavailable' };
      }
      if (typeof canvas.toDataURL !== 'function') {
        return { ok: false, reason: 'toDataURL unsupported' };
      }

      const dataUrl = canvas.toDataURL('image/png');
      if (!dataUrl || dataUrl === 'data:,' || dataUrl.length < 32) {
        return { ok: false, reason: 'empty capture' };
      }

      triggerDownload(dataUrl, `xinghe-shibei-${Date.now()}.png`);
      return { ok: true };
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      return { ok: false, reason: reason || 'capture failed' };
    }
  }
}
