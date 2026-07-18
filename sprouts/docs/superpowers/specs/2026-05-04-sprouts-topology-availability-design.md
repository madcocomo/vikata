# Sprouts 可行动作拓扑判定重构设计文档

> **状态：已废弃。** 本文的固定棋盘、边界附着、视觉净空和 V1 兼容假设已由 [`2026-07-13-sprouts-vector-geometry-redesign.md`](./2026-07-13-sprouts-vector-geometry-redesign.md) 的无边界零宽 V2 设计取代。本文仅保留历史背景，不应作为当前实现依据。

## 1. 背景

当前规则引擎把两个本应分离的问题耦合在了一起：

1. **拓扑存在性判断**：当前局面中，是否存在一条合法连接，使下一方仍然有合法走法。
2. **具体走法校验**：玩家实际画出的这条折线，是否与已有线/点相交，是否满足新芽点位置与度数限制。

现有 `src/rules/engine/availability.ts` 通过“枚举少量候选折线 + 调用 `validateMoveDraft()` 验证”的方式回答问题 1。这会导致：

- `hasLegalMove()` 不是在判断“是否存在合法连接”，而是在判断“当前候选生成器有没有搜到一条具体折线”；
- `finishTurnOrDetectWinner()` 的正确性依赖几何候选路径搜索覆盖率；
- AI 候选生成与终局判定共享同一套“折线搜索器”，把 correctness 与 route synthesis 耦合在一起；
- 复杂局面下会出现 **假阴性**：明明存在合法连接，却被误判为“下一方已无合法走法”。

用户报告的截图案例正属于这一类：存在可从封闭区域外侧绕行的合法连接，但当前实现因为没有搜到代表性折线，提前判负。

---

## 2. 目标

本次重构的目标不是单纯补强网格寻路，而是修正规则层职责边界：

1. **把“是否存在合法连接”与“这条具体折线是否合法”彻底分离。**
2. **让终局判定只依赖拓扑可达性，不依赖折线候选搜索。**
3. **保留现有 `GameState` / `MoveDraft` / 云函数契约，避免无关层面扩散修改。**
4. **让 AI 先基于拓扑可连接端点对思考，再为这些端点对生成代表性走法。**
5. **将“找不到代表性折线”定义为 route synthesis 问题，而不是规则证明“无路可走”。**

非目标：

- 不改动页面交互模型；
- 不引入新的外部依赖；
- 不把整个状态模型重写成纯拓扑主表示；
- 不在这次变更中实现完整博弈求解器。

---

## 3. 已确认设计决策

| 主题 | 决策 |
|---|---|
| 终局判定依据 | 改为拓扑可连接性，不再依赖候选折线搜索 |
| 具体折线校验 | 继续由 `validateMoveDraft()` 基于真实坐标负责 |
| 对外状态契约 | `GameState` / `MoveDraft` / 云函数输入输出保持兼容 |
| AI 候选来源 | 先枚举拓扑合法端点对，再尝试为端点对生成代表性 draft |
| 搜索失败语义 | route synthesis 失败 ≠ 无合法走法；不能用于判终局 |
| 实施范围 | 仅在 `src/rules` 与依赖其 availability API 的 AI/终局逻辑中调整 |

---

## 4. 核心设计

### 4.1 两层规则能力分离

#### A. 拓扑层：回答“是否存在合法连接”

新增内部拓扑分析能力，基于当前平面嵌入回答：

- 哪些活点对处于同一可连接区域（face / region）；
- 当前是否还存在至少一个可连接端点对；
- 某个节点是否还允许自环；
- 终局判定应否结束。

这一层不关心玩家实际画成什么折线，也不尝试枚举“所有可能画法”。

#### B. 几何层：回答“这条具体折线是否合法”

保留 `validateMoveDraft(state, draft)` 的职责：

- 检查端点吸附；
- 检查度数；
- 检查越界；
- 检查 sprout 点是否位于线中间；
- 检查与已有线/点是否相交、相触；
- 检查是否自交。

这一层只验证**用户已经画出来的那一条线**，不再承担“证明当前局面无路可走”的职责。

---

### 4.2 拓扑模型

拓扑层从现有 `GameState` 派生，不改变对外数据结构。

