# Sprouts 项目

## 项目标识

- **名称**：Sprouts（芽点游戏）
- **技术栈**：uni-app、Vue 3、TypeScript、Pinia、Vitest、CloudBase
- **当前状态**：GameState V2 无边界矢量实现

## 产品范围

- 固定三个初始理想点，普通制。
- 本地人机与 CloudBase 好友房间共用规则内核和 `GameSession`。
- Canvas 空闲平移/缩放/适应全部；画线期间 Camera 锁定。
- 屏幕空间软排斥实时可见，预览折线与提交折线一致。
- V1 房间不迁移，统一拒绝为 `UNSUPPORTED_STATE_VERSION`。

## 当前架构

```text
src/app             页面与 Pinia 装配
  ↓ public entrypoints
src/rendering       Camera、world scene、Canvas、输入辅助
src/interaction     GameSession、AI driver、在线协议/client
  ↓
src/rules           V2 状态、稳健几何、faces、availability、routing
  ↑
cloudfunctions      服务端权威校验、应用走法、终局与版本守卫
```

长期依赖边界：

- `rules` 是纯 TypeScript，不依赖 Vue、Pinia、uni、wx 或 CloudBase。
- `rendering` 只依赖 `@/rules` 公共入口；Camera 和屏幕常量只存在于该层。
- `interaction` 不依赖 rendering；AI 使用共享 face analysis 和权威校验。
- `app` 只通过 `@/rules`、`@/rendering`、`@/interaction` 公共入口装配。
- 云函数只消费 rules 与 interaction contracts。

## V2 权威不变量

1. `GameState.schemaVersion === 2`，状态包含理想节点和零宽 `VectorEdge`，不包含棋盘边界、Camera、显示宽度或派生 topology。
2. 每步以 `PathLocation(segmentIndex, t)` 定位新芽点，并拆成两条边；不存在并行保存的旧 `strokes`。
3. 相交、接触、共线和点在线上使用 `robust-predicates` 包装的零宽语义，不使用视觉净空。
4. face analysis 从不可变状态派生并以 `WeakMap<GameState, VectorAnalysis>` 缓存。
5. availability 只回答共享 face 的端点对；路线合成失败不是“无合法走法”。
6. AI 路线必须通过 `validateMoveDraft()`；异常进入 `recoverable-error` 并可重试。
7. Room 与 GameState 都是 V2；客户端和云函数在深层处理前执行版本守卫。

## 验证

```bash
npm test
npm run typecheck
npm run build:cloud
npm run build:mp-weixin
npm run verify
```

细分脚本：`test:architecture`、`test:contracts`、`test:integration`。长时间命令必须在项目命名的 tmux session 中运行。

## 本地配置安全

`src/manifest.json` 的 appid 与 `src/interaction/online/cloudInit.ts` 的 envId 仅供本地联调，禁止暂存或提交。项目与 `vikata/` 下其他子目录完全隔离。
