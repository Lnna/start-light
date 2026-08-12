import { _decorator, Component, EventTouch, Node, UITransform, Vec3 } from 'cc';
import type { RoundSession } from '../core/RoundSession';
import type { Vec2 } from '../core/types';
import type { TrailRenderer } from './TrailRenderer';

const { ccclass } = _decorator;

/**
 * 触控/鼠标划线：begin/move/end → StrokeRecorder，每点吸附判定。
 * 坐标映射到与星尘相同的 0..1 逻辑空间；同步驱动 TrailRenderer。
 */
@ccclass('InputStroke')
export class InputStroke extends Component {
  private session: RoundSession | null = null;
  private adsorbRadius = 0.035;
  private onHit: (() => void) | null = null;
  private trail: TrailRenderer | null = null;
  private stroking = false;
  private readonly _tmp = new Vec3();

  bind(
    session: RoundSession,
    adsorbRadius: number,
    onHit?: () => void,
    trail?: TrailRenderer | null,
  ): void {
    this.session = session;
    this.adsorbRadius = adsorbRadius;
    this.onHit = onHit ?? null;
    this.trail = trail ?? null;
  }

  onEnable(): void {
    this.node.on(Node.EventType.TOUCH_START, this.onBegin, this);
    this.node.on(Node.EventType.TOUCH_MOVE, this.onMove, this);
    this.node.on(Node.EventType.TOUCH_END, this.onEnd, this);
    this.node.on(Node.EventType.TOUCH_CANCEL, this.onEnd, this);
  }

  onDisable(): void {
    this.node.off(Node.EventType.TOUCH_START, this.onBegin, this);
    this.node.off(Node.EventType.TOUCH_MOVE, this.onMove, this);
    this.node.off(Node.EventType.TOUCH_END, this.onEnd, this);
    this.node.off(Node.EventType.TOUCH_CANCEL, this.onEnd, this);
  }

  private onBegin(event: EventTouch): void {
    if (!this.session || this.session.sm.phase !== 'collecting') return;
    this.stroking = true;
    this.session.recorder.begin();
    this.trail?.beginLive();
    this.sample(event);
  }

  private onMove(event: EventTouch): void {
    if (!this.stroking) return;
    this.sample(event);
  }

  private onEnd(_event: EventTouch): void {
    if (!this.stroking || !this.session) return;
    this.stroking = false;
    const stroke = this.session.recorder.end();
    if (stroke) this.trail?.bake(stroke);
    else this.trail?.cancelLive();
  }

  private sample(event: EventTouch): void {
    if (!this.session) return;
    const pos = this.toLogical(event);
    const timeMs = Date.now();
    this.session.recorder.append(pos, timeMs);
    this.trail?.appendLive(pos, timeMs);
    const hits = this.session.onStrokePoint(pos, this.adsorbRadius);
    if (hits.length > 0) this.onHit?.();
  }

  /** UI 触点 → 归一化 0..1（相对本节点 UITransform，左下为原点） */
  toLogical(event: EventTouch): Vec2 {
    const ut = this.node.getComponent(UITransform);
    if (!ut) return { x: 0.5, y: 0.5 };
    const ui = event.getUILocation();
    this._tmp.set(ui.x, ui.y, 0);
    const local = ut.convertToNodeSpaceAR(this._tmp);
    const w = ut.contentSize.width;
    const h = ut.contentSize.height;
    if (w <= 0 || h <= 0) return { x: 0.5, y: 0.5 };
    return {
      x: (local.x + w * ut.anchorPoint.x) / w,
      y: (local.y + h * ut.anchorPoint.y) / h,
    };
  }
}
