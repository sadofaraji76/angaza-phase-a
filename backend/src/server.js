const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { initDb } = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.set('io', io);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'angaza-api', phase: 'A' });
});

app.use('/api/liveproof', require('./routes/liveproof'));
app.use('/api/ask-to-see', require('./routes/askToSee'));
app.use('/api/replay', require('./routes/replay'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/trust', require('./routes/trust'));

io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  socket.on('join_live', (liveId) => {
    socket.join(liveId);
  });
  socket.on('disconnect', () => {});
});

initDb().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Angaza API + Socket.IO running on http://0.0.0.0:${PORT}`);
  });
}).catch((err) => {
  console.error('❌ DB init failed:', err);
  process.exit(1);
});
