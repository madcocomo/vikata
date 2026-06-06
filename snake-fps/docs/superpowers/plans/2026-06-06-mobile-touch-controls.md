# 手机操作模式适配 Implementation Plan

> **Execution model:** This plan is designed for a single continuous executor. Start it with `/run-plan <plan-file>` after approval. The runner creates task branches for the touched repo(s), keeps status in `.pi/runs/...`, and only stops early for explicit stop conditions.

**Goal:** 为 Snake FPS 添加手机触屏操作支持（滑屏转向 + 点击左右侧转向 + 虚拟按钮），同时保留键盘操作不变。

**Architecture:** 新建 `TouchController` 类，复用 `KeyboardController` 的绑定接口模式；新建 `TouchControls` UI 组件渲染虚拟按钮；CSS 实现响应式隐藏/显示。键盘与触屏输入完全独立、可共存。

**Tech Stack:** TypeScript, Vite, Vitest, Three.js

**Repo Scope:** single repo — `snake-fps/`

---

## File Structure / Responsibility Map

### New files
- `src/game/input/touch.ts` — 触屏输入控制器，处理 touchstart/touchmove/touchend 事件
- `src/ui/touch-controls.ts` — 虚拟按钮 UI 组件，渲染开始/暂停按钮

### Modified files
- `index.html` — 添加虚拟按钮容器 HTML 结构
- `src/styles/main.css` — 添加 `.touch-controls` 样式，桌面端隐藏
- `src/app/bootstrap.ts` — 导入并初始化 `TouchController`

### Test files
- `tests/game/touch.test.ts` — TouchController 行为测试
- `tests/ui/touch-controls.test.ts` — TouchControls UI 组件测试

---

## Gate 1: 创建 TouchController 触屏输入控制器

**Goal:**
实现触屏输入的核心逻辑：滑屏转向、点击左右侧转向，绑定到已有的 `RelativeTurn` 类型和回调接口。

**Files:**
- Create: `src/game/input/touch.ts`
- Test: `tests/game/touch.test.ts`

**Preconditions / Notes:**
- 参考 `src/game/input/keyboard.ts` 的接口设计模式，保持一致性
- 接口签名：
  ```typescript
  export interface TouchBindings {
    onTurn: (turn: RelativeTurn) => void;
    onPrimaryAction?: () => void;
    onPauseToggle?: () => void;
    target?: Element | Window;
    swipeThreshold?: number;  // 滑动检测阈值，默认 40
    tapTopZoneHeight?: number; // 顶部按钮区域高度占比，默认 0.12
  }
  ```
- **滑屏转向算法：** 记录 `touchstart` 的 `clientX`，`touchend` 的 `clientX`，差值绝对值 > 阈值才触发。向右滑 → `'right'`，向左滑 → `'left'`。只在非顶部区域触发滑屏。
- **点击左右侧：** 记录 `touchstart` 的 `clientX`，如果 X < viewport 宽度 * (1 - 顶部区域占比) / 2 即左侧，触发左转；右侧触发右转。顶部区域内不触发转向。
- **事件委托：** 监听 `window` 或 `target` 上的 `touchstart` + `touchend`。不监听 `touchmove`（滑屏只在 end 时判断），避免浏览器默认滚动。

**Verification:**
- Run: `npx vitest run tests/game/touch.test.ts`
- Expected: 所有测试 PASS

**Continue when:**
- TouchController 测试全部通过

**Stop and report when:**
- 测试无法在本地通过

- [ ] Step 1: 编写 `tests/game/touch.test.ts` — 测试滑屏左转、滑屏右转、点击左侧左转、点击右侧右转、顶部区域不触发转向、滑动阈值过滤、dispose 清理
- [ ] Step 2: 运行测试确认失败（Vitest 找不到 `src/game/input/touch`）
- [ ] Step 3: 实现 `src/game/input/touch.ts` 最小版本满足测试
- [ ] Step 4: 运行测试确认全部通过
- [ ] Step 5: 提交进度

---

## Gate 2: 创建 TouchControls 虚拟按钮 UI 组件

**Goal:**
实现虚拟按钮组件，提供开始/暂停功能，支持桌面端隐藏。

**Files:**
- Create: `src/ui/touch-controls.ts`
- Test: `tests/ui/touch-controls.test.ts`

