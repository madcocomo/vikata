# Connect-Link - 益智游戏

一个基于 HTML5 Canvas 和 TypeScript 开发的管道旋转益智游戏。玩家需要旋转方块，使管道从起点（S）连接到终点（E）。

## 🎮 游戏玩法

- 点击任意可旋转的方块来旋转它
- 旋转方块以创建从起点（S）到终点（E）的连续路径
- 当所有管道正确连接时，胜利！
- 使用提示功能查看当前有效路径

## 🛠️ 技术栈

- **前端框架**: 原生 TypeScript
- **构建工具**: Vite
- **渲染**: HTML5 Canvas
- **样式**: CSS3

## 🚀 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

在浏览器中打开 [http://localhost:3000](http://localhost:3000)

### 类型检查

```bash
npm run type-check
```

### 构建生产版本

```bash
npm run build
```

### 预览生产版本

```bash
npm run preview
```

## 📁 项目结构

```
connect-link/
├── src/
│   ├── core/              # 核心游戏逻辑
│   │   ├── GameEngine.ts  # 游戏引擎
│   │   ├── Grid.ts         # 网格管理
│   │   ├── Tile.ts         # 方块类
│   │   └── Level.ts        # 关卡管理
│   ├── renderer/           # 渲染层
│   │   ├── CanvasRenderer.ts
│   │   ├── GridRenderer.ts
│   │   └── TileRenderer.ts
│   ├── ui/                 # 用户界面
│   │   └── GameUI.ts       # UI控制器
│   ├── utils/              # 工具函数
│   │   ├── Constants.ts
│   │   └── Events.ts
│   └── level/              # 关卡数据
│       └── levels.json
├── index.html              # 入口HTML
├── main.ts                 # 主入口文件
├── style.css               # 样式文件
└── package.json
```

## 🎯 游戏特性

### 已实现功能

- ✅ 多种方块类型（直线、转角、起点、终点、空方块）
- ✅ 点击旋转方块
- ✅ 实时路径验证
- ✅ 8个精心设计的关卡（难度递增）
- ✅ 悬停效果
- ✅ 路径高亮（提示功能）
- ✅ 关卡进度保存
- ✅ 响应式设计
- ✅ 流畅的动画效果

### 方块类型

- **直线型**: 连接两个相对边
- **转角型**: 连接两个相邻边
- **起点/终点**: 固定方块，只有一个连接点
- **空方块**: 可旋转为任意类型

## 🎨 关卡设计

游戏包含 8 个关卡，难度从简单到复杂：

1. **教程关卡 1** (3x3): 基础直线连接
2. **教程关卡 2** (3x3): 包含转角
3. **简单 1** (4x4): 更多路径选择
4. **简单 2** (4x4): 复杂的转角组合
5. **中等 1** (5x5): 需要仔细规划
6. **中等 2** (5x5): 多条路径可能
7. **困难 1** (5x5): 高难度挑战
8. **困难 2** (6x6): 最复杂的布局

## 🎮 操作说明

### 鼠标操作
- **点击方块**: 旋转方块
- **悬停**: 高亮显示方块

### 键盘快捷键
- **R**: 重置当前关卡

### 按钮
- **Reset**: 重置当前关卡到初始状态
- **Previous**: 加载上一个关卡
- **Next**: 加载下一个关卡
- **Hint**: 显示当前有效路径（2秒）

## 🔧 自定义关卡

您可以通过修改 `src/level/levels.json` 文件来创建自定义关卡：

```json
{
  "id": 9,
  "name": "Custom Level",
  "size": 5,
  "grid": [
    [
      { "type": "start", "rotation": 90, "isFixed": true, "color": "#3498db" },
      { "type": "straight", "rotation": 0 },
      ...
    ]
  ]
}
```

### 关卡数据格式

- `id`: 关卡ID（唯一）
- `name`: 关卡名称
- `size`: 网格大小（N x N）
- `grid`: N x N 的方块数组

#### 方块属性

- `type`: 方块类型 (`empty`, `straight`, `corner`, `start`, `end`)
- `rotation`: 旋转角度（0, 90, 180, 270）
- `isFixed`: 是否固定（`true` 表示不可旋转）
- `color`: 管道颜色（可选）

## 📱 浏览器支持

- Chrome 90+
- Safari 14+
- Firefox 88+
- Edge 90+
- 移动端浏览器

## 🎯 未来计划

### 阶段2（可选功能）

- [ ] 自动求解算法
- [ ] 求解过程演示
- [ ] 更多方块类型（交叉、T型等）
- [ ] 计时模式
- [ ] 移动端应用
- [ ] 多玩家模式

## 📝 开发日志

### 阶段1 - 已完成

- ✅ 项目基础搭建
- ✅ 核心数据模型实现
- ✅ 渲染系统实现
- ✅ 交互系统实现
- ✅ 关卡系统实现
- ✅ UI和用户体验优化
- ✅ 测试和优化

## 📄 许可证

MIT License

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 🎉 致谢

感谢所有参与测试和反馈的玩家！
