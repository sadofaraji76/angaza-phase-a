const express = require('express');
const db = require('../db');
const router = express.Router();

router.get('/:seller_id', (req, res) => {
  const seller = db.prepare('SELECT * FROM sellers WHERE id = ?').get(req.params.seller_id);
  if (!seller) return res.status(404).json({ error: 'Seller not found' });

  const proofCount = db.prepare('SELECT COUNT(*) as c FROM liveproof WHERE seller_id = ? AND verified = 1').get(req.params.seller_id).c;
  const productCount = db.prepare('SELECT COUNT(*) as c FROM products WHERE seller_id = ?').get(req.params.seller_id).c;

  let score = 50;
  score += Math.min(30, proofCount * 10);
  if (seller.verified) score += 10;
  if (productCount > 0) score += 10;
  score = Math.min(100, score);

  res.json({
    seller_id: req.params.seller_id, name: seller.name, trust_score: score,
    breakdown: { base: 50, liveproof_bonus: Math.min(30, proofCount * 10), verified_bonus: seller.verified ? 10 : 0, products_bonus: productCount > 0 ? 10 : 0 },
    verified: !!seller.verified, proof_count: proofCount
  });
});

module.exports = router;
