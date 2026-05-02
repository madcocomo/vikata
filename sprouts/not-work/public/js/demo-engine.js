// Sprouts求解演示引擎

const socket = io();

// DOM元素
const canvas = document.getElementById('demoCanvas');
const ctx = canvas.getContext('2d');
const startDemoBtn = document.getElementById('startDemoBtn');
const playBtn = document.getElementById('playBtn');
const pauseBtn = document.getElementById('pauseBtn');
const stepBtn = document.getElementById('stepBtn');
const resetBtn = document.getElementById('resetBtn');
const speedSlider = document.getElementById('speedSlider');
const speedValue = document.getElementById('speedValue');
const demoInitialPointsInput = document.getElementById('demoInitialPoints');
const loadingIndicator = document.getElementById('loadingIndicator');

// 状态显示元素
const currentStepEl = document.getElementById('currentStep');
const totalStepsEl = document.getElementById('totalSteps');
const solveTimeEl = document.getElementById('solveTime');
const nodesVisitedEl = document.getElementById('nodesVisited');
const demoStatusEl = document.getElementById('demoStatus');
const demoPointCountEl = document.getElementById('demoPointCount');
const demoEdgeCountEl = document.getElementById('demoEdgeCount');

// 演示状态
let gameState = null;
let solution = [];
let currentStepIndex = 0;
let isPlaying = false;
let playbackSpeed = 1;
let playbackInterval = null;
let roomId = 'demo-mode';
let solveStats = null;

// 样式常量
const POINT_RADIUS = 8;
const ANIMATION_DURATION = 500; // 毫秒

// 初始化
init();

function init() {
  socket.emit('join', roomId);

  // 绑定事件
  startDemoBtn.addEventListener('click', startDemo);
  playBtn.addEventListener('click', play);
  pauseBtn.addEventListener('click', pause);
  stepBtn.addEventListener('click', stepForward);
  resetBtn.addEventListener('click', reset);
  speedSlider.addEventListener('input', updateSpeed);

  // Socket事件
  socket.on('joined', () => {
    console.log('已连接到演示服务器');
  });

  socket.on('demo:solution', (data) => {
    onSolutionFound(data);
  });

  socket.on('demo:error', (error) => {
    showMessage('错误', error.message);
    hideLoading();
    updateDemoStatus('求解失败');
  });

  // 初始渲染
  render();
}

function startDemo() {
  const initialPoints = parseInt(demoInitialPointsInput.value) || 3;
  if (initialPoints < 2 || initialPoints > 7) {
    showMessage('错误', '初始点数必须在2-7之间');
    return;
  }

  updateDemoStatus('正在求解...');
  showLoading();

  // 创建游戏
  socket.emit('demo:create', { roomId, initialPoints });
}

function onSolutionFound(data) {
  hideLoading();

  solution = data.solution || [];
  solveStats = data.stats || {};
  currentStepIndex = 0;

  // 更新统计信息
  totalStepsEl.textContent = solution.length;
  solveTimeEl.textContent = solveStats.searchTime + 'ms';
  nodesVisitedEl.textContent = solveStats.nodesVisited || 0;

  if (solution.length > 0) {
    updateDemoStatus('求解完成，可以播放');
    playBtn.disabled = false;
    stepBtn.disabled = false;
    play(); // 自动开始播放
  } else {
    updateDemoStatus('未找到解');
    playBtn.disabled = true;
    stepBtn.disabled = true;
  }
}

function play() {
  if (solution.length === 0) return;

  isPlaying = true;
  playBtn.disabled = true;
  pauseBtn.disabled = false;

  const stepDuration = ANIMATION_DURATION / playbackSpeed;

  playbackInterval = setInterval(() => {
    if (currentStepIndex >= solution.length) {
      pause();
      updateDemoStatus('演示完成');
      return;
    }

    executeStep(solution[currentStepIndex]);
    currentStepIndex++;
    updateStepDisplay();
  }, stepDuration);
}

function pause() {
  isPlaying = false;
  playBtn.disabled = false;
  pauseBtn.disabled = true;

  if (playbackInterval) {
    clearInterval(playbackInterval);
    playbackInterval = null;
  }
}

function stepForward() {
  if (solution.length === 0 || currentStepIndex >= solution.length) return;

  pause(); // 暂停播放
  executeStep(solution[currentStepIndex]);
  currentStepIndex++;
  updateStepDisplay();
}

function reset() {
  pause();
  currentStepIndex = 0;

  if (solveStats && solveStats.initialState) {
    gameState = solveStats.initialState;
    render();
    updateStepDisplay();
    updateDemoStatus('已重置，可以重新播放');
  }
}

function updateSpeed() {
  playbackSpeed = parseFloat(speedSlider.value);
  speedValue.textContent = playbackSpeed + 'x';

  // 如果正在播放，重新开始以应用新速度
  if (isPlaying) {
    pause();
    setTimeout(play, 100);
  }
}

function executeStep(move) {
  if (!gameState) return;

  try {
    // 这里应该调用服务器来应用移动
    // 为了演示，我们直接应用
    const pointFrom = gameState.points.find(p => p.id === move.from);
    const pointTo = gameState.points.find(p => p.id === move.to);

    if (pointFrom && pointTo) {
      // 模拟添加边
      const midX = (pointFrom.x + pointTo.x) / 2;
      const midY = (pointFrom.y + pointTo.y) / 2;

      const newPointId = gameState.points.length;
      gameState.points.push({
        id: newPointId,
        x: midX,
        y: midY,
        degree: 0
      });

      // 增加点的度数
      pointFrom.degree++;
      pointTo.degree++;

      // 添加新边
      gameState.edges.push({
        from: move.from,
        to: move.to,
        midPoint: newPointId
      });

      render();
    }
  } catch (error) {
    console.error('执行步骤失败:', error);
  }
}

function updateStepDisplay() {
  currentStepEl.textContent = currentStepIndex;
  demoPointCountEl.textContent = gameState ? gameState.points.length : 0;
  demoEdgeCountEl.textContent = gameState ? gameState.edges.length : 0;
}

function updateDemoStatus(status) {
  demoStatusEl.textContent = status;
}

function showLoading() {
  loadingIndicator.style.display = 'block';
  startDemoBtn.disabled = true;
}

function hideLoading() {
  loadingIndicator.style.display = 'none';
  startDemoBtn.disabled = false;
}

function showMessage(title, message) {
  alert(`${title}: ${message}`);
}

function render() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (!gameState) return;

  // 绘制边
  if (gameState.edges) {
    gameState.edges.forEach(edge => {
      const fromPoint = gameState.points.find(p => p.id === edge.from);
      const toPoint = gameState.points.find(p => p.id === edge.to);

      if (fromPoint && toPoint) {
        drawEdge(fromPoint, toPoint, '#333');
      }
    });
  }

  // 绘制点
  if (gameState.points) {
    gameState.points.forEach(point => {
      const canConnect = point.degree < 3;
      const color = canConnect ? '#48bb78' : '#f56565';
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

  ctx.fillStyle = '#fff';
  ctx.font = '10px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(point.id, point.x, point.y);
}

function drawEdge(from, to, color) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.stroke();
}

// 获取演示数据（从服务器）
socket.on('demo:initialState', (state) => {
  gameState = state;
  render();
  updateStepDisplay();
});
