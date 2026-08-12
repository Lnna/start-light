/** 单位：归一化坐标距离 / 秒（与 StrokeRecorder 一致）；试玩可调（PRD Q-001） */
export const SPEED_WARM_MAX = 0.35;
export const SPEED_COLD_MIN = 1.8;

export function speedToHueT(speed: number): number {
  if (speed <= SPEED_WARM_MAX) return 0;
  if (speed >= SPEED_COLD_MIN) return 1;
  return (speed - SPEED_WARM_MAX) / (SPEED_COLD_MIN - SPEED_WARM_MAX);
}

/** hueT 0=暖金粉，1=冷蓝紫；返回 RGB 0..1 */
export function hueTToRgb(hueT: number): { r: number; g: number; b: number } {
  const t = Math.min(1, Math.max(0, hueT));
  const warm = { r: 1.0, g: 0.75, b: 0.85 };
  const cold = { r: 0.45, g: 0.55, b: 1.0 };
  return {
    r: warm.r + (cold.r - warm.r) * t,
    g: warm.g + (cold.g - warm.g) * t,
    b: warm.b + (cold.b - warm.b) * t,
  };
}