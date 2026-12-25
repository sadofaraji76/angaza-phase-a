const express = require('express');
const db = require('../db');
const router = express.Router();

router.patch('/:product_id', (req, res) => {
  const { stock_status } = req.body;
  if (!['available', 'low', 'out', 'unverified'].includes(stock_status)) return res.status(400).json({ error: 'Invalid stock_status' });
  db.prepare('UPDATE products SET stock_status = ?, stock_verified_at = CURRENT_TIMESTAMP WHERE id = ?').run(stock_status, req.params.product_id);
  const row = db.prepare('SELECT id, name, price, currency, stock_status, stock_verified_at FROM products WHERE id = ?').get(req.params.product_id);
  req.app.get('io').emit('inventory:updated', row);
  res.json(row);
});

router.get('/:product_id', (req, res) => {
  const row = db.prepare('SELECT id, name, price, currency, stock_status, stock_verified_at FROM products WHERE id = ?').get(req.params.product_id);
  if (!row) return res.status(404).json({ error: 'Product not found' });
  res.json(row);
});

module.exports = router;
