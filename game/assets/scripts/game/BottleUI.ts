import { _decorator, Color, Component, Graphics, UIOpacity, UITransform } from 'cc';

const { ccclass } = _decorator;

const BOTTLE_W = 56;
const BOTTLE_H = 96;
const NECK_W = 22;
const NECK_H = 18;
const OUTLINE = new Color(160, 190, 230, 200);
const FILL = new Color(120, 180, 255, 180);
const GLOW = new Color(200, 230, 255, 90);

/**
 * 底部星瓶：按 progress 0..1 上涨液面；满溢时可短暂光晕。
 */
@ccclass('BottleUI')
export class BottleUI extends Component {
  private g: Graphics | null = null;
  private op: UIOpacity | null = null;
  private progress = 0;
  private overflowGlow = false;

  onLoad(): void {
    this.ensureGfx();
  }

  /** 绑定 progress（0..1），重绘瓶内液面 */
  setProgress(p: number): void {
    const next = Math.max(0, Math.min(1, p));
    const glow = next >= 1;
    if (next === this.progress && glow === this.overflowGlow) return;
    this.progress = next;
    this.overflowGlow = glow;
    this.redraw();
  }

  setVisible(visible: boolean): void {
    this.node.active = visible;
  }

  private ensureGfx(): void {
    let ut = this.node.getComponent(UITransform);
    if (!ut) ut = this.node.addComponent(UITransform);
    ut.setContentSize(BOTTLE_W + 24, BOTTLE_H + NECK_H + 24);
    ut.setAnchorPoint(0.5, 0);

    this.op = this.node.getComponent(UIOpacity) ?? this.node.addComponent(UIOpacity);
    this.op.opacity = 255;

    this.g = this.node.getComponent(Graphics) ?? this.node.addComponent(Graphics);
  }

  private redraw(): void {
    this.ensureGfx();
    const g = this.g!;
    g.clear();

    const bodyBottom = 4;
    const bodyTop = bodyBottom + BOTTLE_H;
    const cx = 0;
    const left = cx - BOTTLE_W * 0.5;
    const right = cx + BOTTLE_W * 0.5;

    if (this.overflowGlow) {
      g.fillColor = GLOW;
      g.ellipse(cx, bodyBottom + BOTTLE_H * 0.45, BOTTLE_W * 0.85, BOTTLE_H * 0.7);
      g.fill();
    }

    const fillH = BOTTLE_H * this.progress;
    if (fillH > 0.5) {
      g.fillColor = FILL;
      g.rect(left + 3, bodyBottom + 2, BOTTLE_W - 6, fillH - 2);
      g.fill();
    }

    g.strokeColor = OUTLINE;
    g.lineWidth = 2.5;
    g.moveTo(left, bodyTop);
    g.lineTo(left, bodyBottom + 8);
    g.quadraticCurveTo(left, bodyBottom, left + 8, bodyBottom);
    g.lineTo(right - 8, bodyBottom);
    g.quadraticCurveTo(right, bodyBottom, right, bodyBottom + 8);
    g.lineTo(right, bodyTop);
    g.stroke();

    const nLeft = cx - NECK_W * 0.5;
    const nRight = cx + NECK_W * 0.5;
    g.moveTo(nLeft, bodyTop);
    g.lineTo(nLeft, bodyTop + NECK_H);
    g.lineTo(nRight, bodyTop + NECK_H);
    g.lineTo(nRight, bodyTop);
    g.stroke();
  }
}
