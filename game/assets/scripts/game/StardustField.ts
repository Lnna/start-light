import {
  _decorator,
  Color,
  Component,
  Graphics,
  Node,
  UIOpacity,
  UITransform,
  Vec3,
} from 'cc';
import type { RoundSession } from '../core/RoundSession';
import type { Stardust } from '../core/types';

const { ccclass } = _decorator;

const DUST_RADIUS_PX = 3.5;
const DUST_COLOR = new Color(190, 220, 255, 230);

/**
 * 星尘场：按 RoundSession 生成/刷新闪烁点，collected 后隐藏。
 */
@ccclass('StardustField')
export class StardustField extends Component {
  private readonly nodes = new Map<number, Node>();
  private space: UITransform | null = null;
  private blinkT = 0;

  bindSpace(space: UITransform): void {
    this.space = space;
  }

  /** 与 session.stardust 同步：缺失则创建，已收集则隐藏 */
  syncFrom(session: RoundSession): void {
    const dust = session.stardust;
    const live = new Set<number>();

    for (const d of dust) {
      live.add(d.id);
      let n = this.nodes.get(d.id);
      if (!n) {
        n = this.spawn(d);
        this.nodes.set(d.id, n);
      }
      this.place(n, d);
      n.active = !d.collected;
    }

    for (const [id, n] of this.nodes) {
      if (!live.has(id)) {
        n.destroy();
        this.nodes.delete(id);
      }
    }
  }

  clear(): void {
    for (const n of this.nodes.values()) n.destroy();
    this.nodes.clear();
  }

  update(dt: number): void {
    this.blinkT += dt;
    const a = 160 + Math.floor((Math.sin(this.blinkT * 3.2) * 0.5 + 0.5) * 70);
    for (const n of this.nodes.values()) {
      if (!n.active) continue;
      const op = n.getComponent(UIOpacity);
      if (op) op.opacity = a;
    }
  }

  private spawn(d: Stardust): Node {
    const n = new Node(`dust_${d.id}`);
    this.node.addChild(n);
    n.addComponent(UITransform).setContentSize(DUST_RADIUS_PX * 2, DUST_RADIUS_PX * 2);
    n.addComponent(UIOpacity).opacity = 220;
    const g = n.addComponent(Graphics);
    g.fillColor = DUST_COLOR;
    g.circle(0, 0, DUST_RADIUS_PX);
    g.fill();
    this.place(n, d);
    return n;
  }

  private place(n: Node, d: Stardust): void {
    const ut = this.space ?? this.node.parent?.getComponent(UITransform) ?? this.node.getComponent(UITransform);
    const w = ut?.contentSize.width ?? 960;
    const h = ut?.contentSize.height ?? 640;
    const ax = ut?.anchorPoint.x ?? 0.5;
    const ay = ut?.anchorPoint.y ?? 0.5;
    n.setPosition(new Vec3(d.position.x * w - w * ax, d.position.y * h - h * ay, 0));
  }
}
