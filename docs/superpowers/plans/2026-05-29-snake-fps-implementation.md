# Snake FPS Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan <plan-file>` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** 在独立目录 `snake-fps/` 中实现一个浏览器可玩的第一人称 3D 贪吃蛇成品，具备完整开始-游玩-失败-重开闭环、HUD 小地图、本地最高分，以及可验证的核心规则测试。

**Architecture:** 使用 Vite + TypeScript + Three.js 创建纯前端项目。游戏规则保持为离散网格贪吃蛇逻辑，渲染层使用 Three.js 做第一人称 3D 表现，并通过 HUD 和小地图增强可读性。规则层与渲染层严格分离，先保证逻辑可测，再叠加表现和体验。

**Tech Stack:** Vite, TypeScript, Three.js, Vitest, HTML/CSS, localStorage

**Repo Scope:** single repo (`/Users/wuke/code/vikata`)

---

## File Structure / Responsibility Map

### Production files
- Create: `snake-fps/package.json` — 项目依赖与脚本
- Create: `snake-fps/tsconfig.json` — TypeScript 配置
- Create: `snake-fps/vite.config.ts` — Vite 配置
- Create: `snake-fps/index.html` — 入口 HTML 与 HUD 容器
- Create: `snake-fps/src/main.ts` — 前端入口
- Create: `snake-fps/src/app/bootstrap.ts` — 游戏装配、生命周期与主循环
- Create: `snake-fps/src/game/core/types.ts` — 游戏核心类型定义
- Create: `snake-fps/src/game/core/constants.ts` — 网格尺寸、速度曲线、默认参数
- Create: `snake-fps/src/game/core/food.ts` — 食物生成逻辑
- Create: `snake-fps/src/game/core/snakeGame.ts` — 规则层主逻辑：推进、转向、碰撞、得分
- Create: `snake-fps/src/game/input/keyboard.ts` — 键盘输入与转向缓冲
- Create: `snake-fps/src/game/state/session.ts` — 开始/暂停/失败/重开状态机
- Create: `snake-fps/src/render/three/sceneRenderer.ts` — Three.js 场景初始化与帧渲染
- Create: `snake-fps/src/render/three/cameraController.ts` — 第一人称相机与插值/转向动画
- Create: `snake-fps/src/render/three/worldMeshes.ts` — 地面、边界、蛇身、食物的 3D 对象
- Create: `snake-fps/src/render/three/animation.ts` — 逻辑 tick 与渲染插值辅助
- Create: `snake-fps/src/ui/hud.ts` — 分数、长度、速度 HUD 更新
- Create: `snake-fps/src/ui/minimap.ts` — 小地图绘制
- Create: `snake-fps/src/ui/overlays.ts` — 开始、暂停、结算界面
- Create: `snake-fps/src/audio/sound.ts` — 轻量音效封装
- Create: `snake-fps/src/storage/highScore.ts` — 最高分存取
- Create: `snake-fps/src/styles/main.css` — 页面布局、HUD、视觉风格

### Test files
- Create: `snake-fps/tests/game/snakeGame.test.ts` — 核心规则测试
- Create: `snake-fps/vitest.config.ts` — 测试配置（如需要）

### Docs / config
- Modify: `docs/superpowers/specs/2026-05-29-snake-fps-design.md` — 仅在实现中发现必须回填的设计调整时更新
- Create: `snake-fps/README.md` — 子项目说明、运行方式、控制说明
- Modify: `.gitignore` — 如需要，忽略 `snake-fps/dist` 等产物

---

### Gate 1: Scaffold the standalone project and prove the toolchain works

**Goal:**
- 创建 `snake-fps/` 独立项目骨架
- 安装并配置 Vite / TypeScript / Three.js / Vitest
- 让开发与构建脚本可运行，为后续 TDD 和实现提供基础

**Files:**
- Create: `snake-fps/package.json`
- Create: `snake-fps/tsconfig.json`
- Create: `snake-fps/vite.config.ts`
- Create: `snake-fps/vitest.config.ts`
- Create: `snake-fps/index.html`
- Create: `snake-fps/src/main.ts`
- Create: `snake-fps/src/styles/main.css`
- Create: `snake-fps/README.md`
- Modify: `.gitignore`（仅在缺少对应忽略项时）

**Preconditions / Notes:**
- 新项目必须完全独立，不读取或复用 `connect-link/`、`sprouts/` 的实现。
- 尽量使用最小配置，避免引入 React、状态管理框架、重型 UI 库。

**Verification:**
- Run: `cd snake-fps && npm install`
- Expected: 依赖安装成功，无阻塞性错误
- Run: `cd snake-fps && npm run build`
- Expected: Vite 生产构建成功，生成 `dist/`
- Run: `cd snake-fps && npm run test -- --run`
- Expected: 测试命令可执行，即使此时只有占位测试也应稳定运行

**Continue when:**
- 项目骨架创建完成
- 构建与测试命令都可运行

