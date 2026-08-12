import type { CaptureResult } from '../ICapture';
import type { ICapture } from '../ICapture';

/** Stub until Task 11/12 wires real screenshot capture. */
export class H5Capture implements ICapture {
  async saveScreenshot(): Promise<CaptureResult> {
    return { ok: true };
  }
}
