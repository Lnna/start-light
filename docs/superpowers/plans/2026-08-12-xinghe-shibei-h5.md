# 星河拾贝 H5 竖切 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 Cocos Creator 3.x 中落地可在 H5 完整游玩的「收集 → 满溢呼吸 → 显影 → 保存/再来」竖切，对齐 PRD Must Have 的核心体验。

**Architecture:** 纯逻辑放在 `game/assets/scripts/core`（Vitest 可单测）；Cocos 组件只做输入/渲染/音频；平台能力经 `ICapture` / `IAudio` / `IStorage`，本计划只实现 H5。微信/抖音小游戏出包不在本计划内。

**Tech Stack:** Cocos Creator 3.x、TypeScript、Vitest、H5 预览

**Spec:** `docs/superpowers/specs/2026-08-12-xinghe-shibei-tech-design.md`  
**PRD:** `docs/prd/xinghe-shibei/PRD.md`

## Global Constraints

- 平台：本计划仅 H5；不做原生 App；不做微信/抖音出包（另计划）
- 无失败态、无分数成就、无星画廊
- 星尘数 30–50；路径残留约 30%；显影 ≤10s；呼吸恰好 3 次
- 白噪音默认开；文案克制（「保存」「再来一幅」「第 N 幅 · YYYY.MM.DD」）
- 吸附半径偏小；划速快→冷蓝紫、慢→暖金粉（阈值可先用占位曲线，标为可调）
- 轮廓数据外置，可追加/替换；本计划至少 1 套可玩轮廓，结构支持 6 套
- 纯逻辑必须先写失败测试再实现（TDD）；渲染/场景以编辑器 + 手动 H5 验收

---

## File Structure

```
game/                          # Cocos 工程根
  package.json                 # 含 vitest 脚本
  vitest.config.ts
  assets/
    scripts/
      core/
        types.ts
        GameStateMachine.ts
        ContourSampler.ts
        StrokeRecorder.ts
        Adsorption.ts
        SpeedColor.ts
        RoundSession.ts
      platform/
        ICapture.ts
        IAudio.ts
        IStorage.ts
        Platform.ts
        h5/
          H5Capture.ts
          H5Audio.ts
          H5Storage.ts
      game/
        GameRoot.ts
        InputStroke.ts
        StardustField.ts
        TrailRenderer.ts
        BottleUI.ts
        BreathOverlay.ts
        DevelopPlayer.ts
        CompletePanel.ts
        SettingsPanel.ts
        AudioDirector.ts
      content/
        ContourCatalog.ts
    contents/contours/
      feather.json             # 首套可玩（示例名，可换）
      _schema.md               # 字段说明（给人看）
    scene/
      main.scene               # 主场景（编辑器内搭建）
    audio/
      sand.mp3                 # 沙沙白噪音（占位可换）
      ding.mp3                 # 吸附叮
  tests/
    core/
      GameStateMachine.test.ts
      ContourSampler.test.ts
      Adsorption.test.ts
      SpeedColor.test.ts
      RoundSession.test.ts
      StrokeRecorder.test.ts
docs/prd/xinghe-shibei/PRD.md
docs/superpowers/specs/2026-08-12-xinghe-shibei-tech-design.md
```

---

### Task 1: Cocos 工程脚手架 + Vitest

**Files:**
- Create: `game/`（Cocos Creator 3.x 空项目，2D）
- Create: `game/package.json`（若 CLI 已生成则 Modify）
- Create: `game/vitest.config.ts`
- Create: `game/tests/core/.gitkeep`

**Interfaces:**
- Consumes: 本机已安装 Cocos Creator 3.x
- Produces: 可 `npm test` 的空测试跑通；H5 预览能打开空白主场景

- [ ] **Step 1: 用 Cocos Creator 创建 2D 项目到 `game/`**

在 Cocos Dashboard / Creator 中 New Project → Empty（2D）→ 路径选仓库下 `game/`。  
确保 `game/assets`、`game/package.json`、`game/tsconfig.json` 存在。

- [ ] **Step 2: 安装 Vitest 并写配置**

