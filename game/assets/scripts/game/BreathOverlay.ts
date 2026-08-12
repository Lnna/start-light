import { _decorator, Color, Component, Graphics, UIOpacity, UITransform } from 'cc';

const { ccclass } = _decorator;

/** 单次呼吸周期（秒） */
export const BREATH_PERIOD_SEC = 1.2;
/** 满溢呼吸次数（恰好 3 次） */
export const BREATH_COUNT = 3;

/**
 * 全屏明暗呼吸：正弦亮度，周期 1.2s × 3，结束后回调一次。
 */
@ccclass('BreathOverlay')
export class BreathOverlay extends Component {
  private g: Graphics | null = null;
  private op: UIOpacity | null = null;
  private playing = false;
  private elapsed = 0;
  private onDone: (() => void) | null = null;
  private breathLogged = 0;

  onLoad(): void {
    this.ensureGfx();
    this.node.active = false;
  }

  /**
   * 开始恰好 3 次呼吸；结束后调用 onDone（仅一次）。
   * 若已在播放则忽略。
   */
  play(onDone: () => void): void {
    if (this.playing) return;
    this.ensureGfx();
    this.playing = true;
    this.elapsed = 0;
    this.breathLogged = 0;
    this.onDone = onDone;
    this.node.active = true;
    if (this.op) this.op.opacity = 0;
    console.log('[BreathOverlay] start ×3 breaths');
  }

  /** 停止并隐藏（不触发 onDone） */
  reset(): void {
    this.playing = false;
    this.elapsed = 0;
    this.onDone = null;
    this.breathLogged = 0;
    this.node.active = false;
    if (this.op) this.op.opacity = 0;
  }

  update(dt: number): void {
    if (!this.playing) return;

    this.elapsed += dt;
    const total = BREATH_PERIOD_SEC * BREATH_COUNT;
    const t = Math.min(this.elapsed, total);

    // 0→1→0 每周期一次；(1 - cos) / 2
    const phase = (t / BREATH_PERIOD_SEC) * Math.PI * 2;
    const brightness = (1 - Math.cos(phase)) * 0.5;
    if (this.op) {
      this.op.opacity = Math.round(brightness * 140);
    }

    const completedBreaths = Math.min(BREATH_COUNT, Math.floor(t / BREATH_PERIOD_SEC + 1e-6));
    while (this.breathLogged < completedBreaths && this.breathLogged < BREATH_COUNT) {
      this.breathLogged += 1;
      console.log(`[BreathOverlay] breath ${this.breathLogged}/${BREATH_COUNT}`);
    }

    if (this.elapsed >= total) {
      this.playing = false;
      this.node.active = false;
      if (this.op) this.op.opacity = 0;
      const cb = this.onDone;
      this.onDone = null;
      console.log('[BreathOverlay] done → notifyBreathDone');
      cb?.();
    }
  }

  private ensureGfx(): void {
    const parentUt = this.node.parent?.getComponent(UITransform);
    const w = parentUt?.contentSize.width ?? 960;
    const h = parentUt?.contentSize.height ?? 640;

    let ut = this.node.getComponent(UITransform);
    if (!ut) ut = this.node.addComponent(UITransform);
    ut.setContentSize(w, h);
    ut.setAnchorPoint(0.5, 0.5);

    this.op = this.node.getComponent(UIOpacity) ?? this.node.addComponent(UIOpacity);
    this.g = this.node.getComponent(Graphics) ?? this.node.addComponent(Graphics);
    this.g.clear();
    this.g.fillColor = new Color(255, 255, 255, 255);
    this.g.rect(-w * 0.5, -h * 0.5, w, h);
    this.g.fill();
  }
}
