# Sprouts（芽点游戏）

Sprouts 是一种由 John H. Conway 与 Michael S. Paterson 在 20 世纪 60 年代于剑桥大学发明的两人纸笔博弈。玩法简单但包含丰富的拓扑/平面图论性质，既适合入门娱乐，也常用于数学探究与编程练习。

## 基本规则（普通制，最后一步者胜）
- 开局：在纸上先画 n 个点（n ≥ 2 通常更有趣）。
- 轮流走子：在你的回合里完成两件事：
  1) 画一条不与任何已有线相交或接触的曲线，连接两个点（也可从某点连回自身）。
  2) 在这条新线段上的任意位置添加一个新点（不能放在端点处；新点把该线段分成两段）。
- 度数限制：任何点的连线条数最多为 3。
  - 自连视为该点连接了两条线。
  - 新添的点视为已经占用 2 条连线额度（位于线段中间的两侧）。
- 线段不得穿过任何已有的线或点；每条线只能在两个端点处接触点，不能沿线中途再次触碰某个点。
- 无法再画出合法连线的一方判负（普通制：最后一步者胜；见下文“反常制”）。

提示：达到 3 条连线的点称为“死点”（不能再用作端点）；其余为“活点”。

## 反常制（misère）
- 规则同上，但胜负相反：最后一步者负。

## 数学性质与直觉
- 记开局有 n 个点，则整盘对局的步数 m 满足：2n ≤ m ≤ 3n − 1。
  - 直觉：每步使用两个“生命”（两端各消耗 1 条可用连线），同时新增的中点自带 2 条已占用连线，只剩 1 条“生命”，因此全局“生命”数每步净减 1，故对局必定终止且步数有上界。
- 策略层面常围绕“步数奇偶”展开：
  - 划分空间区域通常会缩短对局（趋近下界 2n）。
  - 保持整体连通并制造额外“无用死点”（有时称 pharisees）往往拉长对局（趋近上界 3n − 1）。

## 变体：Brussels Sprouts（孢子甘蓝）
- 初始不是点，而是若干个“十字”（每个十字有 4 个自由端）。
- 每步连接两个自由端，且在新线中画一短划，产生两个新的自由端；同样禁止相交。
- 若初始有 n 个十字，则总步数恒为 5n − 2；因而仅由初始奇偶决定胜负。

## 快速上手
- 建议从 3 个点开局练习；保持线条弯曲可规避相交。
- 想拉长对局：尽量保持单一连通团，延缓形成封闭区域。
- 想缩短对局：主动切割出小区域，压缩可行动作。

## 参考资料
- Wikipedia: Sprouts（英文，含规则、分析与变体）
  - https://en.wikipedia.org/wiki/Sprouts_(game)
- NRICH: Sprouts explained（图文示例与若干证明思路）
  - https://nrich.maths.org/articles/sprouts-explained
- Pencil and Paper Games: Sprouts（简洁规则与示例）
  - http://www.papg.com/show?1TMQ

注：本 README 为对公开资料的中文归纳与转述，建议查阅上述链接获取更完整的背景与证明。

## v1 微信小程序实现

本目录现在包含一个 uni-app + Vue 3 + TypeScript 的 Sprouts 微信小程序实现，v1 固定 3 个初始点，支持：

- 人机对战入口、本地启发式 AI 与统一 `GameSession` 对局契约。
- 好友房间入口、房间码/分享路径、CloudBase 云函数源码。
- Canvas 自由拖线、端点吸附、当前线重画/失败重试。
- 纯 `src/rules` 规则引擎：拓扑可行动作判定、具体折线几何校验、度数校验、落子应用、自动胜负判断。
- `src/rendering` 棋盘渲染与输入映射模块，独立于 Pinia / CloudBase / 对局编排。
- `src/interaction` 本地 AI、在线房间客户端、共享 DTO / reason contract，以及本地/在线 `GameSession` 实现。
- 云函数 `submitMove` 复用 `src/rules` 与 `src/interaction/contracts` 做服务端权威校验。