在 `game/` 下：

```bash
npm install -D vitest typescript
```

创建 `game/vitest.config.ts`：

```ts
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
  resolve: {
    alias: {
      '@core': path.resolve(__dirname, 'assets/scripts/core'),
    },
  },
});
```

在 `game/package.json` 的 `scripts` 中加入：

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: 写占位测试并跑通**

创建 `game/tests/core/smoke.test.ts`：

```ts
import { describe, it, expect } from 'vitest';

describe('smoke', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

Run: `cd game && npm test`  
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add game/package.json game/vitest.config.ts game/tests/core/smoke.test.ts
git commit -m "chore: scaffold Cocos game project with Vitest"
```

（若 `game/` 内大量引擎生成文件，按 `.gitignore` 惯例提交；勿提交 `library/`、`temp/`、`local/`。）

---

### Task 2: 类型与状态机

**Files:**
- Create: `game/assets/scripts/core/types.ts`
- Create: `game/assets/scripts/core/GameStateMachine.ts`
- Create: `game/tests/core/GameStateMachine.test.ts`
- Delete or leave: `game/tests/core/smoke.test.ts`（可保留）

**Interfaces:**
- Consumes: 无
- Produces:
  - `export type GamePhase = 'collecting' | 'overflow' | 'developing' | 'complete'`
  - `export class GameStateMachine` with:
    - `get phase(): GamePhase`
    - `startCollecting(): void`
    - `notifyAllCollected(): void` // collecting → overflow
    - `notifyBreathDone(): void`   // overflow → developing
    - `notifyDevelopDone(): void`  // developing → complete
    - `restart(): void`            // → collecting
    - 非法转换抛错或 no-op（测试锁定：非法转换抛 `Error`）

- [ ] **Step 1: 写失败测试**

创建 `game/tests/core/GameStateMachine.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { GameStateMachine } from '../../assets/scripts/core/GameStateMachine';

describe('GameStateMachine', () => {
  it('starts in collecting after startCollecting', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    expect(sm.phase).toBe('collecting');
  });

  it('collecting → overflow → developing → complete', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    sm.notifyAllCollected();
    expect(sm.phase).toBe('overflow');
    sm.notifyBreathDone();
    expect(sm.phase).toBe('developing');
    sm.notifyDevelopDone();
    expect(sm.phase).toBe('complete');
  });

  it('restart returns to collecting', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    sm.notifyAllCollected();
    sm.notifyBreathDone();
    sm.notifyDevelopDone();
    sm.restart();
    expect(sm.phase).toBe('collecting');
  });

  it('rejects illegal transition', () => {
    const sm = new GameStateMachine();
    sm.startCollecting();
    expect(() => sm.notifyBreathDone()).toThrow();
  });
});
```

- [ ] **Step 2: Run test — expect FAIL**

Run: `cd game && npm test -- tests/core/GameStateMachine.test.ts`  
Expected: FAIL（模块不存在）

- [ ] **Step 3: 最小实现**

创建 `game/assets/scripts/core/types.ts`：

```ts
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
```

创建 `game/assets/scripts/core/GameStateMachine.ts`：

```ts
import type { GamePhase } from './types';

export class GameStateMachine {
  private _phase: GamePhase = 'collecting';

  get phase(): GamePhase {
    return this._phase;
  }

  startCollecting(): void {
    this._phase = 'collecting';
  }

  notifyAllCollected(): void {
    this.assertPhase('collecting');
    this._phase = 'overflow';
  }

  notifyBreathDone(): void {
    this.assertPhase('overflow');
    this._phase = 'developing';
  }

  notifyDevelopDone(): void {
    this.assertPhase('developing');
    this._phase = 'complete';
  }

  restart(): void {
    this._phase = 'collecting';
  }

  private assertPhase(expected: GamePhase): void {
    if (this._phase !== expected) {
      throw new Error(`Illegal transition: expected ${expected}, got ${this._phase}`);
    }
  }
}
```

- [ ] **Step 4: Run test — expect PASS**

