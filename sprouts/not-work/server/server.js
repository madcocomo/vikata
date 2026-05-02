// Express + Socket.IO server for Sprouts益智游戏
// 支持单人游戏和多人模式

const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// Game state management
const { GameStateManager } = require('./game-state');
const { SproutsSolver } = require('./solver');
const gameStateManager = new GameStateManager();
const solver = new SproutsSolver(3); // 搜索深度3

// In-memory room state
// Map<roomId, { players: string[], turnIndex: number, gameState: GameState }>
const rooms = new Map();

function ensureRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, {
      players: [],
      turnIndex: 0,
      gameState: null
    });
  }
  return rooms.get(roomId);
}

// Socket.IO connection handling
io.on('connection', (socket) => {
  let currentRoom = null;

  // Join room
  socket.on('join', (roomId) => {
    if (typeof roomId !== 'string' || !roomId) return;

    // Leave previous room
    if (currentRoom) {
      socket.leave(currentRoom);
      const r = rooms.get(currentRoom);
      if (r) {
        r.players = r.players.filter((id) => id !== socket.id);
        if (r.turnIndex >= r.players.length) r.turnIndex = 0;
        io.to(currentRoom).emit('room:update', r);
      }
    }

    currentRoom = roomId;
    socket.join(roomId);

    const room = ensureRoom(roomId);
    if (!room.players.includes(socket.id)) {
      room.players.push(socket.id);
    }
    io.to(roomId).emit('room:update', room);

    // Send ack to the joiner
    socket.emit('joined', { roomId, playerId: socket.id });
  });

  // Create new game
  socket.on('game:create', ({ roomId, initialPoints = 3 }) => {
    if (!roomId) return;

    const room = ensureRoom(roomId);
    room.gameState = gameStateManager.createGame(initialPoints);

    io.to(roomId).emit('game:state', room.gameState);
  });

  // Player makes a move
  socket.on('game:move', ({ roomId, move }) => {
    if (!roomId || !move) return;

    const room = rooms.get(roomId);
    if (!room || !room.gameState) return;

    try {
      const result = gameStateManager.applyMove(room.gameState, move);
      io.to(roomId).emit('game:state', room.gameState);

      // Check if game is over
      if (result.gameOver) {
        io.to(roomId).emit('game:over', {
          winner: result.winner,
          reason: result.reason
        });
      }
    } catch (error) {
      socket.emit('game:error', { message: error.message });
    }
  });

  // Reset game
  socket.on('game:reset', ({ roomId }) => {
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room) return;

    room.gameState = null;
    io.to(roomId).emit('game:state', null);
  });

  // Get valid moves for current state
  socket.on('game:getValidMoves', ({ roomId }) => {
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room || !room.gameState) {
      socket.emit('game:validMoves', []);
      return;
    }

    const validMoves = gameStateManager.getValidMoves(room.gameState);
    socket.emit('game:validMoves', validMoves);
  });

  // Demo: Create game for demonstration
  socket.on('demo:create', ({ roomId, initialPoints = 3 }) => {
    if (!roomId) return;

    const room = ensureRoom(roomId);
    room.gameState = gameStateManager.createGame(initialPoints);

    // Send initial state
    socket.emit('demo:initialState', {
      points: Array.from(room.gameState.points.values()),
      edges: []
    });

    // Start solving asynchronously
    setTimeout(() => {
      try {
        const solveResult = solver.solve(room.gameState);

        socket.emit('demo:solution', {
          solution: solveResult.solution,
          stats: {
            searchTime: solveResult.searchTime,
            nodesVisited: solveResult.nodesVisited,
            initialState: {
              points: Array.from(room.gameState.points.values()),
              edges: []
            }
          }
        });
      } catch (error) {
        socket.emit('demo:error', { message: error.message });
      }
    }, 100);
  });

  // Turn management (for multiplayer)
  socket.on('turn:end', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    if (!room.players.length) return;

    room.turnIndex = (room.turnIndex + 1) % room.players.length;
    io.to(currentRoom).emit('room:update', room);
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;

    room.players = room.players.filter((id) => id !== socket.id);
    if (room.turnIndex >= room.players.length) room.turnIndex = 0;
    io.to(currentRoom).emit('room:update', room);
  });
});

server.listen(PORT, () => {
  console.log(`Sprouts游戏服务器运行在 http://localhost:${PORT}`);
});
