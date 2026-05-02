// 游戏引擎单元测试

const assert = require('assert');
const test = require('node:test');
const { Point, Edge, GameState, GameStateManager } = require('../server/game-state');

// 点测试
test('点(Point) - 创建点', () => {
  const point = new Point(0, 100, 100);
  assert.strictEqual(point.id, 0);
  assert.strictEqual(point.x, 100);
  assert.strictEqual(point.y, 100);
  assert.strictEqual(point.degree, 0);
  assert.strictEqual(point.maxDegree, 3);
});

test('点(Point) - 检查是否可以连接', () => {
  const point = new Point(0, 100, 100);
  assert.strictEqual(point.canConnect(), true);

  point.degree = 3;
  assert.strictEqual(point.canConnect(), false);
});

test('点(Point) - 增加度数', () => {
  const point = new Point(0, 100, 100);
  assert.strictEqual(point.incrementDegree(), true);
  assert.strictEqual(point.degree, 1);

  point.degree = 3;
  assert.strictEqual(point.incrementDegree(), false);
  assert.strictEqual(point.degree, 3);
});

// 边测试
test('边(Edge) - 创建边', () => {
  const edge = new Edge(0, 0, 1);
  assert.strictEqual(edge.id, 0);
  assert.strictEqual(edge.fromPointId, 0);
  assert.strictEqual(edge.toPointId, 1);
  assert.strictEqual(edge.midPoint, null);
});

// 游戏状态测试
test('游戏状态(GameState) - 创建初始点', () => {
  const gameState = new GameState();
  const point = gameState.addInitialPoint(100, 100);
  assert.strictEqual(point.id, 0);
  assert.strictEqual(point.x, 100);
  assert.strictEqual(point.y, 100);
  assert.strictEqual(gameState.points.size, 1);
});

test('游戏状态(GameState) - 添加边', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);

  const edge = gameState.addEdge(0, 1);
  assert.strictEqual(edge.id, 0);
  assert.strictEqual(edge.fromPointId, 0);
  assert.strictEqual(edge.toPointId, 1);
  assert.strictEqual(gameState.edges.size, 1);

  const point0 = gameState.points.get(0);
  const point1 = gameState.points.get(1);
  assert.strictEqual(point0.degree, 1);
  assert.strictEqual(point1.degree, 1);
  assert.strictEqual(edge.midPoint, 2);
  assert.strictEqual(gameState.points.size, 3);
});

test('游戏状态(GameState) - 不允许自连接', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  assert.throws(() => {
    gameState.addEdge(0, 0);
  }, /Cannot connect point to itself/);
});

test('游戏状态(GameState) - 不允许连接到已满的点', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);
  gameState.addInitialPoint(300, 300);

  gameState.addEdge(0, 1);
  gameState.addEdge(0, 2);
  gameState.addEdge(0, 3);

  assert.throws(() => {
    gameState.addEdge(0, 1);
  }, /Point has reached maximum connections/);
});

test('游戏状态(GameState) - 不允许重复边', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);

  gameState.addEdge(0, 1);
  assert.throws(() => {
    gameState.addEdge(0, 1);
  }, /Edge already exists/);
});

test('游戏状态(GameState) - 获取所有点', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);

  const points = gameState.getAllPoints();
  assert.strictEqual(points.length, 2);
});

test('游戏状态(GameState) - 获取所有边', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);

  gameState.addEdge(0, 1);
  const edges = gameState.getAllEdges();
  assert.strictEqual(edges.length, 1);
});

test('游戏状态(GameState) - 检测线条交叉', () => {
  const gameState = new GameState();
  const intersects = gameState.checkLineIntersection(
    0, 0, 10, 10,
    0, 10, 10, 0
  );
  assert.strictEqual(intersects, true);

  const parallel = gameState.checkLineIntersection(
    0, 0, 10, 0,
    0, 10, 10, 10
  );
  assert.strictEqual(parallel, false);
});

test('游戏状态(GameState) - 获取有效移动', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 100);
  gameState.addInitialPoint(150, 200);

  const validMoves = gameState.getValidMoves();
  assert.ok(validMoves.length > 0);
});

test('游戏状态(GameState) - 检测游戏结束', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);
  gameState.addInitialPoint(300, 300);

  gameState.addEdge(0, 1);
  gameState.addEdge(0, 2);
  gameState.addEdge(0, 3);
  gameState.addEdge(1, 2);
  gameState.addEdge(1, 3);
  gameState.addEdge(2, 3);

  const isOver = gameState.isGameOver();
  assert.strictEqual(isOver, true);
});

test('游戏状态(GameState) - 获取游戏摘要', () => {
  const gameState = new GameState();
  gameState.addInitialPoint(100, 100);
  gameState.addInitialPoint(200, 200);

  const summary = gameState.getSummary();
  assert.strictEqual(summary.pointCount, 2);
  assert.strictEqual(summary.edgeCount, 0);
  assert.ok(summary.validMovesCount >= 0);
  assert.strictEqual(summary.isGameOver, false);
});

// 游戏状态管理器测试
test('游戏状态管理器 - 创建游戏', () => {
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  assert.ok(gameState);
  assert.strictEqual(gameState.points.size, 3);
});

test('游戏状态管理器 - 应用移动', () => {
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  const validMoves = manager.getValidMoves(gameState);

  if (validMoves.length > 0) {
    const result = manager.applyMove(gameState, validMoves[0]);
    assert.ok(result);
  }
});

test('游戏状态管理器 - 不应该应用无效移动', () => {
  const manager = new GameStateManager();
  const gameState = manager.createGame(3);
  assert.throws(() => {
    manager.applyMove(gameState, { from: 0, to: 999 });
  }, /Invalid move/);
});