Run: `cd game && npm test -- tests/core/GameStateMachine.test.ts`  
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add game/assets/scripts/core/types.ts game/assets/scripts/core/GameStateMachine.ts game/tests/core/GameStateMachine.test.ts
git commit -m "feat: add game phase state machine"
```

---

### Task 3: 轮廓稀疏采样

**Files:**
- Create: `game/assets/scripts/core/ContourSampler.ts`
- Create: `game/tests/core/ContourSampler.test.ts`
- Create: `game/assets/contents/contours/feather.json`
- Create: `game/assets/scripts/content/ContourCatalog.ts`

**Interfaces:**
- Consumes: `ContourDef`, `Vec2`, `Stardust` from `types.ts`
- Produces:
  - `sampleContour(def: ContourDef, seed?: number): Stardust[]`
  - 返回长度 === `def.targetCount`；点沿 path 弧长分布；带轻微抖动但仍接近折线
  - `ContourCatalog.listIds(): string[]` / `get(id: string): ContourDef` / `pickRandom(excludeId?: string): ContourDef`

- [ ] **Step 1: 写失败测试**

```ts
import { describe, it, expect } from 'vitest';
import { sampleContour } from '../../assets/scripts/core/ContourSampler';
import type { ContourDef } from '../../assets/scripts/core/types';

const square: ContourDef = {
  id: 'square',
  displayName: '方',
  path: [
    { x: 0.2, y: 0.2 },
    { x: 0.8, y: 0.2 },
    { x: 0.8, y: 0.8 },
    { x: 0.2, y: 0.8 },
    { x: 0.2, y: 0.2 },
  ],
  targetCount: 36,
};

describe('sampleContour', () => {
  it('returns exact targetCount', () => {
    const dust = sampleContour(square, 1);
    expect(dust.length).toBe(36);
  });

  it('marks all uncollected with unique ids', () => {
    const dust = sampleContour(square, 1);
    expect(dust.every((d) => !d.collected)).toBe(true);
    expect(new Set(dust.map((d) => d.id)).size).toBe(36);
  });

  it('keeps points near the path bbox', () => {
    const dust = sampleContour(square, 1);
    for (const d of dust) {
      expect(d.position.x).toBeGreaterThanOrEqual(0.15);
      expect(d.position.x).toBeLessThanOrEqual(0.85);
      expect(d.position.y).toBeGreaterThanOrEqual(0.15);
      expect(d.position.y).toBeLessThanOrEqual(0.85);
    }
  });
});
```

- [ ] **Step 2: Run — expect FAIL**

Run: `cd game && npm test -- tests/core/ContourSampler.test.ts`

- [ ] **Step 3: 实现采样**

```ts
// ContourSampler.ts
import type { ContourDef, Stardust, Vec2 } from './types';

function dist(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleContour(def: ContourDef, seed = 1): Stardust[] {
  const path = def.path;
  if (path.length < 2) throw new Error('path too short');

  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const len = dist(path[i], path[i + 1]);
    segLens.push(len);
    total += len;
  }
  if (total <= 0) throw new Error('path length zero');

  const rand = mulberry32(seed);
  const jitter = 0.012;
  const out: Stardust[] = [];
  const n = def.targetCount;

  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    let along = t * total;
    let s = 0;
    let p: Vec2 = path[0];
    for (let k = 0; k < segLens.length; k++) {
      if (along <= segLens[k]) {
        const u = segLens[k] === 0 ? 0 : along / segLens[k];
        const a = path[k];
        const b = path[k + 1];
        p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
        break;
      }
      along -= segLens[k];
      s++;
      p = path[Math.min(s, path.length - 1)];
    }
    out.push({
      id: i,
      collected: false,
      position: {
        x: p.x + (rand() - 0.5) * 2 * jitter,
        y: p.y + (rand() - 0.5) * 2 * jitter,
      },
    });
  }
  return out;
}
```

`feather.json` 示例（归一化折线，可后换真轮廓）：

```json
{
  "id": "feather",
  "displayName": "羽毛",
  "targetCount": 40,
  "path": [
    { "x": 0.50, "y": 0.15 },
    { "x": 0.55, "y": 0.35 },
    { "x": 0.70, "y": 0.45 },
    { "x": 0.55, "y": 0.55 },
    { "x": 0.50, "y": 0.85 },
    { "x": 0.45, "y": 0.55 },
    { "x": 0.30, "y": 0.45 },
    { "x": 0.45, "y": 0.35 },
    { "x": 0.50, "y": 0.15 }
  ]
}
```

`ContourCatalog.ts`：先硬编码 import JSON（Cocos 下可改为 `resources.load`；纯测可用读文件）。最小版：

```ts
import type { ContourDef } from '../core/types';
import feather from '../../contents/contours/feather.json';

