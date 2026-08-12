export type CaptureResult =
  | { ok: true }
  | { ok: false; reason: string };

export interface ICapture {
  saveScreenshot(): Promise<CaptureResult>;
}
