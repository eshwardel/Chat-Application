require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

const messageRoutes = require('./routes/messages');
const roomRoutes = require('./routes/rooms');
const Message = require('./models/Message');
const Room = require('./models/Room');

const app = express();
const server = http.createServer(app);

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: CLIENT_URL,
    methods: ['GET', 'POST'],
  },
});

app.use(cors({ origin: CLIENT_URL }));
app.use(express.json());

// Routes
app.use('/api/messages', messageRoutes);
app.use('/api/rooms', roomRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// MongoDB Connection
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/chatapp';
mongoose
  .connect(MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch((err) => console.error('❌ MongoDB error:', err));

// Track online users per room
const roomUsers = {};

io.on('connection', (socket) => {
  console.log(`🔌 User connected: ${socket.id}`);

  // Join a room
  socket.on('join_room', async ({ room, username }) => {
    socket.join(room);
    socket.data.username = username;
    socket.data.room = room;

    if (!roomUsers[room]) roomUsers[room] = new Set();
    roomUsers[room].add(username);

    // Ensure room exists in DB
    await Room.findOneAndUpdate(
      { name: room },
      { name: room, $addToSet: { members: username } },
      { upsert: true, new: true }
    );

    // Notify room of new user
    io.to(room).emit('user_joined', {
      username,
      onlineUsers: [...roomUsers[room]],
    });

    // Send system message
    const systemMsg = {
      room,
      username: 'System',
      message: `${username} joined the room`,
      type: 'system',
      timestamp: new Date(),
    };
    io.to(room).emit('receive_message', systemMsg);

    console.log(`👤 ${username} joined room: ${room}`);
  });

  // Send message
  socket.on('send_message', async (data) => {
    const { room, username, message } = data;

    try {
      const newMsg = await Message.create({
        room,
        username,
        message,
        type: 'user',
        timestamp: new Date(),
      });

      const msgPayload = {
        _id: newMsg._id,
        room,
        username,
        message,
        type: 'user',
        timestamp: newMsg.timestamp,
      };

      io.to(room).emit('receive_message', msgPayload);
    } catch (err) {
      console.error('Message save error:', err);
    }
  });

  // Typing indicator
  socket.on('typing', ({ room, username, isTyping }) => {
    socket.to(room).emit('user_typing', { username, isTyping });
  });

  // Leave room
  socket.on('leave_room', ({ room, username }) => {
    handleLeave(socket, room, username);
  });

  // Disconnect
  socket.on('disconnect', () => {
    const { room, username } = socket.data;
    if (room && username) handleLeave(socket, room, username);
    console.log(`🔌 User disconnected: ${socket.id}`);
  });

  function handleLeave(socket, room, username) {
    socket.leave(room);
    if (roomUsers[room]) {
      roomUsers[room].delete(username);
      if (roomUsers[room].size === 0) delete roomUsers[room];
    }

    io.to(room).emit('user_left', {
      username,
      onlineUsers: roomUsers[room] ? [...roomUsers[room]] : [],
    });

    const systemMsg = {
      room,
      username: 'System',
      message: `${username} left the room`,
      type: 'system',
      timestamp: new Date(),
    };
    io.to(room).emit('receive_message', systemMsg);
  }
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
