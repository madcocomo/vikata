// Simple Express + Socket.IO server for a turn-based multi-user Sprouts scaffold
// No game rules yet: only connection management, basic room handling, and relaying draw events.

const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3000;

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  // In dev, allow all origins for convenience; tighten later.
  cors: { origin: '*' }
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Minimal in-memory room state for demo (no persistence)
// Map<roomId, { players: string[], turnIndex: number }>
const rooms = new Map();

function ensureRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { players: [], turnIndex: 0 });
  }
  return rooms.get(roomId);
}

io.on('connection', (socket) => {
  let currentRoom = null;

  socket.on('join', (roomId) => {
    if (typeof roomId !== 'string' || !roomId) return;

    // leave previous room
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

    // send ack to the joiner
    socket.emit('joined', { roomId, playerId: socket.id });
  });

  // Relay canvas draw events to others in the same room
  socket.on('draw:stroke', (payload) => {
    if (!currentRoom) return;
    // trusted minimal payload passthrough for now
    socket.to(currentRoom).emit('draw:stroke', payload);
  });

  // Turn control (client is responsible for enabling/disabling UI by turn)
  socket.on('turn:end', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    if (!room) return;
    if (!room.players.length) return;
    room.turnIndex = (room.turnIndex + 1) % room.players.length;
  // Broadcast full room to ensure clients can recompute ownership
  io.to(currentRoom).emit('room:update', room);
  });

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
  console.log(`Sprouts scaffold running at http://localhost:${PORT}`);
});