**Stop and report when:**
- 需要额外引入未在 spec 中提到的大型框架
- Vite / Three.js 基础脚手架在本机环境下无法正常安装或构建

- [ ] Step 1: 创建最小 Vite + TS 工程文件
- [ ] Step 2: 配置 lint/test/build 脚本的最小可用版本
- [ ] Step 3: 运行安装与构建命令确认基础环境正常
- [ ] Step 4: 为后续规则测试准备 Vitest 配置

### Gate 2: Build the game rules with TDD before any 3D rendering

**Goal:**
- 先用测试驱动实现贪吃蛇规则层
- 确保移动、转向、食物、碰撞、加速逻辑独立可靠

**Files:**
- Create: `snake-fps/src/game/core/types.ts`
- Create: `snake-fps/src/game/core/constants.ts`
- Create: `snake-fps/src/game/core/food.ts`
- Create: `snake-fps/src/game/core/snakeGame.ts`
- Create: `snake-fps/src/game/state/session.ts`
- Create: `snake-fps/src/game/input/keyboard.ts`（如规则测试需要输入缓冲接口，可先做最小版）
- Create/Modify: `snake-fps/tests/game/snakeGame.test.ts`

**Preconditions / Notes:**
- 严格执行 TDD：每个行为先写失败测试，再写最小实现。
- 规则层不得依赖 DOM 或 Three.js。
- 优先保证数据结构简单清晰，避免过早抽象。

**Verification:**
- Run: `cd snake-fps && npm run test -- --run tests/game/snakeGame.test.ts`
- Expected: 新增测试先失败，再在实现后全部通过
- Run: `cd snake-fps && npm run test -- --run`
- Expected: 全部测试通过

**Continue when:**
- 规则层支持完整一局蛇游戏的核心闭环
- 测试覆盖初始状态、移动、转向、食物、增长、撞边界、撞自身、速度递增

**Stop and report when:**
- 需要为了测试而将 Three.js 或 DOM 耦合进规则层
- 核心玩法必须改动到超出已确认 spec 才能成立

- [ ] Step 1: 为初始状态与自动前进编写失败测试并验证失败原因正确
- [ ] Step 2: 实现最小规则逻辑使测试通过
- [ ] Step 3: 为左右转、禁止非法反向/重复输入（若有）补充失败测试并实现
- [ ] Step 4: 为吃食物、增长、计分、重生食物写失败测试并实现
- [ ] Step 5: 为撞边界、撞自身、速度递增写失败测试并实现
- [ ] Step 6: 运行完整规则测试套件确认稳定通过

### Gate 3: Render a playable first-person 3D scene from the rule state

**Goal:**
- 创建 Three.js 场景并把规则层状态渲染为第一人称 3D 画面
- 玩家可以实际看到场地、边界、蛇身、食物，并随游戏状态更新

**Files:**
- Create: `snake-fps/src/render/three/sceneRenderer.ts`
- Create: `snake-fps/src/render/three/cameraController.ts`
- Create: `snake-fps/src/render/three/worldMeshes.ts`
- Create: `snake-fps/src/render/three/animation.ts`
- Modify: `snake-fps/src/main.ts`
- Modify: `snake-fps/src/app/bootstrap.ts`
- Modify: `snake-fps/src/styles/main.css`

**Preconditions / Notes:**
- 渲染层只消费规则层状态，不改写规则判断。
- 第一人称镜头应略高于蛇头中心，保证可读性。
- 先求可玩，再做精修，不在此 gate 引入复杂 shader 或重后处理。

**Verification:**
- Run: `cd snake-fps && npm run build`
- Expected: 构建通过
- Run: `cd snake-fps && npm run dev`
- Expected: 开发服务器正常启动，可在浏览器看到基础 3D 场景和随 tick 更新的蛇

**Continue when:**
- 第一人称 3D 画面已能跟随规则层推进
- 转向和前进视觉与逻辑状态一致

**Stop and report when:**
- 相机方案导致无法读清前方空间且简单调参无法缓解
- 需要引入重大第三方渲染框架替换 Three.js

- [ ] Step 1: 搭建 Three.js renderer、scene、camera、基础灯光
- [ ] Step 2: 创建地面、边界、食物、蛇身的最小 3D 表现
- [ ] Step 3: 将规则层状态映射为 3D 对象更新
- [ ] Step 4: 为移动和转向添加插值，使视觉顺滑但判定仍以逻辑层为准
- [ ] Step 5: 启动本地开发环境并进行首次可玩性检查

### Gate 4: Add input buffering, HUD, minimap, overlays, and local high score

**Goal:**
- 完成玩家交互闭环和信息层
- 让游戏具备开始、暂停、失败、重开、HUD、小地图、本地最高分

