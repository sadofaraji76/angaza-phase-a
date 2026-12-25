const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');
const router = express.Router();

router.post('/request', (req, res) => {
  const { product_id, seller_id, evidence_type } = req.body;
  if (!product_id || !seller_id || !evidence_type) return res.status(400).json({ error: 'Required fields missing' });
  const id = uuidv4();
  const expiresAt = new Date(Date.now() + 7*24*60*60*1000).toISOString();
  db.prepare('INSERT INTO liveproof (id, product_id, seller_id, evidence_type, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(id, product_id, seller_id, evidence_type, expiresAt);
  const row = db.prepare('SELECT * FROM liveproof WHERE id = ?').get(id);
  req.app.get('io').emit('liveproof:requested', row);
  res.json({ id, status: 'pending', expires_at: expiresAt });
});

router.post('/submit', (req, res) => {
  const { liveproof_id, evidence_data, verified_by } = req.body;
  if (!liveproof_id || !evidence_data) return res.status(400).json({ error: 'Required fields missing' });
  db.prepare('UPDATE liveproof SET evidence_data = ?, verified = 1, verified_by = ?, timestamp = CURRENT_TIMESTAMP WHERE id = ?')
    .run(evidence_data, verified_by || 'seller', liveproof_id);
  const row = db.prepare('SELECT * FROM liveproof WHERE id = ?').get(liveproof_id);
  req.app.get('io').emit('liveproof:verified', row);
  res.json({ status: 'verified' });
});

router.get('/:product_id', (req, res) => {
  const rows = db.prepare('SELECT * FROM liveproof WHERE product_id = ? ORDER BY timestamp DESC').all(req.params.product_id);
  res.json({ product_id: req.params.product_id, evidence: rows });
});

module.exports = router;
