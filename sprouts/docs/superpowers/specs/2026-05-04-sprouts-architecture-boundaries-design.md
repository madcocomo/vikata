# Sprouts 架构边界重构设计文档

## 1. 背景

当前 `sprouts/` 已经具备可玩的 v1：

- `src/core` 承担规则、几何、AI。
- `src/components` / `src/pages` 承担页面与棋盘展示。
- `src/services` / `src/stores` / `cloudfunctions` 承担本地与在线交互。

但当前架构仍存在几个明显问题：

1. **视觉层和交互层耦合**：例如 `BoardCanvas.vue` 直接依赖 `useGameStore()`。
2. **交互编排分散**：页面、store、service 都在推进对局流程，职责边界不硬。
3. **模块公开面不清晰**：多个调用点直接 import 内部实现，而不是通过稳定入口访问。
4. **缺少边界测试**：当前测试主要覆盖行为，没有固定依赖方向和模块契约。

本次重构目标不是简单整理目录，而是把项目收敛为至少 3 个可独立演化的模块，并用测试把边界固定下来。

---

## 2. 已确认设计决策

| 主题 | 决策 |
|---|---|
| 重构力度 | 强重构 |
| AI 所属层 | 归入 `interaction`，作为一种 player driver |
| 本地/在线抽象 | 统一成同一个 `GameSession` 接口 |
| 边界固定方式 | 静态边界测试 + 契约测试同时使用 |

---

## 3. 目标架构

### 3.1 三个核心模块

```text
src/app                  装配层
  pages/
  stores/
  composables/

src/rules                模块 1：游戏规则逻辑
  index.ts
  contract/
  geometry/
  engine/

src/rendering            模块 2：视觉呈现
  index.ts
  scene/
  input/
  components/

src/interaction          模块 3：玩家/AI/在线交互
  index.ts
  contracts/
  local/
  ai/
  online/

cloudfunctions/          服务器侧交互实现
```

### 3.2 依赖方向

允许依赖：

```text
app -> rendering
app -> interaction

rendering -> rules
interaction -> rules

cloudfunctions -> rules
cloudfunctions -> interaction/contracts
```

禁止依赖：

```text
rules -> vue / pinia / uni / wx / cloud
rendering -> interaction
interaction -> rendering
app 直接依赖 rules/rendering/interaction 的内部实现
cloudfunctions 直接依赖 rules 的内部私有实现
```

### 3.3 边界目标

这次重构完成后，需要满足下面 3 条：

1. **规则可独立演化**：改规则、几何、合法性判定，不要求同步修改 UI 或在线同步流程。
2. **视觉可独立演化**：改棋盘组件、动画、展示模型，不要求同步修改规则或服务器交互。
3. **交互可独立演化**：改 AI 驱动、在线协议、同步策略，不要求同步修改规则引擎或渲染组件。

---

## 4. 模块职责

### 4.1 `rules`

负责：

- `GameState`、`MoveDraft`、`ValidationResult` 等核心类型。
- 几何计算、折线合法性校验、落子应用、可行动作判定、胜负判定。
- 客户端与云函数共享的纯逻辑能力。

不负责：

- Vue / Pinia / uni-app / 微信运行时。
- AI 决策流程。
- 房间同步、请求发送、页面状态。

要求：

- 纯 TypeScript。
- 只通过 `src/rules/index.ts` 暴露公开 API。
- 外部模块不得直接 import `geometry/`、`engine/` 等内部路径。

### 4.2 `rendering`

负责：

- 棋盘 scene/model 构建。
- Canvas 坐标映射、触摸/鼠标输入采样。
- 棋盘组件、动画、overlay、展示状态。

不负责：

- 判断是不是 AI 回合。
- 决定提交给本地服务还是服务器。
- 房间同步或会话推进。

要求：

- 组件只吃 props，只 emit 用户输入事件。
- `BoardCanvas.vue` 不再直接依赖 store / session。

### 4.3 `interaction`

负责：

