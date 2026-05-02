# Sprouts 项目

## 项目标识
**项目名称**: Sprouts（芽点游戏）  
**类型**: 两人纸笔博弈游戏 / 微信小程序  
**状态**: v1 实现中

## 游戏介绍
Sprouts 是由 John H. Conway 与 Michael S. Paterson 在 20 世纪 60 年代于剑桥大学发明的两人纸笔博弈。玩法简单但包含丰富的拓扑/图论性质。

## v1 产品范围
- 固定 3 个初始点。
- 普通制：无法行动者判负，最后一步者胜。
- 首页入口：好友对战、加入房间、人机对战。
- Canvas 自由手绘连线，端点吸附，非法原因提示，当前线重画/失败重试。
- 本地人机对战：启发式 AI 只提交通过规则引擎校验的走法。
- 在线房间：CloudBase 房间文档、云函数创建/加入/开始/提交走法、房间 watch 同步。

## 架构摘要

```text
uni-app 页面/组件
  home / room / game / BoardCanvas
        │
        ▼
Pinia stores + services
  localGameService / cloudRoomService / authService
        │
        ▼
共享纯规则核心 src/core
  models / geometry / rules / availability / ai
        │
        ▼
CloudBase 云函数
  createRoom / joinRoom / startGame / submitMove / cleanupRooms
```

关键原则：
- 页面只处理展示和交互；规则集中在 `src/core`。
- 客户端校验用于交互体验，在线模式以云函数 `submitMove` 的服务端校验为准。
- `rooms` 文档是在线对战单一权威状态。
- appid、CloudBase envId、密钥均不得硬编码提交。

## 开发与验证

```bash
npm install
npm test
npm run typecheck
npm run build:cloud
npm run build:mp-weixin
npm run verify
```

长时间运行开发构建时使用 tmux，例如：

```bash
tmux new-session -d -s pi-sprouts-dev "cd /Users/wuke/code/vikata/sprouts && zsh -c 'source \"$HOME/.zshrc\" && npm run dev:mp-weixin'"
```

## 关键文档
- `README.md` - 游戏规则、运行验证、CloudBase 配置说明。
- `docs/superpowers/specs/2026-04-30-sprouts-v1-design.md` - v1 已批准设计规格。

---

**重要提醒**: 这是 vikata 目录下的独立项目，与其他子目录完全无关。不要读取或复用其他子项目内容。