const ALL: ContourDef[] = [feather as ContourDef];

export const ContourCatalog = {
  listIds(): string[] {
    return ALL.map((c) => c.id);
  },
  get(id: string): ContourDef {
    const c = ALL.find((x) => x.id === id);
    if (!c) throw new Error(`contour not found: ${id}`);
    return c;
  },
  pickRandom(excludeId?: string): ContourDef {
    const pool = excludeId ? ALL.filter((c) => c.id !== excludeId) : ALL.slice();
    const list = pool.length > 0 ? pool : ALL;
    return list[Math.floor(Math.random() * list.length)];
  },
};
```

若 JSON import 在 Vitest/Cocos 报错：Vitest 配 `resolveJsonModule`；Cocos 改 `resources.load('contents/contours/feather', JsonAsset)`。

- [ ] **Step 4: Run — expect PASS**

- [ ] **Step 5: Commit**

```bash
git add game/assets/scripts/core/ContourSampler.ts game/assets/scripts/content/ContourCatalog.ts game/assets/contents/contours/feather.json game/tests/core/ContourSampler.test.ts
git commit -m "feat: sample stardust points from contour paths"
```

---

### Task 4: 笔画记录、划速颜色、吸附

**Files:**
- Create: `game/assets/scripts/core/StrokeRecorder.ts`
- Create: `game/assets/scripts/core/SpeedColor.ts`
- Create: `game/assets/scripts/core/Adsorption.ts`
- Create: `game/tests/core/StrokeRecorder.test.ts`
- Create: `game/tests/core/SpeedColor.test.ts`
- Create: `game/tests/core/Adsorption.test.ts`

**Interfaces:**
- Consumes: `Stroke`, `StrokePoint`, `Stardust`, `Vec2`
- Produces:
  - `StrokeRecorder`: `begin()` / `append(pos, timeMs)` / `end(): Stroke` / `strokes: Stroke[]` / `clear()`
  - `speedToHueT(speed: number): number` — 速度高→偏冷（返回接近 1），低→偏暖（接近 0）；用可调常量 `SPEED_WARM_MAX` / `SPEED_COLD_MIN`
  - `tryAdsorb(stardust: Stardust[], strokePoint: Vec2, radius: number): number[]` — 返回本帧新收集的 id 列表；已收集跳过

- [ ] **Step 1: 写失败测试（摘要，三个文件）**

`Adsorption.test.ts` 核心用例：

```ts
import { describe, it, expect } from 'vitest';
import { tryAdsorb } from '../../assets/scripts/core/Adsorption';
import type { Stardust } from '../../assets/scripts/core/types';

describe('tryAdsorb', () => {
  it('collects within radius once', () => {
    const dust: Stardust[] = [
      { id: 0, collected: false, position: { x: 0, y: 0 } },
      { id: 1, collected: false, position: { x: 1, y: 0 } },
    ];
    const first = tryAdsorb(dust, { x: 0.01, y: 0 }, 0.05);
    expect(first).toEqual([0]);
    expect(dust[0].collected).toBe(true);
    const second = tryAdsorb(dust, { x: 0.01, y: 0 }, 0.05);
    expect(second).toEqual([]);
  });

  it('misses when outside small radius', () => {
    const dust: Stardust[] = [
      { id: 0, collected: false, position: { x: 0, y: 0 } },
    ];
    expect(tryAdsorb(dust, { x: 0.2, y: 0 }, 0.05)).toEqual([]);
  });
});
```

`SpeedColor.test.ts`：

```ts
import { describe, it, expect } from 'vitest';
import { speedToHueT } from '../../assets/scripts/core/SpeedColor';