**Files:**
- Modify: `snake-fps/src/game/input/keyboard.ts`
- Modify: `snake-fps/src/game/state/session.ts`
- Create: `snake-fps/src/ui/hud.ts`
- Create: `snake-fps/src/ui/minimap.ts`
- Create: `snake-fps/src/ui/overlays.ts`
- Create: `snake-fps/src/storage/highScore.ts`
- Modify: `snake-fps/index.html`
- Modify: `snake-fps/src/styles/main.css`
- Modify: `snake-fps/src/app/bootstrap.ts`

**Preconditions / Notes:**
- 输入系统应支持低延迟转向，并避免同一 tick 中的异常多次转向。
- 小地图应简洁可读，不遮挡主画面重点。
- UI 逻辑尽量薄，状态仍以 session/game state 为准。

**Verification:**
- Run: `cd snake-fps && npm run build`
- Expected: 构建通过
- Run: `cd snake-fps && npm run dev`
- Expected: 浏览器中可以开始、暂停、失败、重开；HUD 与小地图实时更新；最高分在刷新后保留

**Continue when:**
- 游戏拥有完整 UI 闭环，玩家无需开发者工具即可完成多局游玩

**Stop and report when:**
- 需要引入额外 UI 框架才能完成基础 HUD/overlay
- 小地图在当前视觉方向下无法提供有效辅助，需要变更产品方向

- [ ] Step 1: 实现键盘输入缓冲与会话状态转换
- [ ] Step 2: 创建分数、长度、速度 HUD 与开始/暂停/结算 overlay
- [ ] Step 3: 实现小地图并绑定规则层状态
- [ ] Step 4: 接入 localStorage 最高分逻辑
- [ ] Step 5: 浏览器中连玩多局，确认状态流转稳定

### Gate 5: Polish feedback, audio, balance, and playable feel

**Goal:**
- 补足成品质感：音效、反馈、速度曲线、可读性、重开节奏
- 让项目从“能跑”提升到“好玩、愿意再玩一局”

**Files:**
- Create: `snake-fps/src/audio/sound.ts`
- Modify: `snake-fps/src/render/three/sceneRenderer.ts`
- Modify: `snake-fps/src/render/three/worldMeshes.ts`
- Modify: `snake-fps/src/render/three/cameraController.ts`
- Modify: `snake-fps/src/ui/overlays.ts`
- Modify: `snake-fps/src/ui/hud.ts`
- Modify: `snake-fps/src/styles/main.css`
- Modify: `snake-fps/src/app/bootstrap.ts`
- Modify: `snake-fps/src/game/core/constants.ts`

**Preconditions / Notes:**
- 仅做服务成品体验的精修，不扩展范围到道具、敌人、多模式。
- 优先提升可读性与反馈，不做高风险炫技效果。

**Verification:**
- Run: `cd snake-fps && npm run build`
- Expected: 构建通过
- Run: `cd snake-fps && npm run test -- --run`
- Expected: 规则测试保持全绿
- Manual: 在浏览器连续完成至少 5 局试玩
- Expected: 无明显软锁、镜头错位、食物异常生成、重开失败或输入失效

**Continue when:**
- 音效和视觉反馈完整
- 难度节奏合理，试玩体验达到“成品可交付”

**Stop and report when:**
- 为了解决体验问题需要新增未批准的大型玩法机制
- 性能问题在合理简化后仍导致无法正常游玩

- [ ] Step 1: 增加开始、吃食物、失败音效与对应视觉反馈
- [ ] Step 2: 调整速度曲线、镜头平滑参数、边界/食物可读性
- [ ] Step 3: 优化开始与结算体验，确保快速重开顺手
- [ ] Step 4: 进行至少 5 局人工试玩并根据结果做小范围调优

### Gate 6: Final verification and documentation promotion

**Goal:**
- 在声明完成前给出可验证证据
- 完成项目文档，确保后续进入该目录即可运行与理解

**Files:**
- Modify: `snake-fps/README.md`
- Modify: `docs/superpowers/specs/2026-05-29-snake-fps-design.md`（仅在实现与设计存在必要偏差时）

**Preconditions / Notes:**
- 遵循 verification-before-completion：先跑验证，再宣称完成。
- README 应只描述 `snake-fps/` 子项目，不引用其他目录内容。

**Verification:**
- Run: `cd snake-fps && npm run test -- --run`
- Expected: 全部测试通过
- Run: `cd snake-fps && npm run build`
- Expected: 生产构建通过
- Manual: `cd snake-fps && npm run dev` 后在浏览器实际游玩
- Expected: 开始、游玩、失败、重开、本地最高分、HUD、小地图全部可用

**Continue when:**
- 验证命令通过
- README 足以让新读者安装、启动、操作、理解游戏特性

**Stop and report when:**
- 核心验证仍失败
- 实现与 spec 有重大偏差且无法通过文档更新合理解释

- [ ] Step 1: 更新子项目 README，写明运行方式与控制说明
- [ ] Step 2: 运行完整测试与构建验证
- [ ] Step 3: 做最终人工试玩清单确认
- [ ] Step 4: 仅在验证成功后再对外宣称成品完成