- 一局游戏如何推进。
- 本地 AI 对战、在线房间对战的统一抽象。
- 玩家输入提交、服务器同步、AI 自动落子。
- 轮到谁、能否提交、错误状态如何暴露给 UI。

不负责：

- Canvas 绘制实现。
- 规则内部几何细节。

要求：

- 对外统一暴露 `GameSession`。
- AI 作为内部 player driver，只消费 `rules` 能力。
- 页面不再区分“本地局接口”和“在线局接口”。

### 4.4 `app`

负责：

- 页面路由与生命周期装配。
- 把 `GameSession` 连接到 `rendering`。
- 保留必要的页面级状态与轻量 store。

不负责：

- 承载规则引擎。
- 承载在线协议或 AI 决策实现。

---

## 5. 模块公开契约

### 5.1 `rules` 对外契约

`rules` 只通过 facade 暴露公开能力：

```ts
export type {
  PlayerSide,
  Point,
  MoveDraft,
  Move,
  GameState,
  ValidationResult,
  LegalMoveCandidate
} from './contract'

export interface RuleEngine {
  createInitialState(): GameState
  validateDraft(state: GameState, draft: MoveDraft): ValidationResult
  applyDraft(state: GameState, draft: MoveDraft, options?: { now?: number; id?: string }): GameState
  resolveTurn(state: GameState): GameState
  findLegalMove(state: GameState): LegalMoveCandidate | null
  hasLegalMove(state: GameState): boolean
}

export const sproutsRules: RuleEngine
```

设计意图：

- 外部只能依赖 `RuleEngine`，不能依赖几何或路径搜索的内部实现。
- 后续替换几何算法、合法走法搜索策略或胜负判定实现时，只要 facade 不变，其他模块无需改动。

### 5.2 `interaction` 对外契约

`interaction` 的统一公开抽象是 `GameSession`：

```ts
export type SessionKind = 'local-ai' | 'online-room'
export type SessionPhase =
  | 'booting'
  | 'waiting-input'
  | 'submitting'
  | 'waiting-remote'
  | 'opponent-thinking'
  | 'ended'
  | 'error'

export interface SessionSnapshot {
  kind: SessionKind
  phase: SessionPhase
  gameState: GameState
  localPlayerSide?: PlayerSide
  canSubmit: boolean
  lastValidation?: ValidationResult
  message?: string
}

export interface SubmitDraftResult {
  accepted: boolean
  validation?: ValidationResult
}

export interface GameSession {
  getSnapshot(): SessionSnapshot
  subscribe(listener: (snapshot: SessionSnapshot) => void): () => void
  submitDraft(draft: MoveDraft): Promise<SubmitDraftResult>
  restart(): Promise<void>
  dispose(): void
}
```

设计意图：

- 本地 AI 对战和在线房间对战都实现同一接口。
- 页面不再写 `if (online) ... else ...` 来切换不同流程。
- 差异通过 `SessionSnapshot.phase` 表达，而不是通过不同 API 表达。

### 5.3 AI 在 `interaction` 中的位置

AI 不作为 `rules` 的对外子系统暴露，而作为 `interaction` 的内部 driver：

```text
interaction/local/session
  └── uses interaction/ai/driver
          └── uses rules facade
```

设计意图：

- AI 不是规则本身，而是一种玩家驱动方式。
- 以后替换 AI 策略、远程 bot、托管玩家时，不影响规则模块和页面模块。

### 5.4 `rendering` 对外契约

`rendering` 对外暴露两类能力：展示模型和输入组件。

#### 展示模型

```ts
export interface BoardScene {
  nodes: RenderNode[]
  strokes: RenderStroke[]
  draft?: RenderDraft
  overlays: RenderOverlay[]
}

export interface BoardPresentationInput {
  gameState: GameState
  draft: MoveDraft | null
  lastValidation: ValidationResult | null
  viewport: { width: number; height: number }
  interactionDisabled: boolean
}

export function buildBoardScene(input: BoardPresentationInput): BoardScene
```

#### 输入组件约束

`BoardCanvas.vue` 应满足：

- 只接收 scene 和 disabled 等 props。
- 只通过事件抛出 `draft-change`、`submit`、`error`。
- 不直接读取 store、session、在线状态或 AI 状态。

