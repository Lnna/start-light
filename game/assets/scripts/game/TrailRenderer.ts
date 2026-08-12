import {
  _decorator,
  Color,
  Component,
  Graphics,
  Node,
  UIOpacity,
  UITransform,
} from 'cc';
import { hueTToRgb, speedToHueT } from '../core/SpeedColor';
import type { Stroke, StrokePoint, Vec2 } from '../core/types';

const { ccclass } = _decorator;

/** 残留层透明度（锚点 ~0.3，供 Task 10 再提亮） */
export const ACCUM_OPACITY = 0.3;

const LINE_CORE_PX = 5;
const LINE_GLOW_PX = 14;

/**
 * 亮带渲染：当前笔画跟手高亮；抬手 bake 到 Accum（~30% 透明度）。
 * `setDevelopProgress` 将历史笔从残留亮度插值到全亮。
 */
@ccclass('TrailRenderer')
export class TrailRenderer extends Component {
  private space: UITransform | null = null;
  private liveG: Graphics | null = null;
  private accumRoot: Node | null = null;
  private readonly livePoints: StrokePoint[] = [];
  private readonly baked: Node[] = [];

  bindSpace(space: UITransform): void {
    this.space = space;
  }

  onLoad(): void {
    this.ensureLayers();
  }

  /** 新笔画开始：清空跟手层 */
  beginLive(): void {
    this.ensureLayers();
    this.livePoints.length = 0;
    this.redrawLive();
  }

  /** 跟手追加采样点（归一化 0..1） */
  appendLive(pos: Vec2, timeMs: number): void {
    this.ensureLayers();
    let speed = 0;
    const last = this.livePoints[this.livePoints.length - 1];
    if (last) {
      const dt = Math.max(1, timeMs - last.timeMs) / 1000;
      const dist = Math.hypot(pos.x - last.position.x, pos.y - last.position.y);
      speed = dist / dt;
    }
    this.livePoints.push({ position: { ...pos }, timeMs, speed });
    this.redrawLive();
  }

  /** 抬手：清空跟手层，将完整 Stroke bake 到残留层 */
  bake(stroke: Stroke | null): void {
    this.ensureLayers();
    this.livePoints.length = 0;
    this.redrawLive();
    if (!stroke || stroke.points.length === 0) return;
    this.spawnBaked(stroke, ACCUM_OPACITY);
  }

  /** 取消当前跟手笔画（未形成有效 Stroke） */
  cancelLive(): void {
    this.livePoints.length = 0;
    this.redrawLive();
  }

  clear(): void {
    this.ensureLayers();
    this.livePoints.length = 0;
    this.redrawLive();
    for (const n of this.baked) n.destroy();
    this.baked.length = 0;
  }

  /**
   * 将第 strokeIndex 笔从残留亮度（ACCUM_OPACITY）插值到全亮（t∈[0,1]）。
   */
  setDevelopProgress(strokeIndex: number, t: number): void {
    const node = this.baked[strokeIndex];
    if (!node || !node.isValid) return;
    const op = node.getComponent(UIOpacity);
    if (!op) return;
    const clamped = Math.min(1, Math.max(0, t));
    const opacity = ACCUM_OPACITY + (1 - ACCUM_OPACITY) * clamped;
    op.opacity = Math.round(255 * opacity);
  }

  private ensureLayers(): void {
    if (!this.accumRoot) {
      this.accumRoot = this.getOrCreateChild(this.node, 'Accum');
      const ut =
        this.accumRoot.getComponent(UITransform) ?? this.accumRoot.addComponent(UITransform);
      const parentUt = this.node.getComponent(UITransform);
      if (parentUt) ut.setContentSize(parentUt.contentSize);
      ut.setAnchorPoint(0.5, 0.5);
    }
    if (!this.liveG) {
      const live = this.getOrCreateChild(this.node, 'Live');
      const ut = live.getComponent(UITransform) ?? live.addComponent(UITransform);
      const parentUt = this.node.getComponent(UITransform);
      if (parentUt) ut.setContentSize(parentUt.contentSize);
      ut.setAnchorPoint(0.5, 0.5);
      this.liveG = live.getComponent(Graphics) ?? live.addComponent(Graphics);
    }
  }

  private redrawLive(): void {
    if (!this.liveG) return;
    this.liveG.clear();
    if (this.livePoints.length === 0) return;
    const avg =
      this.livePoints.reduce((s, p) => s + p.speed, 0) / this.livePoints.length;
    const rgb = hueTToRgb(speedToHueT(avg));
    this.drawRibbon(this.liveG, this.livePoints, rgb, 1);
  }

  private spawnBaked(stroke: Stroke, opacity: number): void {
    if (!this.accumRoot) return;
    const n = new Node(`stroke_${stroke.id}`);
    this.accumRoot.addChild(n);
    const parentUt = this.node.getComponent(UITransform);
    const ut = n.addComponent(UITransform);
    if (parentUt) ut.setContentSize(parentUt.contentSize);
    ut.setAnchorPoint(0.5, 0.5);
    const op = n.addComponent(UIOpacity);
    op.opacity = Math.round(255 * opacity);
    const g = n.addComponent(Graphics);
    const rgb = hueTToRgb(stroke.hueT);
    this.drawRibbon(g, stroke.points, rgb, 1);
    this.baked.push(n);
  }

  private drawRibbon(
    g: Graphics,
    points: StrokePoint[],
    rgb: { r: number; g: number; b: number },
    alpha: number,
  ): void {
    if (points.length === 0) return;
    const toLocal = (p: Vec2) => this.toLocal(p);

    if (points.length === 1) {
      const c = toLocal(points[0].position);
      g.fillColor = this.rgba(rgb, alpha * 0.9);
      g.circle(c.x, c.y, LINE_CORE_PX * 0.6);
      g.fill();
      return;
    }

    // soft glow
    g.lineWidth = LINE_GLOW_PX;
    g.strokeColor = this.rgba(rgb, alpha * 0.28);
    this.strokePath(g, points, toLocal);
    g.stroke();

    // bright core
    g.lineWidth = LINE_CORE_PX;
    g.strokeColor = this.rgba(rgb, alpha);
    this.strokePath(g, points, toLocal);
    g.stroke();
  }

  private strokePath(
    g: Graphics,
    points: StrokePoint[],
    toLocal: (p: Vec2) => { x: number; y: number },
  ): void {
    const first = toLocal(points[0].position);
    g.moveTo(first.x, first.y);
    for (let i = 1; i < points.length; i++) {
      const p = toLocal(points[i].position);
      g.lineTo(p.x, p.y);
    }
  }

  private toLocal(p: Vec2): { x: number; y: number } {
    const ut =
      this.space ??
      this.node.getComponent(UITransform) ??
      this.node.parent?.getComponent(UITransform);
    const w = ut?.contentSize.width ?? 960;
    const h = ut?.contentSize.height ?? 640;
    const ax = ut?.anchorPoint.x ?? 0.5;
    const ay = ut?.anchorPoint.y ?? 0.5;
    return { x: p.x * w - w * ax, y: p.y * h - h * ay };
  }

  private rgba(rgb: { r: number; g: number; b: number }, a: number): Color {
    return new Color(
      Math.round(rgb.r * 255),
      Math.round(rgb.g * 255),
      Math.round(rgb.b * 255),
      Math.round(Math.min(1, Math.max(0, a)) * 255),
    );
  }

  private getOrCreateChild(parent: Node, name: string): Node {
    const existing = parent.getChildByName(name);
    if (existing) return existing;
    const n = new Node(name);
    parent.addChild(n);
    return n;
  }
}