#### 4.2.1 嵌入归一化

从 `GameState` 派生一个内部嵌入表示：

1. 以棋盘矩形边界作为显式外框；
2. 对距离棋盘边界不足端点净空的芽点，增加内部“边界附着”连接，把该芽点视作与对应边界连通，避免把实际上已被边界封死的窄缝误判为可绕行；
3. 将每条 stroke 在 sprout 点处显式切分为两段；
4. 将 polyline 的折点保留为嵌入辅助顶点；
5. 生成一个平面直线图（planar embedded segment graph）。

这样可把“曲线”转化为**已知平面嵌入**，用于后续 face / region 分析。

#### 4.2.2 区域（face / region）推导

在归一化嵌入上推导棋盘矩形内部的区域结构：

- 识别边界环与外部区域；
- 在存在洞（holes）或多个断开连通分量时，将属于同一连通开区域的边界环归并到同一个 region；
- 维护每个 region 与哪些边界节点/内部孤立节点相关联。

这里的 region 表示“在不穿过任何已有线、点、矩形边界的前提下，可连续绘制的开区域”。

#### 4.2.3 节点与 region 关联

对每个节点记录其可接入的 region 集合：

- **度数大于 0 的节点**：通过其在嵌入边界上的出现位置，获得 incident regions；
- **度数为 0 的节点**：通过 point-in-region 判断其位于哪个 region；
- **自环资格**：节点若 `remainingDegree >= 2`，则可在其任一 incident region 内进行自环。

#### 4.2.4 可连接性规则

- **不同节点 `a !== b`**：若 `remainingDegree(a) >= 1`、`remainingDegree(b) >= 1`，且存在某个 region 同时 incident 到 `a` 与 `b`，则它们拓扑上可连接。
- **自环 `a === a`**：若 `remainingDegree(a) >= 2`，且存在某个 incident region，则自环拓扑上可行。

这套判定直接回答“是否存在一条合法连接”，不再依赖候选折线枚举。

---

### 4.3 代表性走法生成降级为辅助能力

保留几何 route synthesis，但重新定义其职责：

- 输入：一个**已知拓扑合法**的端点对；
- 输出：一条可提交的代表性 `MoveDraft`；
- 主要服务于 AI 自动落子与调试；
- 不再参与 `hasLegalMove()` 与终局证明。

这意味着：

- `hasLegalMove()` 只需要问“是否存在 connectable pair”；
- AI 先拿到拓扑合法端点对，再调用 draft builder；
- 若某个端点对 draft builder 失败，AI 继续尝试其他拓扑合法端点对；
- 若所有 draft builder 都失败但拓扑仍报告存在合法端点对，应视为 route synthesis bug，需要显式暴露，而不是直接判终局。

---

## 5. 模块变更

### 5.1 `src/rules`

#### 新增内部模块

建议新增：

```text
src/rules/topology/
  normalizeEmbedding.ts     从 GameState 派生平面嵌入
  regions.ts                推导 region / boundary / holes
  reachability.ts           节点与 region 关联、端点对可连接判定
  types.ts                  拓扑内部类型
```

如最终实现更适合放在 `engine/` 下，也必须保持其为 `rules` 内部能力，不向外部层暴露几何细节。

#### 修改现有模块

- `src/rules/engine/availability.ts`
  - 改为基于拓扑可连接性枚举端点对；
  - `hasLegalMove()` 不再依赖具体 draft 搜索；
  - `findLegalMove()` 变为“找一个拓扑合法端点对，并为其尝试合成代表性 draft”的辅助函数。

- `src/rules/engine/result.ts`
  - 继续调用 `hasLegalMove()`；
  - 但其正确性将来自拓扑层，而不是折线路径猜测。

- `src/rules/geometry/grid.ts`
  - 降级为 route synthesis / path builder 的候选实现；
  - 不再承担终局判断语义。

### 5.2 `src/interaction/ai`

- `generateAICandidates()`
  - 基于拓扑合法端点对生成候选；
  - 对每个端点对尝试合成一个或多个代表性 draft。

- `selectAIMove()` / `getAIMoveDraft()`
  - 当 route synthesis 失败时继续尝试其他拓扑合法端点对；
  - 不得把“没有合成出 draft”解释为“当前必败”。

