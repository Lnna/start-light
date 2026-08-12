import {
  _decorator,
  Color,
  Component,
  Graphics,
  Label,
  Node,
  UITransform,
  Vec3,
} from 'cc';
import type { AudioDirector } from './AudioDirector';

const { ccclass } = _decorator;

const ENTRY_COLOR = new Color(150, 170, 195, 120);
const LABEL_COLOR = new Color(180, 200, 220, 200);
const TOGGLE_ON = new Color(160, 195, 180, 200);
const TOGGLE_OFF = new Color(140, 150, 165, 160);
const MASK_FILL = new Color(8, 12, 28, 160);
const PANEL_FILL = new Color(20, 30, 50, 200);
const PANEL_STROKE = new Color(120, 150, 180, 80);

/**
 * 设置叠层：角落入口 + 半透明遮罩；「音效」「白噪音」开关，经 AudioDirector 写入 IStorage。
 */
@ccclass('SettingsPanel')
export class SettingsPanel extends Component {
  private director: AudioDirector | null = null;
  private overlay: Node | null = null;
  private masterLabel: Label | null = null;
  private whiteLabel: Label | null = null;
  private built = false;
  private open = false;

  onLoad(): void {
    this.ensureUi();
    this.setOverlayVisible(false);
  }

  bind(director: AudioDirector | null): void {
    this.director = director;
    this.refreshToggles();
  }

  isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.ensureUi();
    this.refreshToggles();
    this.setOverlayVisible(true);
  }

  hide(): void {
    this.setOverlayVisible(false);
  }

  private setOverlayVisible(visible: boolean): void {
    this.open = visible;
    if (this.overlay) this.overlay.active = visible;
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

    const entry = this.getOrCreateChild(this.node, 'Entry');
    entry.setPosition(new Vec3(w * 0.5 - 48, h * 0.5 - 28, 0));
    let entryUt = entry.getComponent(UITransform);
    if (!entryUt) entryUt = entry.addComponent(UITransform);
    entryUt.setContentSize(72, 36);
    entryUt.setAnchorPoint(0.5, 0.5);
    const entryLab = this.ensureLabel(entry, 16, ENTRY_COLOR);
    entryLab.string = '设置';
    entry.off(Node.EventType.TOUCH_END);
    entry.on(Node.EventType.TOUCH_END, () => this.show(), this);

    this.overlay = this.getOrCreateChild(this.node, 'Overlay');
    let ovUt = this.overlay.getComponent(UITransform);
    if (!ovUt) ovUt = this.overlay.addComponent(UITransform);
    ovUt.setContentSize(w, h);
    ovUt.setAnchorPoint(0.5, 0.5);

    const mask = this.getOrCreateChild(this.overlay, 'Mask');
    let maskUt = mask.getComponent(UITransform);
    if (!maskUt) maskUt = mask.addComponent(UITransform);
    maskUt.setContentSize(w, h);
    const maskG = mask.getComponent(Graphics) ?? mask.addComponent(Graphics);
    maskG.clear();
    maskG.fillColor = MASK_FILL;
    maskG.rect(-w * 0.5, -h * 0.5, w, h);
    maskG.fill();
    mask.off(Node.EventType.TOUCH_END);
    mask.on(Node.EventType.TOUCH_END, () => this.hide(), this);

    const panel = this.getOrCreateChild(this.overlay, 'Panel');
    panel.setPosition(Vec3.ZERO);
    let panelUt = panel.getComponent(UITransform);
    if (!panelUt) panelUt = panel.addComponent(UITransform);
    panelUt.setContentSize(260, 168);
    const panelG = panel.getComponent(Graphics) ?? panel.addComponent(Graphics);
    panelG.clear();
    panelG.fillColor = PANEL_FILL;
    panelG.roundRect(-130, -84, 260, 168, 10);
    panelG.fill();
    panelG.strokeColor = PANEL_STROKE;
    panelG.lineWidth = 1.5;
    panelG.roundRect(-130, -84, 260, 168, 10);
    panelG.stroke();
    // 阻止点穿到 mask
    panel.off(Node.EventType.TOUCH_END);
    panel.on(Node.EventType.TOUCH_END, () => {}, this);

    const titleNode = this.getOrCreateChild(panel, 'Title');
    titleNode.setPosition(new Vec3(0, 54, 0));
    const title = this.ensureLabel(titleNode, 20, LABEL_COLOR);
    title.string = '设置';

    this.masterLabel = this.makeToggleRow(panel, 'MasterRow', '音效', new Vec3(0, 12, 0), () => {
      this.toggle('master');
    });
    this.whiteLabel = this.makeToggleRow(panel, 'WhiteRow', '白噪音', new Vec3(0, -36, 0), () => {
      this.toggle('whiteNoise');
    });

    const closeBtn = this.getOrCreateChild(panel, 'Close');
    closeBtn.setPosition(new Vec3(0, -68, 0));
    let closeUt = closeBtn.getComponent(UITransform);
    if (!closeUt) closeUt = closeBtn.addComponent(UITransform);
    closeUt.setContentSize(100, 28);
    const closeLab = this.ensureLabel(closeBtn, 16, ENTRY_COLOR);
    closeLab.string = '关闭';
    closeBtn.off(Node.EventType.TOUCH_END);
    closeBtn.on(Node.EventType.TOUCH_END, () => this.hide(), this);
  }

  private makeToggleRow(
    parent: Node,
    name: string,
    label: string,
    pos: Vec3,
    onTap: () => void,
  ): Label {
    const row = this.getOrCreateChild(parent, name);
    row.setPosition(pos);
    let ut = row.getComponent(UITransform);
    if (!ut) ut = row.addComponent(UITransform);
    ut.setContentSize(220, 40);
    ut.setAnchorPoint(0.5, 0.5);

    const nameNode = this.getOrCreateChild(row, 'Name');
    nameNode.setPosition(new Vec3(-50, 0, 0));
    const nameLab = this.ensureLabel(nameNode, 18, LABEL_COLOR);
    nameLab.string = label;
    nameLab.horizontalAlign = Label.HorizontalAlign.LEFT;

    const stateNode = this.getOrCreateChild(row, 'State');
    stateNode.setPosition(new Vec3(70, 0, 0));
    const stateLab = this.ensureLabel(stateNode, 18, TOGGLE_ON);
    stateLab.string = '开';

    row.off(Node.EventType.TOUCH_END);
    row.on(Node.EventType.TOUCH_END, onTap, this);
    return stateLab;
  }

  private toggle(key: 'master' | 'whiteNoise'): void {
    if (!this.director) return;
    const cur = this.director.getSettings();
    const next = {
      master: key === 'master' ? !cur.master : cur.master,
      whiteNoise: key === 'whiteNoise' ? !cur.whiteNoise : cur.whiteNoise,
    };
    this.director.applySettings(next, true);
    this.refreshToggles();
    console.log('[SettingsPanel]', key, '→', next[key]);
  }

  private refreshToggles(): void {
    const s = this.director?.getSettings() ?? { master: true, whiteNoise: true };
    if (this.masterLabel) {
      this.masterLabel.string = s.master ? '开' : '关';
      this.masterLabel.color = s.master ? TOGGLE_ON : TOGGLE_OFF;
    }
    if (this.whiteLabel) {
      this.whiteLabel.string = s.whiteNoise ? '开' : '关';
      this.whiteLabel.color = s.whiteNoise ? TOGGLE_ON : TOGGLE_OFF;
    }
  }

  private ensureLabel(node: Node, fontSize: number, color: Color): Label {
    let ut = node.getComponent(UITransform);
    if (!ut) ut = node.addComponent(UITransform);
    if (ut.contentSize.width < 40) ut.setContentSize(120, 36);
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