### 安装与本地验证

```bash
npm install
npm test
npm run typecheck
npm run build:cloud
npm run build:mp-weixin
# 或一次性运行
npm run verify
```

常用脚本：

| 脚本 | 用途 |
|---|---|
| `npm test` | 运行全部 Vitest 测试。 |
| `npm run test:architecture` | 只运行模块边界 / public entrypoint / runtime isolation 测试。 |
| `npm run test:contracts` | 只运行 rules / rendering / session / online contract 测试。 |
| `npm run test:integration` | 只运行 app 层接线与 host wrapper 集成测试。 |
| `npm run typecheck` | 运行 `vue-tsc --noEmit` 类型检查。 |
| `npm run build:cloud` | 将 `cloudfunctions/src/*` 打包到 `cloudfunctions/dist/*`。 |
| `npm run build:mp-weixin` | 构建微信小程序产物到 `dist/build/mp-weixin`。 |
| `npm run dev:mp-weixin` | 启动微信小程序开发构建；长时间运行时建议放入 tmux。 |

### 微信/CloudBase 配置

仓库不会提交真实 appid、CloudBase envId 或密钥。首次联调在线房间前需要本地配置：

1. 在 `src/manifest.json` 的 `mp-weixin.appid` 中填入本地开发用 appid（不要提交真实值）。
2. 在 `src/interaction/online/cloudInit.ts` 本地填入或注入 CloudBase envId（不要提交真实值）。
3. 运行 `npm run build:cloud`，用微信开发者工具上传 `cloudfunctions/dist` 下的云函数。
4. 确认云数据库存在 `rooms` 集合。
5. 使用两个微信开发者工具账号/设备测试创建房间、分享加入、轮流提交走法。

### 代码结构

```text
src/rules/                 纯 TypeScript 规则域；无 Vue / Pinia / uni-app / CloudBase 依赖
src/rendering/             棋盘 scene、输入映射、BoardCanvas 与展示组件
src/interaction/           本地 AI、在线房间客户端、GameSession、共享 contracts
src/app/                   页面组合层、app-only stores、composables
src/pages/                 uni-app 路由 host wrappers；仅转发到 src/app/pages/*
cloudfunctions/src/        CloudBase 云函数 TypeScript 源码
scripts/build-cloudfunctions.mjs  云函数 esbuild 打包脚本
tests/                     architecture / contracts / integration / cloudfunctions 测试
```

### 架构边界规则

- `src/rules` 只能依赖自身；保持纯函数与纯类型，不引入 Vue、Pinia、uni-app、wx 或 CloudBase。
- `src/rendering` 只能依赖 `@/rules` 公共 API 与自身文件，不接触 store / session / online transport。
- `src/interaction` 负责本地 AI、在线房间客户端与 `GameSession`，不依赖渲染实现。
- `src/app` 是唯一页面组合层；页面、app stores、composables 只允许通过 `@/rules`、`@/rendering`、`@/interaction` 公共入口接线。
- `src/pages/*` 仅作为 uni-app 路由壳层存在；真实页面逻辑位于 `src/app/pages/*`。
- `cloudfunctions/src` 只允许依赖 `src/rules` 与 `src/interaction/contracts`，不接触 app / rendering 代码。
- 这套边界与演进依据记录在 `docs/superpowers/specs/2026-05-04-sprouts-architecture-boundaries-design.md`；后续涉及分层、入口或依赖方向的变更，优先更新该设计文档。

### v1 已知限制

- 终局判定与 `hasLegalMove()` 已改为基于拓扑可连接性，不再把候选折线搜索当作“是否存在合法走法”的证明。
- AI 的代表性走法生成仍是工程化路径合成；若拓扑上仍有合法走法但当前合成器无法产出具体 `MoveDraft`，会显式报出 AI 错误而不是误判终局。
- 在线对战需要开发者本地配置 appid/envId 后才能在微信开发者工具或真机验证。
- v1 不包含随机匹配、历史战绩、复盘、反常制或可选初始点数。
