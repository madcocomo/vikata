// Sprouts游戏AI求解器
// 使用博弈树搜索和启发式评估找到最优解

const { GameState } = require('./game-state');

/**
 * 求解结果类
 */
class SolverResult {
  constructor() {
    this.solution = []; // 解法步骤
    this.moves = 0; // 移动步数
    this.searchTime = 0; // 搜索时间（毫秒）
    this.nodesVisited = 0; // 访问的节点数
    this.winner = null; // 获胜者（单人游戏中为null）
  }
}

/**
 * AI求解器
 */
class SproutsSolver {
  constructor(maxDepth = 3) {
    this.maxDepth = maxDepth;
    this.nodesVisited = 0;
  }

  /**
   * 求解游戏局面
   */
  solve(gameState) {
    const startTime = Date.now();
    this.nodesVisited = 0;

    const result = this.minimax(gameState, this.maxDepth, true);

    const solverResult = new SolverResult();
    solverResult.solution = result.moves;
    solverResult.moves = result.moves.length;
    solverResult.searchTime = Date.now() - startTime;
    solverResult.nodesVisited = this.nodesVisited;

    return solverResult;
  }

  /**
   * Minimax算法实现
   */
  minimax(gameState, depth, isMaximizing) {
    this.nodesVisited++;

    // 终止条件
    if (depth === 0 || gameState.isGameOver()) {
      return {
        score: this.evaluateGameState(gameState),
        moves: []
      };
    }

    const validMoves = gameState.getValidMoves();

    if (validMoves.length === 0) {
      // 没有可用移动，评估局面
      return {
        score: this.evaluateGameState(gameState),
        moves: []
      };
    }

    let bestMoves = [];
    let bestScore = isMaximizing ? -Infinity : Infinity;

    // 遍历所有可能的移动
    for (const move of validMoves) {
      // 创建子局面
      const childState = this.cloneGameState(gameState);

      try {
        childState.addEdge(move.from, move.to);

        // 递归搜索
        const result = this.minimax(childState, depth - 1, !isMaximizing);

        // 更新最佳移动
        if (isMaximizing) {
          if (result.score > bestScore) {
            bestScore = result.score;
            bestMoves = [move, ...result.moves];
          }
        } else {
          if (result.score < bestScore) {
            bestScore = result.score;
            bestMoves = [move, ...result.moves];
          }
        }
      } catch (error) {
        // 如果移动无效，跳过
        continue;
      }
    }

    return {
      score: bestScore,
      moves: bestMoves
    };
  }

  /**
   * 评估游戏局面
   * 返回值越大对当前玩家越有利
   */
  evaluateGameState(gameState) {
    const validMoves = gameState.getValidMoves();
    const points = gameState.getAllPoints();
    const edges = gameState.getAllEdges();

    // 评分标准：
    // 1. 可用移动数越多越好（正分）
    // 2. 剩余连接数越多越好（正分）
    // 3. 已使用的移动数越少越好（负分）
    // 4. 点数越多越好（因为可以创造更多机会）

    let score = 0;

    // 可用移动数（权重：10）
    score += validMoves.length * 10;

    // 计算剩余连接数
    let remainingConnections = 0;
    for (const point of points) {
      remainingConnections += (3 - point.degree);
    }
    score += remainingConnections * 2;

    // 已使用边数的惩罚（权重：-1）
    score -= edges.length * 1;

    // 点数的奖励（权重：1）
    score += points.length * 1;

    // 复杂局面奖励（避免过早结束）
    if (points.length > 5) {
      score += 5;
    }

    // 平衡性奖励（避免过于集中）
    score += this.evaluatePointDistribution(points);

    return score;
  }

  /**
   * 评估点的分布是否合理
   */
  evaluatePointDistribution(points) {
    if (points.length < 2) return 0;

    let totalDistance = 0;
    let pairCount = 0;

    for (let i = 0; i < points.length; i++) {
      for (let j = i + 1; j < points.length; j++) {
        const p1 = points[i];
        const p2 = points[j];
        const distance = Math.sqrt(
          Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2)
        );
        totalDistance += distance;
        pairCount++;
      }
    }

    const avgDistance = totalDistance / pairCount;

    // 距离太近或太远都不好
    const optimalDistance = 150;
    const distanceScore = 10 - Math.abs(avgDistance - optimalDistance) / 10;

    return Math.max(0, distanceScore);
  }

  /**
   * 克隆游戏状态
   */
  cloneGameState(gameState) {
    const cloned = new GameState();

    // 复制点
    for (const point of gameState.points.values()) {
      const newPoint = {
        id: point.id,
        x: point.x,
        y: point.y,
        degree: point.degree
      };
      cloned.points.set(newPoint.id, newPoint);
    }

    // 复制边
    for (const edge of gameState.edges.values()) {
      const newEdge = {
        id: edge.id,
        fromPointId: edge.fromPointId,
        toPointId: edge.toPointId,
        midPoint: edge.midPoint
      };
      cloned.edges.set(newEdge.id, newEdge);
    }

    // 复制计数器
    cloned.nextPointId = gameState.nextPointId;
    cloned.nextEdgeId = gameState.nextEdgeId;

    // 复制移动历史
    cloned.moveHistory = [...gameState.moveHistory];

    return cloned;
  }

  /**
   * 获取下一步建议
   */
  getHint(gameState) {
    const result = this.minimax(gameState, 2, true);

    if (result.moves.length > 0) {
      return result.moves[0];
    }

    return null;
  }
}

/**
 * 批量求解多个局面
 */
class BatchSolver {
  constructor() {
    this.solver = new SproutsSolver();
  }

  /**
   * 求解并返回所有步骤
   */
  solveWithSteps(gameState, maxSteps = 20) {
    const solution = [];
    let currentState = this.cloneGameState(gameState);
    let stepCount = 0;

    while (!currentState.isGameOver() && stepCount < maxSteps) {
      const result = this.solver.solve(currentState);

      if (result.solution.length === 0) {
        break; // 没有解了
      }

      const nextMove = result.solution[0];
      solution.push(nextMove);

      // 应用移动
      try {
        currentState.addEdge(nextMove.from, nextMove.to);
      } catch (error) {
        break; // 移动无效，停止
      }

      stepCount++;
    }

    return {
      moves: solution,
      finalState: currentState,
      stepCount: solution.length
    };
  }

  cloneGameState(gameState) {
    return this.solver.cloneGameState(gameState);
  }
}

module.exports = {
  SproutsSolver,
  BatchSolver,
  SolverResult
};