describe('speedToHueT', () => {
  it('maps low speed warmer (near 0) and high colder (near 1)', () => {
    expect(speedToHueT(0)).toBeLessThan(0.2);
    expect(speedToHueT(1000)).toBeGreaterThan(0.8);
  });
});
```

`StrokeRecorder.test.ts`：begin/append/end 产生 1 条 stroke，points 长度正确；`hueT` 在 end 时按平均 speed 计算。

- [ ] **Step 2: Run — expect FAIL**

- [ ] **Step 3: 实现**

```ts
// Adsorption.ts
import type { Stardust, Vec2 } from './types';

export function tryAdsorb(
  stardust: Stardust[],
  strokePoint: Vec2,
  radius: number,
): number[] {
  const hit: number[] = [];
  const r2 = radius * radius;
  for (const d of stardust) {
    if (d.collected) continue;
    const dx = d.position.x - strokePoint.x;
    const dy = d.position.y - strokePoint.y;
    if (dx * dx + dy * dy <= r2) {
      d.collected = true;
      hit.push(d.id);
    }
  }
  return hit;
}
```

```ts
// SpeedColor.ts
/** 单位：世界单位 / 秒；试玩可调（PRD Q-001） */
export const SPEED_WARM_MAX = 80;
export const SPEED_COLD_MIN = 420;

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
```

```ts
// StrokeRecorder.ts
import type { Stroke, StrokePoint, Vec2 } from './types';
import { speedToHueT } from './SpeedColor';

export class StrokeRecorder {
  private _strokes: Stroke[] = [];
  private current: StrokePoint[] | null = null;
  private nextId = 0;
  private last: StrokePoint | null = null;

  get strokes(): Stroke[] {
    return this._strokes;
  }

  clear(): void {
    this._strokes = [];
    this.current = null;
    this.last = null;
    this.nextId = 0;
  }

  begin(): void {
    this.current = [];
    this.last = null;
  }

  append(pos: Vec2, timeMs: number): void {
    if (!this.current) return;
    let speed = 0;
    if (this.last) {
      const dt = Math.max(1, timeMs - this.last.timeMs) / 1000;
      const dist = Math.hypot(pos.x - this.last.position.x, pos.y - this.last.position.y);
      speed = dist / dt;
    }
    const pt: StrokePoint = { position: { ...pos }, timeMs, speed };
    this.current.push(pt);
    this.last = pt;
  }

