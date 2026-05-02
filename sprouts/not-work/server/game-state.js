// Sprouts游戏状态管理与规则验证

/**
 * 点类 - 表示游戏中的一个点
 */
class Point {
  constructor(id, x, y, degree = 0) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.degree = degree; // 当前连接数
    this.maxDegree = 3; // 最大连接数
  }

  canConnect() {
    return this.degree < this.maxDegree;
  }

  incrementDegree() {
    if (this.canConnect()) {
      this.degree++;
      return true;
    }
    return false;
  }
}

/**
 * 边类 - 表示两个点之间的连接
 */
class Edge {
  constructor(id, fromPointId, toPointId) {
    this.id = id;
    this.fromPointId = fromPointId;
    this.toPointId = toPointId;
    this.midPoint = null; // 在中点创建的新点
  }
}

/**
 * 游戏状态类
 */
class GameState {
  constructor() {
    this.points = new Map(); // Map<pointId, Point>
    this.edges = new Map(); // Map<edgeId, Edge>
    this.nextPointId = 0;
    this.nextEdgeId = 0;
    this.currentPlayer = 0;
    this.players = 1; // 单人游戏默认为1
    this.moveHistory = []; // 记录移动历史
  }

  addInitialPoint(x, y) {
    const point = new Point(this.nextPointId++, x, y);
    this.points.set(point.id, point);
    return point;
  }

  addEdge(fromPointId, toPointId) {
    const fromPoint = this.points.get(fromPointId);
    const toPoint = this.points.get(toPointId);

    if (!fromPoint || !toPoint) {
      throw new Error('Invalid point ID');
    }

    if (fromPointId === toPointId) {
      throw new Error('Cannot connect point to itself');
    }

    // 检查点是否还能连接
    if (!fromPoint.canConnect() || !toPoint.canConnect()) {
      throw new Error('Point has reached maximum connections');
    }

    // 检查边是否已存在
    for (const edge of this.edges.values()) {
      if ((edge.fromPointId === fromPointId && edge.toPointId === toPointId) ||
          (edge.fromPointId === toPointId && edge.toPointId === fromPointId)) {
        throw new Error('Edge already exists');
      }
    }

    const edge = new Edge(this.nextEdgeId++, fromPointId, toPointId);

    // 计算中点
    const from = this.points.get(fromPointId);
    const to = this.points.get(toPointId);
    const midX = (from.x + to.x) / 2;
    const midY = (from.y + to.y) / 2;

    // 在中点创建新点
    const midPoint = new Point(this.nextPointId++, midX, midY);
    this.points.set(midPoint.id, midPoint);
    edge.midPoint = midPoint.id;

    this.edges.set(edge.id, edge);
    fromPoint.incrementDegree();
    toPoint.incrementDegree();

    return edge;
  }

  getAllPoints() {
    return Array.from(this.points.values());
  }

  getAllEdges() {
    return Array.from(this.edges.values());
  }

  // 线条交叉检测
  checkLineIntersection(x1, y1, x2, y2, x3, y3, x4, y4) {
    // 使用线段相交算法
    const denominator = (y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1);

    if (denominator === 0) {
      // 平行线或共线
      return false;
    }

    const ua = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / denominator;
    const ub = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / denominator;

    // 检查交点是否在线段上
    if (ua > 0 && ua < 1 && ub > 0 && ub < 1) {
      return true;
    }

    return false;
  }

  // 检查新边是否会与现有边交叉
  wouldCrossExistingEdges(fromPointId, toPointId) {
    const fromPoint = this.points.get(fromPointId);
    const toPoint = this.points.get(toPointId);

    if (!fromPoint || !toPoint) return true;

    for (const edge of this.edges.values()) {
      const p1 = this.points.get(edge.fromPointId);
      const p2 = this.points.get(edge.toPointId);

      // 跳过共享端点的边
      if (edge.fromPointId === fromPointId || edge.toPointId === fromPointId ||
          edge.fromPointId === toPointId || edge.toPointId === toPointId) {
        continue;
      }

      // 检查线段相交
      if (this.checkLineIntersection(
        fromPoint.x, fromPoint.y,
        toPoint.x, toPoint.y,
        p1.x, p1.y,
        p2.x, p2.y
      )) {
        return true;
      }
    }

    return false;
  }

