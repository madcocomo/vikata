// Sprouts游戏前端UI逻辑

const socket = io();

// DOM元素
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const newGameBtn = document.getElementById('newGameBtn');
const resetGameBtn = document.getElementById('resetGameBtn');
const undoBtn = document.getElementById('undoBtn');
const hintBtn = document.getElementById('hintBtn');
const initialPointsInput = document.getElementById('initialPoints');
const pointCountEl = document.getElementById('pointCount');
const edgeCountEl = document.getElementById('edgeCount');
const validMovesCountEl = document.getElementById('validMovesCount');
const gameStatusEl = document.getElementById('gameStatus');
const messageModal = document.getElementById('messageModal');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalBtn = document.getElementById('modalBtn');

// 游戏状态
let gameState = null;
let validMoves = [];
let selectedPoint = null;
let previewLine = null;
let roomId = 'single-player';
let isGameActive = false;

// 点和边的样式
const POINT_RADIUS = 8;
const COLORS = {
  point: '#333',
  pointCanConnect: '#48bb78',
  pointCannotConnect: '#f56565',
  pointSelected: '#667eea',
  edge: '#333',
  edgePreview: '#667eea'
};

// 初始化
init();

function init() {
  // 创建单人游戏房间
  socket.emit('join', roomId);

  // 绑定事件
  newGameBtn.addEventListener('click', createNewGame);
  resetGameBtn.addEventListener('click', resetGame);
  undoBtn.addEventListener('click', undoMove);
  hintBtn.addEventListener('click', showHint);
  modalBtn.addEventListener('click', hideModal);

  canvas.addEventListener('click', handleCanvasClick);
  canvas.addEventListener('mousemove', handleMouseMove);
  canvas.addEventListener('mouseleave', handleMouseLeave);

  // Socket事件
  socket.on('joined', () => {
    console.log('已连接到游戏服务器');
    createNewGame();
  });

  socket.on('game:state', (state) => {
    updateGameState(state);
  });

  socket.on('game:validMoves', (moves) => {
    validMoves = moves;
    updateUI();
    render();
  });

  socket.on('game:error', (error) => {
    showMessage('错误', error.message);
  });

  socket.on('game:over', (result) => {
    showMessage('游戏结束', result.reason || '没有可用的移动了！');
    isGameActive = false;
    updateUI();
  });

  // 初始渲染
  render();
}

function createNewGame() {
  const initialPoints = parseInt(initialPointsInput.value) || 3;
  if (initialPoints < 2 || initialPoints > 7) {
    showMessage('错误', '初始点数必须在2-7之间');
    return;
  }

  socket.emit('game:create', { roomId, initialPoints });
  isGameActive = true;
  selectedPoint = null;
  previewLine = null;
}

function resetGame() {
  if (gameState && gameState.points && gameState.points.length > 0) {
    createNewGame();
  }
}

function undoMove() {
  // TODO: 实现撤销功能
  showMessage('提示', '撤销功能尚未实现');
}

function showHint() {
  if (!validMoves || validMoves.length === 0) {
    showMessage('提示', '没有可用的移动');
    return;
  }

  // 显示一个随机可用移动作为提示
  const randomMove = validMoves[Math.floor(Math.random() * validMoves.length)];
  showMessage(
    '提示',
    `可以尝试连接点${randomMove.from}和点${randomMove.to}`,
    2000
  );
}

function handleCanvasClick(event) {
  if (!isGameActive || !gameState) return;

  const point = getPointAtEvent(event);

  if (!point) {
    // 点击空白处，取消选择
    selectedPoint = null;
    previewLine = null;
    render();
    return;
  }

  // 检查点是否可连接
  const pointData = gameState.points.find(p => p.id === point.id);
  if (!pointData || pointData.degree >= 3) {
    showMessage('提示', '这个点已经不能再连接了');
    return;
  }

  if (!selectedPoint) {
    // 选择第一个点
    selectedPoint = point;
  } else if (selectedPoint.id === point.id) {
    // 点击同一个点，取消选择
    selectedPoint = null;
  } else {
    // 尝试连接两个点
    attemptMove(selectedPoint.id, point.id);
    selectedPoint = null;
  }

  render();
}

