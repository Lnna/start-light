import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UIOpacity,
  UITransform,
  Vec3,
} from 'cc';

const { ccclass } = _decorator;

const TITLE_COLOR = new Color(190, 210, 230, 200);
const BTN_LABEL = new Color(170, 195, 220, 170);
const BTN_FILL = new Color(40, 55, 85, 70);
const BTN_STROKE = new Color(140, 170, 200, 90);
const TIP_OK = new Color(180, 210, 200, 220);
const TIP_FAIL = new Color(210, 170, 170, 220);

const TIP_DURATION_SEC = 1.6;

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/** 「第 N 幅 · YYYY.MM.DD」 */
export function formatPieceTitle(n: number, date = new Date()): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `第 ${n} 幅 · ${y}.${m}.${d}`;
}

/**
 * 完成态叠层：标题 + 弱对比「保存」「再来一幅」+ 非模态短提示。
 * 标题 N = 本地「完成幅数」（进入 complete / 展示本面板时已由 GameRoot 计入，与是否保存成功无关）。
 */
@ccclass('CompletePanel')
export class CompletePanel extends Component {
  private titleLabel: Label | null = null;
  private tipLabel: Label | null = null;
  private tipOp: UIOpacity | null = null;
  private tipTimer = 0;
  private onSave: (() => void) | null = null;
  private onReplay: (() => void) | null = null;
  private built = false;

  onLoad(): void {
    this.ensureUi();
    this.node.active = false;
  }

  /**
   * 展示完成态。pieceIndex 为本局已计入的完成幅数序号；保存按钮不负责再 +1。
   */
  show(pieceIndex: number, onSave: () => void, onReplay: () => void): void {
    this.ensureUi();
    this.onSave = onSave;
    this.onReplay = onReplay;
    if (this.titleLabel) {
      this.titleLabel.string = formatPieceTitle(pieceIndex);
    }
    this.clearTip();
    this.node.active = true;
  }

  hide(): void {
    this.node.active = false;
    this.onSave = null;
    this.onReplay = null;
    this.clearTip();
  }

  /** 非模态短提示（成功/失败） */
  showTip(text: string, fail = false): void {
    this.ensureUi();
    if (this.tipLabel) {
      this.tipLabel.string = text;
      this.tipLabel.color = fail ? TIP_FAIL : TIP_OK;
    }
    if (this.tipOp) this.tipOp.opacity = 255;
    this.tipTimer = TIP_DURATION_SEC;
  }

  update(dt: number): void {
    if (this.tipTimer <= 0) return;
    this.tipTimer -= dt;
    if (this.tipTimer <= 0) {
      this.clearTip();
      return;
    }
    if (this.tipOp && this.tipTimer < 0.45) {
      this.tipOp.opacity = Math.round((this.tipTimer / 0.45) * 255);
    }
  }

  private clearTip(): void {
    this.tipTimer = 0;
    if (this.tipLabel) this.tipLabel.string = '';
    if (this.tipOp) this.tipOp.opacity = 0;
  }

  private ensureUi(): void {
    if (this.built) return;
    this.built = true;

    const parentUt = this.node.parent?.getComponent(UITransform);
    const w = parentUt?.contentSize.width ?? 960;
    const h = parentUt?.contentSize.height ?? 640;

    let rootUt = this.node.getComponent(UITransform);
    if (!rootUt) rootUt = this.node.addComponent(UITransform);
    rootUt.setContentSize(w, h);
    rootUt.setAnchorPoint(0.5, 0.5);

    const titleNode = this.getOrCreateChild(this.node, 'Title');
    titleNode.setPosition(new Vec3(0, -h * 0.5 + 72, 0));
    this.titleLabel = this.ensureLabel(titleNode, 22, TITLE_COLOR);
    this.titleLabel.string = '';

    const tipNode = this.getOrCreateChild(this.node, 'Tip');
    tipNode.setPosition(new Vec3(0, -h * 0.5 + 118, 0));
    this.tipLabel = this.ensureLabel(tipNode, 18, TIP_OK);
    this.tipLabel.string = '';
    this.tipOp = tipNode.getComponent(UIOpacity) ?? tipNode.addComponent(UIOpacity);
    this.tipOp.opacity = 0;

    const btnY = -h * 0.5 + 36;
    this.makeButton('SaveBtn', '保存', new Vec3(-70, btnY, 0), () => this.onSave?.());
    this.makeButton('ReplayBtn', '再来一幅', new Vec3(70, btnY, 0), () => this.onReplay?.());
  }

  private makeButton(name: string, text: string, pos: Vec3, handler: () => void): void {
    const btn = this.getOrCreateChild(this.node, name);
    btn.setPosition(pos);

    let ut = btn.getComponent(UITransform);
    if (!ut) ut = btn.addComponent(UITransform);
    ut.setContentSize(120, 36);
    ut.setAnchorPoint(0.5, 0.5);

    const g = btn.getComponent(Graphics) ?? btn.addComponent(Graphics);
    g.clear();
    g.fillColor = BTN_FILL;
    g.roundRect(-58, -16, 116, 32, 6);
    g.fill();
    g.strokeColor = BTN_STROKE;
    g.lineWidth = 1.5;
    g.roundRect(-58, -16, 116, 32, 6);
    g.stroke();

    const labelNode = this.getOrCreateChild(btn, 'Label');
    labelNode.setPosition(Vec3.ZERO);
    const lab = this.ensureLabel(labelNode, 18, BTN_LABEL);
    lab.string = text;

    btn.off(Node.EventType.TOUCH_END);
    btn.on(Node.EventType.TOUCH_END, handler, this);
  }

  private ensureLabel(node: Node, fontSize: number, color: Color): Label {
    let ut = node.getComponent(UITransform);
    if (!ut) ut = node.addComponent(UITransform);
    ut.setContentSize(280, 40);
    ut.setAnchorPoint(0.5, 0.5);

    const lab = node.getComponent(Label) ?? node.addComponent(Label);
    lab.useSystemFont = true;
    lab.fontSize = fontSize;
    lab.lineHeight = fontSize + 4;
    lab.color = color;
    lab.horizontalAlign = Label.HorizontalAlign.CENTER;
    lab.verticalAlign = Label.VerticalAlign.CENTER;
    lab.overflow = Label.Overflow.NONE;
    return lab;
  }

  private getOrCreateChild(parent: Node, name: string): Node {
    const existing = parent.getChildByName(name);
    if (existing) return existing;
    const n = new Node(name);
    parent.addChild(n);
    return n;
  }
}
