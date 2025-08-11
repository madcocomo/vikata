// Minimal collaborative drawing on a canvas with basic turn indicator.
// No Sprouts validation: freehand strokes only.

const socket = io();

const roomInput = document.getElementById('roomInput');
const joinBtn = document.getElementById('joinBtn');
const statusEl = document.getElementById('status');
const endTurnBtn = document.getElementById('endTurnBtn');
const turnInfo = document.getElementById('turnInfo');
const canvas = document.getElementById('board');
const ctx = canvas.getContext('2d');

let joined = false;
let playerId = null;
let currentRoom = null;
let isMyTurn = false;
let drawing = false;
let last = null;

function setStatus(text) {
  statusEl.textContent = text;
}

function setTurnInfo(text) {
  turnInfo.textContent = text;
}

function enableDrawing(enabled) {
  canvas.style.cursor = enabled ? 'crosshair' : 'not-allowed';
  endTurnBtn.disabled = !enabled || !joined;
}

function drawSegment(a, b, color = '#333', width = 2) {
  if (!a || !b) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
}

function toLocal(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: Math.round((event.clientX - rect.left) * (canvas.width / rect.width)),
    y: Math.round((event.clientY - rect.top) * (canvas.height / rect.height)),
  };
}

joinBtn.addEventListener('click', () => {
  const roomId = (roomInput.value || '').trim();
  if (!roomId) return;
  socket.emit('join', roomId);
});

endTurnBtn.addEventListener('click', () => {
  if (!joined) return;
  socket.emit('turn:end');
});

canvas.addEventListener('mousedown', (e) => {
  if (!isMyTurn) return;
  drawing = true;
  last = toLocal(e);
});

canvas.addEventListener('mousemove', (e) => {
  if (!drawing || !isMyTurn) return;
  const now = toLocal(e);
  drawSegment(last, now, '#2c7');
  socket.emit('draw:stroke', { a: last, b: now, color: '#2c7', width: 2 });
  last = now;
});

window.addEventListener('mouseup', () => {
  drawing = false;
  last = null;
});

// Socket events
socket.on('connect', () => {
  setStatus('已连接');
});

socket.on('disconnect', () => {
  setStatus('已断开');
  joined = false;
  isMyTurn = false;
  enableDrawing(false);
  setTurnInfo('未加入房间');
});

socket.on('joined', ({ roomId, playerId: id }) => {
  joined = true;
  currentRoom = roomId;
  playerId = id;
  setStatus(`加入房间 ${roomId}，玩家ID ${id}`);
  setTurnInfo('等待回合信息...');
});

socket.on('room:update', (room) => {
  // Determine turn ownership
  const myIndex = room.players.indexOf(playerId);
  const turnOwner = room.players[room.turnIndex] || null;
  isMyTurn = myIndex !== -1 && turnOwner === playerId && room.players.length >= 2;
  enableDrawing(isMyTurn);

  const you = isMyTurn ? '你的回合' : '等待对手';
  setTurnInfo(`${you} · 房间玩家数: ${room.players.length}`);
});

socket.on('turn:update', (turnIndex) => {
  // We don't know players list here; UI will refresh on next room:update
  // But if we cached last room, could recompute. Keep simple.
});

socket.on('draw:stroke', ({ a, b, color, width }) => {
  drawSegment(a, b, color, width);
});