  end(): Stroke | null {
    if (!this.current || this.current.length === 0) {
      this.current = null;
      return null;
    }
    const avg =
      this.current.reduce((s, p) => s + p.speed, 0) / this.current.length;
    const stroke: Stroke = {
      id: this.nextId++,
      points: this.current,
      hueT: speedToHueT(avg),
    };
    this._strokes.push(stroke);
    this.current = null;
    this.last = null;
    return stroke;
  }
}
```

- [ ] **Step 4: Run all new tests — PASS**

- [ ] **Step 5: Commit**

```bash
git add game/assets/scripts/core/Adsorption.ts game/assets/scripts/core/SpeedColor.ts game/assets/scripts/core/StrokeRecorder.ts game/tests/core/*.test.ts
git commit -m "feat: stroke recording, speed color, adsorption"
```

---

### Task 5: RoundSession 编排一局进度

**Files:**
- Create: `game/assets/scripts/core/RoundSession.ts`
- Create: `game/tests/core/RoundSession.test.ts`

**Interfaces:**
- Consumes: `GameStateMachine`, `sampleContour`, `StrokeRecorder`, `tryAdsorb`, `ContourDef`
- Produces: `RoundSession`：
  - `start(def: ContourDef, seed?: number): void`
  - `get stardust()` / `get collected()` / `get total()` / `get progress(): number`
  - `onStrokePoint(pos, radius): number[]` — 仅 `collecting` 时吸附
  - `recorder: StrokeRecorder`
  - 当 `collected === total` 时自动 `sm.notifyAllCollected()`

- [ ] **Step 1: 写失败测试** — 开局 progress=0；吸附至满后 phase===`overflow`

- [ ] **Step 2: Run FAIL → 实现 → PASS**

```ts
// RoundSession.ts（关键骨架）
import { GameStateMachine } from './GameStateMachine';
import { sampleContour } from './ContourSampler';
import { StrokeRecorder } from './StrokeRecorder';
import { tryAdsorb } from './Adsorption';
import type { ContourDef, Stardust, Vec2 } from './types';

export class RoundSession {
  readonly sm = new GameStateMachine();
  readonly recorder = new StrokeRecorder();
  private dust: Stardust[] = [];
  private _total = 0;

  get stardust(): Stardust[] {
    return this.dust;
  }
  get total(): number {
    return this._total;
  }
  get collected(): number {
    return this.dust.filter((d) => d.collected).length;
  }
  get progress(): number {
    return this._total === 0 ? 0 : this.collected / this._total;
  }

  start(def: ContourDef, seed = 1): void {
    this.recorder.clear();
    this.dust = sampleContour(def, seed);
    this._total = this.dust.length;
    this.sm.startCollecting();
  }

  onStrokePoint(pos: Vec2, radius: number): number[] {
    if (this.sm.phase !== 'collecting') return [];
    const hit = tryAdsorb(this.dust, pos, radius);
    if (this.collected >= this._total && this._total > 0) {
      this.sm.notifyAllCollected();
    }
    return hit;
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add game/assets/scripts/core/RoundSession.ts game/tests/core/RoundSession.test.ts
git commit -m "feat: round session progress and phase trigger"
```

---

### Task 6: 平台适配接口 + H5 实现

**Files:**
- Create: `game/assets/scripts/platform/ICapture.ts`
- Create: `game/assets/scripts/platform/IAudio.ts`
- Create: `game/assets/scripts/platform/IStorage.ts`
- Create: `game/assets/scripts/platform/Platform.ts`
- Create: `game/assets/scripts/platform/h5/H5Capture.ts`
- Create: `game/assets/scripts/platform/h5/H5Audio.ts`
- Create: `game/assets/scripts/platform/h5/H5Storage.ts`
- Create: `game/tests/core/H5Storage.test.ts`（用内存 mock localStorage）

**Interfaces:**
- Produces:
  - `IStorage`: `getCompletedCount(): number` / `setCompletedCount(n: number)` / `getSettings(): { master: boolean; whiteNoise: boolean }` / `setSettings(...)`  
    默认 settings：`{ master: true, whiteNoise: true }`
  - `IAudio`: `setMasterEnabled` / `setWhiteNoiseEnabled` / `playDing` / `startWhiteNoise` / `stopWhiteNoise`
  - `ICapture`: `saveScreenshot(): Promise<{ ok: true } | { ok: false; reason: string }>`
  - `Platform.initH5(): void` 注入单例

- [ ] **Step 1: 测试 H5Storage 默认白噪音 true、幅数读写**

- [ ] **Step 2: 实现三接口 + H5（Storage 用 `localStorage` key `xinghe-shibei`）**

- [ ] **Step 3: H5Capture / H5Audio 先做可编译桩：Capture 返回 ok；Audio 空实现，Task 11/12 接真音频与截屏**

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: platform ports with H5 storage defaults"
```

---

### Task 7: 主场景接线 — GameRoot + InputStroke + StardustField

**Files:**
- Create: `game/assets/scripts/game/GameRoot.ts`
- Create: `game/assets/scripts/game/InputStroke.ts`
- Create: `game/assets/scripts/game/StardustField.ts`
- Modify: `game/assets/scene/main.scene`（编辑器：Camera、背景节点、星尘父节点、挂 GameRoot）

**Interfaces:**
- Consumes: `RoundSession`, `ContourCatalog`, `Platform`
- Produces: H5 可进入 collecting；划线时 `onStrokePoint`；星尘节点随 collected 隐藏或播流入（最小：隐藏 + 可选简单 tween）

**吸附半径常量（归一化坐标，偏小，对应 Q-002 占位）：**

```ts
export const ADSORB_RADIUS = 0.035;
```

世界坐标：星尘与输入都映射到同一套 0..1 逻辑空间再判定，避免分辨率问题。

- [ ] **Step 1: 编辑器搭建 main 场景层级**（DeepSpace / DustRoot / TrailRoot / UI）

- [ ] **Step 2: 实现 InputStroke** — touch/mouse begin/move/end → `recorder` + 每点吸附

- [ ] **Step 3: StardustField.syncFrom(session)** — 生成/刷新闪烁点

- [ ] **Step 4: GameRoot.startRound()** — pickRandom + session.start

- [ ] **Step 5: H5 手动验收**
  - 可见多颗星尘
  - 划过可减少未收集数
  - 漏的仍在，可补划
  - 无失败 UI

- [ ] **Step 6: Commit**

```bash
git commit -m "feat: wire collecting input and stardust field"
```

---

### Task 8: TrailRenderer（亮带 + Accum 残留）

**Files:**
- Create: `game/assets/scripts/game/TrailRenderer.ts`
- Create: 简易发光材质/贴图（编辑器内白软边条带即可）

**Interfaces:**
- Consumes: `Stroke` / `hueTToRgb`
- Produces:
  - 当前笔画跟手网格
  - 抬手 bake 到累积层，透明度约 0.3
  - `clear()` / `setDevelopProgress(strokeIndex, t)` 钩子供 Task 10（可先空实现）

- [ ] **Step 1: 实现当前笔画 Graphics 或 Mesh 条带（线宽柔和）**

- [ ] **Step 2: 抬手将笔画以 ~30% 透明度画入 RenderTexture 或静态 Graphics 累积节点**

- [ ] **Step 3: 按 `hueT` 上色**

- [ ] **Step 4: H5 手动验收** — 亮带跟手、多笔残留、冷暖随划速变化

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: glow trail with residual accumulation"
```

---

### Task 9: 星瓶 UI + 三次呼吸满溢

**Files:**
- Create: `game/assets/scripts/game/BottleUI.ts`
- Create: `game/assets/scripts/game/BreathOverlay.ts`

**Interfaces:**
- Consumes: `RoundSession.progress`；`sm.phase === 'overflow'`
- Produces: 瓶内上涨；满溢后全屏明暗呼吸 **恰好 3 次** 再 `sm.notifyBreathDone()`

- [ ] **Step 1: BottleUI 绑定 progress 0..1**

- [ ] **Step 2: BreathOverlay** — 正弦亮度，周期约 1.2s×3，结束后回调

- [ ] **Step 3: 手动验收** — 收齐后必现 3 次呼吸再进显影态（可先打 log）

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: star bottle and triple breath overflow"
```

---

### Task 10: DevelopPlayer 显影 ≤10s

**Files:**
- Create: `game/assets/scripts/game/DevelopPlayer.ts`
- Modify: `TrailRenderer.ts`（按 stroke 时间序提亮）

**Interfaces:**
- Consumes: `session.recorder.strokes`
- Produces: 总时长 ≤10s 按序提亮；结束 `sm.notifyDevelopDone()`；期间 InputStroke 忽略

- [ ] **Step 1: DevelopPlayer.play(strokes, onDone)** — 分配每笔时长，总和 ≤10

- [ ] **Step 2: TrailRenderer 将历史笔从 0.3→1.0**

- [ ] **Step 3: 手动验收** — 显影中无法吸附；结束后进入 complete

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: develop pass reveal strokes in order"
```

---

### Task 11: 完成态 — 标题、保存、再来一幅

**Files:**
- Create: `game/assets/scripts/game/CompletePanel.ts`
- Modify: `game/assets/scripts/platform/h5/H5Capture.ts`（`director.root!.toDataURL` 或 Cocos `screenshot` API 按 3.x 文档）
- Modify: `GameRoot.ts`

**Interfaces:**
- 文案：「第 N 幅 · YYYY.MM.DD」「保存」「再来一幅」「未能保存」
- 保存成功：非模态短提示；成功则 `completedCount++`
- 再来：`session`+trail clear，`pickRandom(prevId)`，`sm` 经 `restart`/`start`

- [ ] **Step 1: CompletePanel UI（弱对比按钮）**

- [ ] **Step 2: 接 ICapture；失败展示「未能保存」**

- [ ] **Step 3: 再来一幅重置全流程**

- [ ] **Step 4: 手动验收 AC-009～011**

- [ ] **Step 5: Commit**

```bash
git commit -m "feat: complete panel save and replay"
```

---

### Task 12: 音频导演 + 设置叠层

**Files:**
- Create: `game/assets/scripts/game/AudioDirector.ts`
- Create: `game/assets/scripts/game/SettingsPanel.ts`
- Add: `game/assets/audio/sand.mp3`, `ding.mp3`（可用短占位音效）
- Modify: `H5Audio.ts` 接 AudioSource

**Interfaces:**
- 启动：读 settings，白噪音默认开则 `startWhiteNoise`
- 吸附命中：`playDing`（受 master 开关）
- 设置：总音效、白噪音；写入 IStorage

- [ ] **Step 1: AudioDirector 订阅吸附事件与 settings**

- [ ] **Step 2: SettingsPanel 叠层**

- [ ] **Step 3: 手动验收 AC-012**

- [ ] **Step 4: Commit**

```bash
git commit -m "feat: white noise default on and settings"
```

---

### Task 13: H5 竖切验收对照 PRD

**Files:**
- Create: `docs/prd/xinghe-shibei/IMPLEMENTATION.md`（进度备注，非改 PRD 状态）

- [ ] **Step 1: 跑全量单测**

Run: `cd game && npm test`  
Expected: 全部 PASS

- [ ] **Step 2: H5 预览按 AC 勾选**

对照 `PRD.md` 验收清单 AC-001～007、009～012（AC-008 顿悟需真人试玩记结果）。

- [ ] **Step 3: 记录开放参数**

在 `IMPLEMENTATION.md` 写明当前 `ADSORB_RADIUS`、`SPEED_*`、显影总时长实测。

- [ ] **Step 4: Commit**

```bash
git commit -m "docs: record H5 vertical slice implementation status"
```

---

### Task 14:（边界）后续计划声明 — 不做在本计划内

**Files:** 无代码

- [ ] **Step 1: 确认本计划不包含** 微信小游戏构建、抖音小游戏构建、另外 5 套轮廓美术终稿、星画廊

- [ ] **Step 2: 若需出包，另开** `docs/superpowers/plans/YYYY-MM-DD-xinghe-shibei-minigame-publish.md`

---

## Spec Coverage Self-Review

| Spec / PRD 项 | Task |
|---------------|------|
| 状态机四态 | T2, T5 |
| 轮廓采样 30–50、数据外置 | T3 |
| 吸附偏小、可补划、无失败 | T4, T5, T7 |
| 划速冷暖 | T4, T8 |
| 亮带 + 残留 ~30% | T8 |
| 星瓶 + 呼吸×3 | T9 |
| 显影 ≤10s 时间序 | T10 |
| 保存 / 再来 / 第 N 幅 | T11 |
| 白噪音默认开 + 设置 | T6, T12 |
| H5 先验证 | 全计划；T14 排除小游戏出包 |
| ICapture/IAudio/IStorage | T6 |
| 不做 App / 画廊 / 分数 | Global Constraints |

**Placeholder scan:** 无 TBD 实现步骤；Q-001/Q-002 以可调常量落地。  
**Type consistency:** `GamePhase`、`RoundSession`、`StrokeRecorder` 命名在各 Task 统一。

---

## Execution Handoff

Plan complete and saved to `docs/superpowers/plans/2026-08-12-xinghe-shibei-h5.md`.

**Two execution options:**

1. **Subagent-Driven（推荐）** — 每 Task 派独立子代理，Task 间审查  
2. **Inline Execution** — 本会话按 executing-plans 连续执行并设检查点  

你要哪一种？
