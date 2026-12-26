const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { initDb, query, run } = require('./db');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.set('io', io);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'angaza-api', phase: 'A-B-C' });
});

app.use('/api/liveproof', require('./routes/liveproof'));
app.use('/api/ask-to-see', require('./routes/askToSee'));
app.use('/api/replay', require('./routes/replay'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/trust', require('./routes/trust'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/phase-c', require('./routes/phaseC'));
app.use('/api/phase-c', require('./routes/phaseC'));

// WebRTC Signaling Events
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);

  // Muuzaji anaanza live (host)
  socket.on('live:start', ({ liveId }) => {
    socket.join(liveId);
    socket.data.liveId = liveId;
    socket.data.isHost = true;
    console.log(`📺 Host started live: ${liveId}`);
    io.to(liveId).emit('live:started', { liveId, hostId: socket.id });
  });

  // Mteja anajiunga (viewer)
  socket.on('live:join', ({ liveId }) => {
    socket.join(liveId);
    socket.data.liveId = liveId;
    socket.data.isHost = false;
    console.log(`👤 Viewer joined: ${liveId} (${socket.id})`);
    // Mwambie host kuwa kuna viewer mpya
    socket.to(liveId).emit('viewer:joined', { viewerId: socket.id });
    io.to(liveId).emit('live:viewerCount', { count: io.sockets.adapter.rooms.get(liveId)?.size || 0 });
  });

  // WebRTC Signaling: Offer (host -> viewer)
  socket.on('webrtc:offer', ({ liveId, offer, to }) => {
    if (to) {
      io.to(to).emit('webrtc:offer', { offer, from: socket.id });
    } else {
      socket.to(liveId).emit('webrtc:offer', { offer, from: socket.id });
    }
  });

  // WebRTC Signaling: Answer (viewer -> host)
  socket.on('webrtc:answer', ({ answer, to }) => {
    io.to(to).emit('webrtc:answer', { answer, from: socket.id });
  });

  // WebRTC Signaling: ICE Candidate
  socket.on('webrtc:ice', ({ candidate, to }) => {
    io.to(to).emit('webrtc:ice', { candidate, from: socket.id });
  });

  // Live imekwisha
  socket.on('live:end', ({ liveId }) => {
    io.to(liveId).emit('live:ended', { liveId });
    console.log(`⏹ Host ended live: ${liveId}`);
  });

  // Ask-to-See (tayari ipo kwenye routes, lakini hapa ni kwa ajili ya live room)
  socket.on('join_live', (liveId) => socket.join(liveId));

  socket.on('disconnect', () => {
    const liveId = socket.data.liveId;
    if (liveId) {
      socket.to(liveId).emit('viewer:left', { viewerId: socket.id });
      if (socket.data.isHost) {
        io.to(liveId).emit('live:ended', { liveId });
      }
    }
    console.log('🔌 Client disconnected:', socket.id);
  });
});

function seedIfEmpty() {
  const sellers = query('SELECT COUNT(*) as c FROM sellers');
  if ((sellers[0]?.c || 0) > 0) return;
  const sellerId = 'seller-demo-001';
  const productId = 'product-demo-001';
  run('INSERT OR REPLACE INTO sellers (id, name, phone, verified, trust_score) VALUES (?, ?, ?, ?, ?)',
    [sellerId, 'Duka la Demo', '+255700000000', 1, 80]);
  run('INSERT OR REPLACE INTO products (id, seller_id, name, price, currency, description, stock_status, stock_verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
    [productId, sellerId, 'Samsung Galaxy A15', 450000, 'TZS', 'Smartphone 128GB', 'available']);
  run('INSERT OR REPLACE INTO products (id, seller_id, name, price, currency, description, stock_status, stock_verified_at) VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)',
    ['product-demo-002', sellerId, 'Viatu vya Nike Size 42', 120000, 'TZS', 'Original Nike', 'low']);
  console.log('✅ Demo data auto-seeded');
}

initDb().then(() => {
  seedIfEmpty();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`✅ Angaza API + Socket.IO + WebRTC signaling running on http://0.0.0.0:${PORT}`);
  });
}).catch((err) => {
  console.error('❌ DB init failed:', err);
  process.exit(1);
});