设计意图：

- 视觉层只关心“如何展示”和“用户画了什么”。
- 提交去哪、轮到谁、是否在线，都由 `app` 与 `interaction` 负责。

### 5.5 在线协议契约

客户端与云函数之间的交互协议需要单独定义为共享契约，例如：

```ts
export interface SubmitMoveInput {
  roomId: string
  moveNo: number
  draft: MoveDraft
}

export interface SubmitMoveOutput {
  ok: boolean
  room?: RoomDocument
  reason?: string
}
```

要求：

- reason 集合稳定、可测试。
- 前端 client 和云函数 handler 共用协议定义。
- 更换 CloudBase 实现时不影响页面层和规则层。

---

## 6. 测试如何固定边界

测试按 3 层组织：

```text
tests/
├── architecture/   静态边界测试
├── contracts/      模块契约测试
└── integration/    少量装配测试
```

### 6.1 架构测试

建议新增：

```text
tests/architecture/
├── module-boundaries.test.ts
├── public-entrypoints.test.ts
└── runtime-isolation.test.ts
```

要固定的规则：

1. `rendering` 不能依赖 `interaction`。
2. `interaction` 不能依赖 `rendering`。
3. `rules` 不能依赖 `vue`、`pinia`、`@dcloudio/*`、`uni`、`wx`、`wx-server-sdk` 等 runtime。
4. `app` 只能依赖 `@/rules`、`@/rendering`、`@/interaction` 的公开入口。
5. `cloudfunctions` 只能依赖 `rules` 的公开入口和 `interaction/contracts`。

设计意图：

- 结构越界时直接红灯，而不是靠代码评审记忆约束。

### 6.2 `rules` 契约测试

建议新增：

```text
tests/contracts/rules-engine.contract.test.ts
```

重点固定：

- `createInitialState()` 的稳定盘面。
- `validateDraft()` 的 reason 语义。
- `applyDraft()` 的不可变性与状态推进。
- `resolveTurn()` 的胜负判断语义。
- 同输入同输出的确定性。

### 6.3 `interaction` 契约测试

建议新增：

```text
tests/contracts/game-session.contract.ts
tests/contracts/local-ai-session.test.ts
tests/contracts/online-room-session.test.ts
```

策略：

- 先写一套共享的 `GameSession` 契约测试。
- 再让本地 AI 会话和在线房间会话分别跑同一套断言。

固定的行为包括：

- 创建后能获取 `snapshot`。
- `subscribe()` 能收到状态变化。
- 合法提交会推进状态。
- 非法提交不会推进状态，并暴露 validation。
- 已结束状态不可继续提交。
- `dispose()` 后不再继续推送更新。

### 6.4 `rendering` 契约测试

建议新增：

```text
tests/contracts/board-scene.contract.test.ts
tests/contracts/board-input.contract.test.ts
```

固定的行为包括：

- 同样的展示输入生成同样的 `BoardScene`。
- `interactionDisabled` 只影响展示和交互，不篡改规则状态。
- `BoardCanvas` 只通过 emit 对外表达输入语义。
- `BoardCanvas` 不依赖 store / session。

### 6.5 在线协议契约测试

建议新增：

```text
tests/contracts/online-protocol.contract.test.ts
tests/cloudfunctions/submitMove.test.ts
```

固定的内容包括：

- `SubmitMoveInput` / `SubmitMoveOutput`。
- `STALE_MOVE`、`CONFLICT`、`NOT_YOUR_TURN`、规则校验失败等 reason 语义。
- 前后端对同一协议的兼容性。

### 6.6 装配集成测试

只保留少量高价值测试：

```text
tests/integration/
├── app-game-page.test.ts
└── app-room-flow.test.ts
```

职责：

- 验证页面能把 `GameSession` 与 `rendering` 正确接起来。
- 验证关键流程能在装配层打通。
- 不替代架构测试和契约测试。

---

## 7. 迁移路径

### 阶段 1：先建立模块壳和边界测试

新增：

