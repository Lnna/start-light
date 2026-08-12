import { _decorator, Component, Node, UITransform, Graphics, Color, Size, Vec3 } from 'cc';
import { RoundSession } from '../core/RoundSession';
import { ContourCatalog } from '../content/ContourCatalog';
import { Platform } from '../platform/Platform';
import { InputStroke } from './InputStroke';
import { StardustField } from './StardustField';
import { TrailRenderer } from './TrailRenderer';
import { BottleUI } from './BottleUI';
import { BreathOverlay } from './BreathOverlay';
import { DevelopPlayer } from './DevelopPlayer';
import { CompletePanel } from './CompletePanel';
import { AudioDirector } from './AudioDirector';
import { SettingsPanel } from './SettingsPanel';

/** 归一化坐标吸附半径（Q-002 占位） */
export const ADSORB_RADIUS = 0.035;

const { ccclass, property } = _decorator;

@ccclass('GameRoot')
export class GameRoot extends Component {
  @property(Node)
  deepSpace: Node | null = null;

  @property(Node)
  dustRoot: Node | null = null;

  @property(Node)
  trailRoot: Node | null = null;

  @property(Node)
  uiRoot: Node | null = null;

  @property(StardustField)
  stardustField: StardustField | null = null;

  @property(InputStroke)
  inputStroke: InputStroke | null = null;

  @property(TrailRenderer)
  trailRenderer: TrailRenderer | null = null;

  @property(BottleUI)
  bottleUI: BottleUI | null = null;

  @property(BreathOverlay)
  breathOverlay: BreathOverlay | null = null;

  @property(DevelopPlayer)
  developPlayer: DevelopPlayer | null = null;

  @property(CompletePanel)
  completePanel: CompletePanel | null = null;

  @property(AudioDirector)
  audioDirector: AudioDirector | null = null;

  @property(SettingsPanel)
  settingsPanel: SettingsPanel | null = null;

  readonly session = new RoundSession();

  private lastContourId: string | undefined;
  private breathStarted = false;
  private developStarted = false;
  private completeShown = false;
  /** 本局是否已计入「完成幅数」（进入 complete 时 +1；保存不再重复 +1） */
  private countedThisRound = false;

  onLoad(): void {
    this.ensureHierarchy();
    this.wireModules();
  }

  start(): void {
    Platform.initH5();
    this.audioDirector?.bootstrap();
    this.settingsPanel?.bind(this.audioDirector);
    this.startRound();
  }

  update(_dt: number): void {
    this.bottleUI?.setProgress(this.session.progress);

    if (this.session.sm.phase === 'overflow' && !this.breathStarted) {
      this.breathStarted = true;
      if (this.breathOverlay) {
        console.log('[GameRoot] overflow → BreathOverlay ×3');
        this.breathOverlay.play(() => {
          this.session.sm.notifyBreathDone();
          this.bottleUI?.setVisible(false);
          console.log('[GameRoot] phase →', this.session.sm.phase);
        });
      } else {
        console.warn('[GameRoot] breathOverlay missing; notifyBreathDone immediately');
        this.session.sm.notifyBreathDone();
        this.bottleUI?.setVisible(false);
        console.log('[GameRoot] phase →', this.session.sm.phase);
      }
    }

    if (this.session.sm.phase === 'developing' && !this.developStarted) {
      this.developStarted = true;
      this.startDevelop();
    }

    if (this.session.sm.phase === 'complete' && !this.completeShown) {
      this.completeShown = true;
      this.showComplete();
    }
  }

  /** 随机轮廓开局并刷新星尘场 */
  startRound(): void {
    const def = ContourCatalog.pickRandom(this.lastContourId);
    this.lastContourId = def.id;
    this.session.sm.restart();
    this.session.start(def);
    this.breathStarted = false;
    this.developStarted = false;
    this.completeShown = false;
    this.countedThisRound = false;
    this.completePanel?.hide();
    this.breathOverlay?.reset();
    this.developPlayer?.reset();
    this.trailRenderer?.clear();
    this.stardustField?.syncFrom(this.session);
    this.bottleUI?.setVisible(true);
    this.bottleUI?.setProgress(0);
  }

  /**
   * 进入完成态：本地完成幅数 +1（每局一次），标题用本幅序号。
   * 保存成功/失败都不再改动幅数（AC-011「完成幅数」）。
   */
  private showComplete(): void {
    if (!this.countedThisRound) {
      const next = Platform.storage.getCompletedCount() + 1;
      Platform.storage.setCompletedCount(next);
      this.countedThisRound = true;
    }
    const n = Platform.storage.getCompletedCount();
    console.log('[GameRoot] complete → CompletePanel', n);
    if (!this.completePanel) {
      console.warn('[GameRoot] completePanel missing');
      return;
    }
    this.completePanel.show(
      n,
      () => {
        void this.onSave();
      },
      () => this.onReplay(),
    );
  }

  private async onSave(): Promise<void> {
    const result = await Platform.capture.saveScreenshot();
    if (!result.ok) {
      console.warn('[GameRoot] save failed:', result.reason);
      this.completePanel?.showTip('未能保存', true);
      return;
    }
    this.completePanel?.showTip('已保存', false);
    console.log('[GameRoot] save ok; completedCount=', Platform.storage.getCompletedCount());
  }

  private onReplay(): void {
    console.log('[GameRoot] replay → startRound');
    this.startRound();
  }