  // 检查点是否在现有线上
  isPointOnLine(pointId, fromPointId, toPointId) {
    const point = this.points.get(pointId);
    const fromPoint = this.points.get(fromPointId);
    const toPoint = this.points.get(toPointId);

    if (!point || !fromPoint || !toPoint) return false;

    // 简单的点在直线上检查（允许一定误差）
    const crossProduct = (point.y - fromPoint.y) * (toPoint.x - fromPoint.x) -
                        (point.x - fromPoint.x) * (toPoint.y - fromPoint.y);

    if (Math.abs(crossProduct) > 10) return false; // 容差

    const dotProduct = (point.x - fromPoint.x) * (toPoint.x - fromPoint.x) +
                      (point.y - fromPoint.y) * (toPoint.y - fromPoint.y);

    if (dotProduct < 0) return false;

    const squaredLength = (toPoint.x - fromPoint.x) ** 2 + (toPoint.y - fromPoint.y) ** 2;

    if (dotProduct > squaredLength) return false;

    return true;
  }

  // 获取所有可连接的点对
  getValidMoves() {
    const validMoves = [];
    const points = this.getAllPoints();

    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const p1 = points[i];
        const p2 = points[j];

        if (!p1.canConnect() || !p2.canConnect()) {
          continue;
        }

        // 检查边是否已存在
        let edgeExists = false;
        for (const edge of this.edges.values()) {
          if ((edge.fromPointId === p1.id && edge.toPointId === p2.id) ||
              (edge.fromPointId === p2.id && edge.toPointId === p1.id)) {
            edgeExists = true;
            break;
          }
        }

        if (edgeExists) continue;

        // 检查是否会与现有边交叉
        if (this.wouldCrossExistingEdges(p1.id, p2.id)) {
          continue;
        }

        validMoves.push({
          from: p1.id,
          to: p2.id,
          fromPoint: { x: p1.x, y: p1.y },
          toPoint: { x: p2.x, y: p2.y }
        });
      }
    }

    return validMoves;
  }

  // 检查游戏是否结束
  isGameOver() {
    const validMoves = this.getValidMoves();
    return validMoves.length === 0;
  }

  // 获取游戏状态摘要
  getSummary() {
    return {
      pointCount: this.points.size,
      edgeCount: this.edges.size,
      validMovesCount: this.getValidMoves().length,
      isGameOver: this.isGameOver()
    };
  }
}

/**
 * 游戏状态管理器
 */
class GameStateManager {
  createGame(initialPoints = 3) {
    const gameState = new GameState();

    // 在画布上均匀分布初始点
    const canvasWidth = 800;
    const canvasHeight = 600;
    const padding = 100;

    for (let i = 0; i < initialPoints; i++) {
      const angle = (2 * Math.PI * i) / initialPoints - Math.PI / 2;
      const radius = Math.min(canvasWidth, canvasHeight) / 2 - padding;
      const x = canvasWidth / 2 + radius * Math.cos(angle);
      const y = canvasHeight / 2 + radius * Math.sin(angle);

      gameState.addInitialPoint(x, y);
    }

    return gameState;
  }

  applyMove(gameState, move) {
    if (!gameState || !move) {
      throw new Error('Invalid game state or move');
    }

    // 验证移动是否有效
    const validMoves = gameState.getValidMoves();
    const isValidMove = validMoves.some(vm =>
      vm.from === move.from && vm.to === move.to
    );

    if (!isValidMove) {
      throw new Error('Invalid move');
    }

    // 执行移动
    gameState.addEdge(move.from, move.to);

    // 记录移动历史
    gameState.moveHistory.push(move);

    // 检查游戏是否结束
    const gameOver = gameState.isGameOver();
    let winner = null;
    let reason = null;

    if (gameOver) {
      // 在单人模式下，没有真正的对手
      reason = 'No valid moves available';
    }

    return {
      gameOver,
      winner,
      reason
    };
  }

  getValidMoves(gameState) {
    if (!gameState) return [];
    return gameState.getValidMoves();
  }
}

module.exports = {
  Point,
  Edge,
  GameState,
  GameStateManager
};
