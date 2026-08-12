export type GamePhase = 'collecting' | 'overflow' | 'developing' | 'complete';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Stardust {
  id: number;
  position: Vec2;
  collected: boolean;
}

export interface StrokePoint {
  position: Vec2;
  timeMs: number;
  speed: number;
}

export interface Stroke {
  id: number;
  points: StrokePoint[];
  /** 0..1 暖→冷之外的色相参数，由 SpeedColor 写入 */
  hueT: number;
}

export interface ContourDef {
  id: string;
  displayName: string;
  /** 归一化路径点 0..1，采样前的折线 */
  path: Vec2[];
  targetCount: number; // 30..50
}
