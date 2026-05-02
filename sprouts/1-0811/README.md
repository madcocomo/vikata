# Sprouts Web Scaffold

## 项目标识
**父项目**: Sprouts（芽点游戏）项目\
**子目录**: sprouts/1-0811/\
**类型**: Web 多人画布骨架

---

一个用于 Sprouts 游戏的最小可运行多人画布骨架：
- 至少 2 人可以通过浏览器加入同一房间并轮流操作（简单回合指示，无规则判断）；
- 页面可用鼠标按下/拖动绘制自由曲线；
- 使用 Express + Socket.IO，代码尽量简洁，便于后续实现真实规则与持久化。

> 当前不包含 Sprouts 合法性判定、点/线数据结构或对局存档，只做最小演示。

## 目录结构
```
web/
  server.js           # Express + Socket.IO 服务
  package.json        # 依赖与脚本
  public/
    index.html        # 页面
    styles.css        # 样式
    main.js           # 画布与事件同步（最小实现）
```

## 运行方式
确保安装 Node.js 18+。

```sh
# 安装依赖
cd web
npm install

# 启动服务（默认端口 3000）
npm run start
```

打开浏览器访问：
- http://localhost:3000

在两个不同的浏览器窗口或设备上：
1. 在“房间号”输入框中填入相同的房间名（默认 demo），点击“加入房间”。
2. 至少两人加入后，界面会提示“你的回合/等待对手”。
3. 处于回合的玩家可以按下并拖动在画布上绘制自由曲线；另一侧会实时同步。
4. 点击“结束回合”切换到下一位玩家。

## 说明与后续扩展建议
- 目前仅同步自由曲线段（draw:stroke），未限制相交、未维护 Sprouts 点/线数据结构。
- 后续可以：
  - 定义点、线、区域的数据模型与服务端校验；
  - 使用命名空间/房间管理更丰富的对局状态与历史；
  - 增加持久化（如 SQLite/PostgreSQL）与重连恢复；
  - 加入身份、观战、聊天、重新开局等；
  - 引入 UI 框架或画布库（如 Konva/Canvas API 封装）以提升交互。

## 参考
- Socket.IO v4 文档：https://socket.io/docs/v4/
- Express 静态文件：https://expressjs.com/en/starter/static-files.html