```text
src/rules/index.ts
src/interaction/index.ts
src/interaction/contracts/
src/rendering/index.ts
tests/architecture/
```

做法：

- 先建立官方入口。
- 现有实现先通过 re-export 或 adapter 接到新入口。
- 架构测试先落地，先把“门禁”建起来。

### 阶段 2：把视觉层从流程状态中抽离

重点目标：

- `BoardCanvas.vue` 去掉 `useGameStore()`。
- 动画状态、禁用状态、草稿状态改为 props 输入。
- 用户行为统一通过 emit 抛出。
- 抽出 `buildBoardScene(...)` 和 `rendering/input/*`。

### 阶段 3：先落地本地 AI 的 `GameSession`

做法：

- 把 `localGameService.ts` 与本地 AI 对战流程收束为 `createLocalAiSession()`。
- 页面改为通过统一 session 提交草稿。
- AI 仅作为 session 内部 driver 使用 `rules`。

### 阶段 4：在线房间迁入同一套 session 契约

做法：

- 把 `cloudRoomService.ts`、`room` / `game` store 中的在线流程收束为 `createOnlineRoomSession()`。
- 抽出在线协议 DTO 与 reason 集。
- 云函数与前端共享同一套协议定义。

### 阶段 5：收缩 `app` 层并清理旧耦合

做法：

- 删除 `game store` / `room store` 的互相驱动。
- 页面只依赖三个模块的公开入口。
- 清理临时 adapter。
- 更新 README 与长期文档。

---

## 8. 风险与控制

| 风险 | 触发点 | 控制方式 |
|---|---|---|
| 重构过程中功能中断 | 一次性搬动太多文件 | 按阶段迁移，每阶段都保留可运行验证 |
| 边界回潮 | 页面或组件重新 import 模块内部实现 | 用架构测试阻止 |
| 本地/在线语义分叉 | 两种实现各自发展 | 用共享 `GameSession` 契约测试约束 |
| 前后端协议漂移 | DTO / reason 各写各的 | 抽出共享 `interaction/contracts` |
| 视觉层再次掺入业务状态 | 组件继续依赖 store / session | `rendering` 契约测试 + 禁止依赖 `interaction` |
| 规则层被运行时污染 | 临时直接使用 uni/wx API | `runtime-isolation` 测试阻止 |

---

## 9. 完成判定

本次重构完成时，需要同时满足：

- [ ] 存在 `rules` / `rendering` / `interaction` 三个明确模块。
- [ ] 页面不再直接依赖模块内部实现。
- [ ] `BoardCanvas` 不再直接依赖 store / session。
- [ ] 本地 AI 与在线房间都实现同一个 `GameSession`。
- [ ] 架构测试和契约测试能阻止模块边界被破坏。

---

## 10. 非目标

本次设计不要求：

- 在架构重构中顺手扩展新玩法。
- 重新设计 Sprouts 规则本身。
- 直接升级 AI 强度或引入完整求解器。
- 变更微信 / CloudBase 以外的部署目标。

这些变化只有在不破坏本设计边界前提下，才可以在后续单独规划。

---

## 11. 实施结果与长期约定

本次架构重构已落地为项目的长期默认结构：

- `src/rules`、`src/rendering`、`src/interaction`、`src/app` 分层生效，`src/pages/*` 仅保留 uni-app 路由壳层。
- 对外稳定入口固定为 `src/rules/index.ts`、`src/rendering/index.ts`、`src/interaction/index.ts`、`src/interaction/contracts/index.ts`。
- 规则、渲染、交互三层的依赖方向以 `tests/architecture/*` 和 `tests/contracts/*` 作为门禁；后续新增代码应优先依赖这些公共入口，而不是回跳到内部目录。
- `GameSession` 继续作为本地 AI 与在线房间的统一对局契约；云函数只消费 `src/rules` 与 `src/interaction/contracts`。
- 常用验证命令保持为 `npm test`、`npm run test:architecture`、`npm run test:contracts`、`npm run test:integration`、`npm run typecheck`、`npm run build:cloud`、`npm run build:mp-weixin`。