  private startDevelop(): void {
    const strokes = this.session.recorder.strokes;
    if (this.developPlayer) {
      console.log('[GameRoot] developing → DevelopPlayer');
      this.developPlayer.play(strokes, () => {
        this.session.sm.notifyDevelopDone();
        console.log('[GameRoot] phase →', this.session.sm.phase);
      });
    } else {
      console.warn('[GameRoot] developPlayer missing; notifyDevelopDone immediately');
      this.session.sm.notifyDevelopDone();
      console.log('[GameRoot] phase →', this.session.sm.phase);
    }
  }

  private ensureHierarchy(): void {
    const canvas = this.node;
    this.deepSpace = this.deepSpace ?? this.getOrCreateChild(canvas, 'DeepSpace');
    this.dustRoot = this.dustRoot ?? this.getOrCreateChild(canvas, 'DustRoot');
    this.trailRoot = this.trailRoot ?? this.getOrCreateChild(canvas, 'TrailRoot');
    this.uiRoot = this.uiRoot ?? this.getOrCreateChild(canvas, 'UI');

    const canvasUt = canvas.getComponent(UITransform);
    const size = canvasUt?.contentSize ?? new Size(960, 640);
    for (const n of [this.deepSpace, this.dustRoot, this.trailRoot, this.uiRoot]) {
      if (!n) continue;
      let ut = n.getComponent(UITransform);
      if (!ut) ut = n.addComponent(UITransform);
      ut.setContentSize(size);
      ut.setAnchorPoint(0.5, 0.5);
    }

    this.paintDeepSpace();
    this.ensureBottleAndBreath(size);
    this.ensureAudioAndSettings();
  }

  private ensureBottleAndBreath(size: Size): void {
    if (!this.uiRoot) return;

    const bottleNode = this.getOrCreateChild(this.uiRoot, 'Bottle');
    bottleNode.setPosition(new Vec3(0, -size.height * 0.5 + 28, 0));
    this.bottleUI =
      this.bottleUI ??
      bottleNode.getComponent(BottleUI) ??
      bottleNode.addComponent(BottleUI);

    const breathNode = this.getOrCreateChild(this.uiRoot, 'BreathOverlay');
    breathNode.setPosition(Vec3.ZERO);
    this.breathOverlay =
      this.breathOverlay ??
      breathNode.getComponent(BreathOverlay) ??
      breathNode.addComponent(BreathOverlay);

    const completeNode = this.getOrCreateChild(this.uiRoot, 'CompletePanel');
    completeNode.setPosition(Vec3.ZERO);
    this.completePanel =
      this.completePanel ??
      completeNode.getComponent(CompletePanel) ??
      completeNode.addComponent(CompletePanel);
  }

  private ensureAudioAndSettings(): void {
    if (!this.uiRoot) return;

    const audioNode = this.getOrCreateChild(this.uiRoot, 'AudioDirector');
    this.audioDirector =
      this.audioDirector ??
      audioNode.getComponent(AudioDirector) ??
      audioNode.addComponent(AudioDirector);

    const settingsNode = this.getOrCreateChild(this.uiRoot, 'SettingsPanel');
    settingsNode.setPosition(Vec3.ZERO);
    this.settingsPanel =
      this.settingsPanel ??
      settingsNode.getComponent(SettingsPanel) ??
      settingsNode.addComponent(SettingsPanel);
  }

  private wireModules(): void {
    if (!this.stardustField && this.dustRoot) {
      this.stardustField =
        this.dustRoot.getComponent(StardustField) ?? this.dustRoot.addComponent(StardustField);
    }
    if (!this.inputStroke) {
      this.inputStroke =
        this.node.getComponent(InputStroke) ?? this.node.addComponent(InputStroke);
    }
    if (!this.trailRenderer && this.trailRoot) {
      this.trailRenderer =
        this.trailRoot.getComponent(TrailRenderer) ??
        this.trailRoot.addComponent(TrailRenderer);
    }
    if (!this.developPlayer) {
      this.developPlayer =
        this.node.getComponent(DevelopPlayer) ?? this.node.addComponent(DevelopPlayer);
    }

    const canvasUt = this.node.getComponent(UITransform);
    if (canvasUt && this.stardustField) {
      this.stardustField.bindSpace(canvasUt);
    }
    if (canvasUt && this.trailRenderer) {
      this.trailRenderer.bindSpace(canvasUt);
    }
    this.developPlayer?.bind(this.trailRenderer);

    if (this.inputStroke) {
      this.inputStroke.bind(
        this.session,
        ADSORB_RADIUS,
        () => {
          this.stardustField?.syncFrom(this.session);
          this.audioDirector?.onAdsorbHit();
        },
        this.trailRenderer,
      );
    }
  }

  private paintDeepSpace(): void {
    if (!this.deepSpace) return;
    let g = this.deepSpace.getComponent(Graphics);
    if (!g) g = this.deepSpace.addComponent(Graphics);
    const ut = this.deepSpace.getComponent(UITransform);
    const w = ut?.contentSize.width ?? 960;
    const h = ut?.contentSize.height ?? 640;
    g.clear();
    g.fillColor = new Color(6, 10, 28, 255);
    g.rect(-w * 0.5, -h * 0.5, w, h);
    g.fill();
  }

  private getOrCreateChild(parent: Node, name: string): Node {
    const existing = parent.getChildByName(name);
    if (existing) return existing;
    const n = new Node(name);
    parent.addChild(n);
    return n;
  }
}