**Preconditions / Notes:**
- 与 `src/ui/hud.ts`、`src/ui/overlays.ts` 保持一致的风格：构造函数接收 `Document`，`querySelector` 获取元素
- HTML 结构在 `index.html` 中定义，组件通过 `data-role` 属性定位元素
- 组件接口：
  ```typescript
  export interface TouchControlsBindings {
    onPrimaryAction?: () => void;
    onPauseToggle?: () => void;
  }
  ```
- 按钮点击需要 `event.preventDefault()` 防止触发后面的触屏转向逻辑

**Verification:**
- Run: `npx vitest run tests/ui/touch-controls.test.ts`
- Expected: 所有测试 PASS

**Continue when:**
- TouchControls 测试全部通过

**Stop and report when:**
- 测试无法在本地通过

- [ ] Step 1: 编写 `tests/ui/touch-controls.test.ts` — 测试创建、按钮绑定回调、dispose
- [ ] Step 2: 运行测试确认失败
- [ ] Step 3: 实现 `src/ui/touch-controls.ts`
- [ ] Step 4: 运行测试确认全部通过
- [ ] Step 5: 提交进度

---

## Gate 3: 集成到 bootstrap 并添加 HTML/CSS

**Goal:**
将 TouchController 和 TouchControls 集成到 `bootstrap.ts`，添加 HTML 结构和 CSS 样式，实现桌面端隐藏/移动端显示。

**Files:**
- Modify: `src/app/bootstrap.ts` — 导入 TouchController，在 keyboard 之后创建 touch 实例
- Modify: `index.html` — 在 `<div id="app">` 内顶部添加虚拟按钮容器
- Modify: `src/styles/main.css` — 添加 `.touch-controls` 样式，桌面端 `display: none`

**Preconditions / Notes:**
- **CSS：** 按钮容器定位在 `position: absolute; top: 0; left: 50%; transform: translateX(-50%);`，宽度约 200px，高度约 44px。通过 `@media (max-width: 960px)` 显示，桌面端默认隐藏。
- **HTML：** 添加 `<div class="touch-controls" data-role="touch-controls" aria-label="触屏控制按钮"><button data-role="primary-action" aria-label="开始">▶</button><button data-role="pause-toggle" aria-label="暂停">⏸</button></div>`，放在 HUD panels 之后、status-strip 之前。
- **bootstrap.ts：** 在 keyboard 创建之后添加：
  ```typescript
  const touchControls = new TouchControls(doc, {
    onPrimaryAction: applyPrimaryAction,
    onPauseToggle: () => {
      sound.unlock();
      session.togglePause();
      syncUi();
      ensureAnimationFrame(true);
    },
  });
  const touch = new TouchController({
    target: win,
    onTurn: (turn) => session.queueTurn(turn),
  });
  ```
- **stop() 函数：** 记得调用 `touchControls.dispose()` 和 `touch.dispose()`

**Verification:**
- Run: `npx tsc --noEmit` — 确认无 TypeScript 编译错误
- Run: `npx vitest run` — 确认所有现有测试仍然通过

**Continue when:**
- TypeScript 编译无错误
- 所有测试通过

**Stop and report when:**
- TypeScript 编译失败
- 现有测试出现回归

- [ ] Step 1: 修改 `index.html` — 添加虚拟按钮 HTML 结构
- [ ] Step 2: 修改 `src/styles/main.css` — 添加 `.touch-controls` 响应式样式
- [ ] Step 3: 修改 `src/app/bootstrap.ts` — 集成 TouchController 和 TouchControls
- [ ] Step 4: `npx tsc --noEmit` 确认编译通过
- [ ] Step 5: `npx vitest run` 确认所有测试通过
- [ ] Step 6: 提交进度

---

## Gate 4: 手动验证 & 文档更新

**Goal:**
验证游戏在手机模式下功能正常，更新 README 说明手机操作方法。

**Files:**
- Modify: `README.md` — 添加手机操作说明

**Preconditions / Notes:**
- 使用 Chrome DevTools 设备模拟器验证
- 确认：滑屏转向、点击转向、虚拟按钮、桌面端键盘操作仍正常

**Verification:**
- `npx vite build` 构建成功
- Chrome DevTools 设备模拟器中手动测试：
  - 滑屏左右转向 ✓
  - 点击左右侧转向 ✓
  - 虚拟按钮开始/暂停 ✓
  - 桌面端键盘操作 ✓

**Continue when:**
- 构建通过，手动测试无误

- [ ] Step 1: `npx vite build` 确认构建成功
- [ ] Step 2: Chrome DevTools 设备模拟器验证各项功能
- [ ] Step 3: 更新 README.md 添加手机操作说明
- [ ] Step 4: 提交最终版本

---