- `createLocalAiSession.ts`
  - 保持当前 session 契约；
  - 但 `!draft` 的兜底逻辑不能再依赖旧的 availability 语义。

---

## 6. 运行时数据流

### 6.1 用户提交实际画线

1. 用户在 UI 中自由绘制一条折线；
2. 生成 `MoveDraft`；
3. `validateMoveDraft(state, draft)` 基于真实坐标验证该线是否合法；
4. 若合法则 `applyMove()`；
5. 落子后由 `finishTurnOrDetectWinner()` 基于拓扑 availability 判断下一方是否还有连接。

### 6.2 AI 落子

1. 基于拓扑层枚举 connectable endpoint pairs；
2. 对每个 pair 调用 route synthesis 生成代表性 draft；
3. 用 `validateMoveDraft()` 做最终确认；
4. 对合法 draft 评分并选步；
5. 若所有 pair 的 route synthesis 都失败，但拓扑层仍报告存在可连 pair，则返回内部不一致错误，而不是判终局。

### 6.3 云函数

云函数侧继续复用：

- `validateMoveDraft()` 验证提交的具体走法；
- `applyMove()` 更新棋局；
- `finishTurnOrDetectWinner()` 做终局判定。

由于对外 `GameState` 和 `MoveDraft` 不变，在线契约无需重写。

---

## 7. 测试策略

### 7.1 回归测试

新增一个最小回归局面，覆盖用户截图对应的 bug：

- 当前局面拓扑上仍存在可连接点对；
- 旧实现会误报 `hasLegalMove() === false`；
- 新实现必须返回 `true`；
- `finishTurnOrDetectWinner()` 不得提前结束。

### 7.2 拓扑层单元测试

覆盖以下场景：

1. 初始 3 点局面：有合法走法；
2. 单一屏障把唯一活点对分隔到不同 region：无合法走法；
3. 外侧同一 region 绕行：必须判定为有合法走法；
4. 断开连通分量共享同一外部 region：跨分量仍可连接；
5. 孤立点在封闭环内部：只能与同 region 内节点连；
6. 自环资格仅由 region incident + degree 决定。

### 7.3 几何层回归测试

现有 `validateMoveDraft()` 测试继续保留，确保：

- 新拓扑层不会放松真实坐标相交校验；
- 玩家如果画出一条具体非法折线，依然会被拒绝。

### 7.4 AI / session / cloudfunction 合同测试

需要补充或调整：

- AI 在“外侧可绕”的局面下不会把局面误判为终局；
- 本地 AI session 在该局面能继续推进，或在 route synthesis 异常时给出明确失败，而不是直接判负；
- 云函数在合法提交后仍按拓扑层判定下一方是否结束。

---

## 8. 风险与控制

### 风险 1：region 推导复杂度高于当前 grid 搜索

控制：

- 限制本次重构范围，只在 `src/rules` 内新增拓扑推导；
- 保持对外 API 尽量稳定；
- 通过回归测试锁定行为，避免大规模联动重写。

### 风险 2：AI 仍可能因 route synthesis 不足而卡住

控制：

- 先修正 correctness：终局判定与 AI 可行性判断不再耦合；
- 再把 route synthesis 失败显式标记为独立问题，而不是判终局；
- 允许后续单独增强 representative path builder，而不动拓扑层。

### 风险 3：拓扑层与几何层对同一局面的理解不一致

控制：

- 所有 route synthesis 结果必须再次经过 `validateMoveDraft()`；
- 对“拓扑 says yes / synthesis says no”的场景增加专门测试与错误分支。

---

## 9. 预期收益

重构完成后，规则引擎将恢复更合理的职责划分：

- **拓扑层**负责证明“有没有合法连接存在”；
- **几何层**负责验证“这条具体线是否合法”；
- **终局判定**不再依赖候选折线搜索覆盖率；
- **AI** 不再把 route synthesis 问题误当成规则问题；
- 未来如需增强 AI 画线能力，可单独改 draft builder，而不动终局与可达性判断。

这会比继续补丁式扩充 grid / bent-path 搜索更接近 Sprouts 的真实规则结构，也更符合 `rules` 模块应有的边界。
