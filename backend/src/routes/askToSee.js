const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const router = express.Router();

router.post('/', (req, res) => {
  const { live_id, product_id, requester_name, request_text } = req.body;
  if (!live_id || !request_text) return res.status(400).json({ error: 'live_id, request_text required' });
  const id = uuidv4();
  db.prepare('INSERT INTO ask_to_see (id, live_id, product_id, requester_name, request_text) VALUES (?, ?, ?, ?, ?)')
    .run(id, live_id, product_id || null, requester_name || 'anonymous', request_text);
  const row = db.prepare('SELECT * FROM ask_to_see WHERE id = ?').get(id);
  req.app.get('io').to(live_id).emit('ask_to_see:new', row);
  res.json({ id, status: 'pending' });
});

router.post('/:id/vote', (req, res) => {
  db.prepare('UPDATE ask_to_see SET votes = votes + 1 WHERE id = ?').run(req.params.id);
  const row = db.prepare('SELECT * FROM ask_to_see WHERE id = ?').get(req.params.id);
  if (row) req.app.get('io').to(row.live_id).emit('ask_to_see:voted', row);
  res.json(row);
});

router.get('/live/:live_id', (req, res) => {
  const rows = db.prepare("SELECT * FROM ask_to_see WHERE live_id = ? AND status = 'pending' ORDER BY votes DESC, created_at ASC LIMIT 20").all(req.params.live_id);
  res.json({ live_id: req.params.live_id, requests: rows });
});

router.patch('/:id/status', (req, res) => {
  const { status } = req.body;
  db.prepare('UPDATE ask_to_see SET status = ? WHERE id = ?').run(status, req.params.id);
  const row = db.prepare('SELECT * FROM ask_to_see WHERE id = ?').get(req.params.id);
  if (row) req.app.get('io').to(row.live_id).emit('ask_to_see:status', row);
  res.json({ id: req.params.id, status });
});

module.exports = router;
