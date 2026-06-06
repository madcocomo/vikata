# Snake FPS

一个使用 **Vite + TypeScript + Three.js** 构建的浏览器第一人称 3D 贪吃蛇。

它保留了经典贪吃蛇的离散网格规则，但把表现层换成了第一人称 3D 视角，并补齐了 HUD、小地图、开始/暂停/失败/重开闭环，以及本地最高分存档。

## 特性

- 第一人称 3D 视角与平滑转向/位移插值
- 经典蛇规则：自动前进、吃食物增长、撞墙/撞自己失败
- HUD：分数、长度、速度、最高分
- 小地图：显示边界、蛇身、蛇头朝向、食物
- Overlay：开始页、暂停页、失败页
- 本地最高分：使用 `localStorage` 保存
- 轻量音效与视觉反馈：开始、吃食物、失败
- 规则层单元测试：覆盖初始化、移动、转向、增长、碰撞、加速、会话状态

## 本地运行

```bash
cd snake-fps
npm install
npm run dev
```

默认开发地址：`http://127.0.0.1:4173/`

## 构建与测试

```bash
cd snake-fps
npm run test -- --run
npm run build
```

## 操作说明

### 桌面端

- `Space`：开始 / 重开
- `A` / `←`：左转
- `D` / `→`：右转
- `Esc`：暂停 / 恢复

### 移动端

- 虚拟按钮（屏幕顶部中央）：开始 / 暂停
- 滑屏转向：在屏幕中下部左右滑动
- 点击转向：点击屏幕中左/右半边快速转向

## 游戏规则

- 蛇会持续自动前进
- 吃到食物会：
  - 分数 +10
  - 身体增长 1 格
  - 刷新下一枚食物
- 每吃到若干食物后速度会提升
- 撞到边界或身体会立即结束当前回合
- 最高分会保存在浏览器本地存储中

## 目录结构

```text
snake-fps/
├── index.html
├── src/
│   ├── app/bootstrap.ts        # 主循环、系统装配、反馈编排
│   ├── audio/sound.ts          # Web Audio 轻量音效
│   ├── game/core/              # 规则层：移动、食物、碰撞、速度
│   ├── game/input/keyboard.ts  # 键盘控制
│   ├── game/state/session.ts   # ready/running/paused/game-over 状态机
│   ├── render/three/           # Three.js 场景、相机、动画插值、网格对象
│   ├── storage/highScore.ts    # 本地最高分持久化
│   ├── styles/main.css         # 页面、HUD、overlay 样式
│   └── ui/                     # HUD、小地图、overlay
└── tests/game/snakeGame.test.ts
```

## 开发说明

- 规则层与 Three.js 渲染层保持分离，规则测试不依赖 DOM / WebGL
- 默认首个食物会生成在初始前进路径上，帮助玩家快速进入节奏
- 若浏览器禁用 `localStorage`，最高分会退化为当前会话内存值
