# 星河拾贝 H5 竖切 — 实现进度备注

> 本文档记录相对 [PRD.md](./PRD.md) 的验收对照与开放参数，**不修改 PRD 内 AC 勾选状态**。

**记录日期：** 2026-08-12  
**单测：** `cd game && npm test` → 9 文件 / 24 用例，全部 PASS

## 开放参数（当前代码常量）

| 参数 | 值 | 源码 |
|------|-----|------|
| `ADSORB_RADIUS` | `0.035` | `game/assets/scripts/game/GameRoot.ts` |
| `SPEED_WARM_MAX` | `0.35` 归一化单位/s（暖色端） | `game/assets/scripts/core/SpeedColor.ts` |
| `SPEED_COLD_MIN` | `1.8` 归一化单位/s（冷色端） | `game/assets/scripts/core/SpeedColor.ts` |
| 显影总时长上限 | `DEVELOP_MAX_SEC = 10` s（按笔画数均分，实测总时长 ≤10s） | `game/assets/scripts/game/DevelopPlayer.ts` |
| 满溢呼吸 | `BREATH_COUNT = 3`，周期 `BREATH_PERIOD_SEC = 1.2` s → **约 3.6 s** | `game/assets/scripts/game/BreathOverlay.ts` |

## 验收清单对照（AC-001～007、009～012；AC-008 需真人试玩）

图例：**代码就绪** = 逻辑/单测已覆盖；**待 Creator 试玩** = 需在 Cocos Creator H5 预览中目视/手感确认。

| AC | 摘要 | 状态 |
|----|------|------|
| AC-001 | 收集阶段可见星空与可吸附星尘、可画线 | 代码就绪 · 待 Creator 试玩 |
| AC-002 | 画线沿路径残留约 30% 亮度 | 代码就绪 · 待 Creator 试玩 |
| AC-003 | 吸附小半径、路径偏折与吸附计数 | 代码就绪 · 待 Creator 试玩 |
| AC-004 | 漏收集可补划；全程无失败/倒计时 UI | 代码就绪 · 待 Creator 试玩 |
| AC-005 | 速度→路径偏折与冷暖色映射 | 代码就绪 · 待 Creator 试玩 |
| AC-006 | 满溢 → 全屏呼吸 ×3 → 不可再画 → 显影 | 代码就绪 · 待 Creator 试玩 |
| AC-007 | 显影按笔画顺序提亮，总时长 ≤10s | 代码就绪 · 待 Creator 试玩 |
| AC-008 | 内部试玩「顿悟」主观标准 ≥8/10 | **待真人试玩**（记录试玩结论） |
| AC-009 | 完成态「保存」「再来一幅」与非阻塞提示 | 代码就绪 · 待 Creator 试玩 |
| AC-010 | 「再来一幅」重置新局，轮廓池随机抽取（当前仅 1 条轮廓，换关随机性待补内容后试玩） | 代码就绪 · 待 Creator 试玩 |
| AC-011 | 成品图底部「第 N 幅 · YYYY.MM.DD」（N 为本地完成计数） | 代码就绪 · 待 Creator 试玩 |
| AC-012 | 设置可开关音效/白噪声（默认开），无多余菜单 | 代码就绪 · 待 Creator 试玩 |

## 已知差距 / 风险

1. **启动场景**：`game/settings/v2/packages/scene.json` 的 `current-scene` 已指向 `assets/scene/main`；仓库已跟踪 `game/settings/`（勿再 ignore）。
2. **H5 目视验收**：未在本环境跑 Creator H5 预览；AC 表中除 AC-008 外均为「代码就绪」，**视觉/音频/手感未确认**。
3. **内容量**：`ContourCatalog` 当前仅 **1 条**轮廓（`feather.json`）；随机换关 AC-010 在单轮廓下无法充分验证（本竖切范围外可后续补内容）。

## 单测命令与最近结果

```text
> vitest run
Test Files  9 passed (9)
     Tests  24 passed (24)
```

## 本 H5 计划范围外（后续另开计划）

本实施计划 **不包含** 以下交付物；若需要出包或补全内容，请另开独立 Superpowers 计划文档：

| 不在本计划内 | 说明 |
|--------------|------|
| 微信小游戏构建 | 微信小游戏平台打包、审核与发布流程 |
| 抖音小游戏构建 | 抖音小游戏平台打包、审核与发布流程 |
| 其余 5 套轮廓美术终稿 | 当前仅 1 套示例（eather.json）；完整 6 套轮廓终稿属后续内容工作 |
| 星画廊 | 星画廊功能与相关 UI/资源 |

**建议后续计划文件名：** docs/superpowers/plans/YYYY-MM-DD-xinghe-shibei-minigame-publish.md（将 YYYY-MM-DD 替换为开计划当日日期，例如 2026-08-12-xinghe-shibei-minigame-publish.md）。

