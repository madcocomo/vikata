// 求解器单元测试

const assert = require('assert');
const test = require('node:test');
const { SproutsSolver, BatchSolver } = require('../server/solver');
const { GameStateManager } = require('../server/game-state');

// 求解器测试
test('求解器 - 创建求解器', () => {
  const solver = new SproutsSolver(3);
  assert.strictEqual(solver.maxDepth, 3);
  assert.strictEqual(solver.nodesVisited, 0);
});

test('求解器 - 求解简单局面', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(2);
  const result = solver.solve(gameState);

  assert.ok(result);
  assert.ok(result.solution);
  assert.ok(Array.isArray(result.solution));
  assert.ok(result.moves >= 0);
  assert.ok(result.searchTime >= 0);
  assert.ok(result.nodesVisited > 0);
});

test('求解器 - 求解中等复杂度局面', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const result = solver.solve(gameState);

  assert.ok(result);
  assert.ok(result.solution);
  assert.ok(Array.isArray(result.solution));
  assert.ok(result.moves >= 0);
});

test('求解器 - 获取提示', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const hint = solver.getHint(gameState);

  if (hint) {
    assert.ok(hint.from !== undefined);
    assert.ok(hint.to !== undefined);
  }
});

test('求解器 - 评估游戏局面', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const score = solver.evaluateGameState(gameState);

  assert.ok(typeof score === 'number');
});

test('求解器 - 克隆游戏状态', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const cloned = solver.cloneGameState(gameState);

  assert.ok(cloned);
  assert.strictEqual(cloned.points.size, gameState.points.size);
  assert.strictEqual(cloned.edges.size, gameState.edges.size);
});

test('求解器 - 评估点的分布', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(4);
  const score = solver.evaluatePointDistribution(gameState.getAllPoints());

  assert.ok(typeof score === 'number');
});

// 批量求解器测试
test('批量求解器 - 创建批量求解器', () => {
  const batchSolver = new BatchSolver();
  assert.ok(batchSolver);
  assert.ok(batchSolver.solver);
});

test('批量求解器 - 求解并返回步骤', () => {
  const batchSolver = new BatchSolver();
  const manager = new GameStateManager();
  const gameState = manager.createGame(2);
  const result = batchSolver.solveWithSteps(gameState, 10);

  assert.ok(result);
  assert.ok(result.moves);
  assert.ok(Array.isArray(result.moves));
  assert.ok(result.finalState);
  assert.ok(result.stepCount >= 0);
});

test('批量求解器 - 克隆游戏状态', () => {
  const batchSolver = new BatchSolver();
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const cloned = batchSolver.cloneGameState(gameState);

  assert.ok(cloned);
  assert.strictEqual(cloned.points.size, gameState.points.size);
});

// 性能测试
test('性能测试 - 求解时间应该在合理范围内', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const startTime = Date.now();

  solver.solve(gameState);

  const elapsed = Date.now() - startTime;
  assert.ok(elapsed < 5000, `求解时间 ${elapsed}ms 超过了5秒限制`);
});

test('性能测试 - 搜索节点数应该在合理范围内', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const result = solver.solve(gameState);

  assert.ok(result.nodesVisited < 10000, `搜索了太多节点: ${result.nodesVisited}`);
});

// 边界条件测试
test('边界条件测试 - 处理空游戏状态', () => {
  const solver = new SproutsSolver(3);
  const gameState = new GameState();
  const result = solver.solve(gameState);

  assert.ok(result);
  assert.ok(Array.isArray(result.solution));
});

test('边界条件测试 - 处理已结束的游戏', () => {
  const solver = new SproutsSolver(3);
  const manager = new GameStateManager();
  const gameState = manager.createGame(2);
  gameState.points.forEach(point => {
    point.degree = 3;
  });

  const result = solver.solve(gameState);

  assert.ok(result);
  assert.ok(Array.isArray(result.solution));
});