function handleMouseMove(event) {
  if (!isGameActive || !selectedPoint || !gameState) return;

  const mousePos = getMousePos(event);
  previewLine = {
    from: selectedPoint,
    to: mousePos
  };

  render();
}

function handleMouseLeave() {
  previewLine = null;
  render();
}

function attemptMove(fromPointId, toPointId) {
  const move = { from: fromPointId, to: toPointId };

  // 检查移动是否有效
  const isValid = validMoves.some(
    vm => vm.from === fromPointId && vm.to === toPointId
  );

  if (!isValid) {
    showMessage('非法操作', '这两个点不能连接（可能已经连接或会交叉）');
    return;
  }

  socket.emit('game:move', { roomId, move });
}

function updateGameState(state) {
  gameState = state;

  if (gameState) {
    // 更新点数和边数显示
    pointCountEl.textContent = gameState.points ? gameState.points.length : 0;
    edgeCountEl.textContent = gameState.edges ? gameState.edges.length : 0;

    // 获取有效移动
    socket.emit('game:getValidMoves', { roomId });
  } else {
    pointCountEl.textContent = '0';
    edgeCountEl.textContent = '0';
    validMovesCountEl.textContent = '0';
  }

  updateUI();
  render();
}

function updateUI() {
  if (!gameState) {
    gameStatusEl.textContent = '等待开始';
    gameStatusEl.className = 'value';
    return;
  }

  const validMovesCount = validMoves ? validMoves.length : 0;
  validMovesCountEl.textContent = validMovesCount;

  if (validMovesCount === 0) {
    gameStatusEl.textContent = '游戏结束';
    gameStatusEl.className = 'value status-over';
  } else {
    gameStatusEl.textContent = '游戏中';
    gameStatusEl.className = 'value status-playing';
  }
}

function render() {
  // 清空画布
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameState) return;

  // 绘制边
  if (gameState.edges) {
    gameState.edges.forEach(edge => {
      const fromPoint = gameState.points.find(p => p.id === edge.fromPointId);
      const toPoint = gameState.points.find(p => p.id === edge.toPointId);

      if (fromPoint && toPoint) {
        drawEdge(fromPoint, toPoint, COLORS.edge);
      }
    });
  }

  // 绘制预览线
  if (previewLine && selectedPoint) {
    drawEdge(
      { x: selectedPoint.x, y: selectedPoint.y },
      previewLine.to,
      COLORS.edgePreview,
      true
    );
  }

  // 绘制点
  if (gameState.points) {
    gameState.points.forEach(point => {
      const canConnect = point.degree < 3;
      let color = canConnect ? COLORS.pointCanConnect : COLORS.pointCannotConnect;

      if (selectedPoint && selectedPoint.id === point.id) {
        color = COLORS.pointSelected;
      }

      drawPoint(point, color);
    });
  }
}

function drawPoint(point, color) {
  ctx.beginPath();
  ctx.arc(point.x, point.y, POINT_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 绘制点的ID（调试用）
  ctx.fillStyle = '#fff';
  ctx.font = '10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(point.id, point.x, point.y);
}

function drawEdge(from, to, color, isDashed = false) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);

  if (from.midPoint !== undefined && to.midPoint !== undefined) {
    // 绘制带中点的边
    const midPoint = gameState.points.find(p => p.id === from.midPoint);
    if (midPoint) {
      ctx.lineTo(midPoint.x, midPoint.y);
    }
  }

  ctx.lineTo(to.x, to.y);

  if (isDashed) {
    ctx.setLineDash([5, 5]);
  } else {
    ctx.setLineDash([]);
  }

  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.setLineDash([]);
}

function getPointAtEvent(event) {
  const pos = getMousePos(event);

  if (!gameState || !gameState.points) return null;

  for (let point of gameState.points) {
    const distance = Math.sqrt(
      Math.pow(pos.x - point.x, 2) + Math.pow(pos.y - point.y, 2)
    );

    if (distance <= POINT_RADIUS + 5) {
      return point;
    }
  }

  return null;
}

function getMousePos(event) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY
  };
}

function showMessage(title, message, autoHideMs = null) {
  modalTitle.textContent = title;
  modalMessage.textContent = message;
  messageModal.style.display = 'flex';

  if (autoHideMs) {
    setTimeout(() => {
      hideModal();
    }, autoHideMs);
  }
}

function hideModal() {
  messageModal.style.display = 'none';
}
