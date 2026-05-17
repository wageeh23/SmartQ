import express from 'express';
import { getDB } from '../config/db.js';
import { protect } from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import { cartAddRules, cartUpdateRules } from '../utils/validators.js';

const router = express.Router();

const getCart = (db, userId) => {
  const items = db.prepare(`
    SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.image, p.category, p.in_stock
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.user_id = ?
  `).all(userId);

  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  return { items, total };
};

// GET /api/cart
router.get('/', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  res.json({ success: true, data: getCart(db, req.user.id) });
}));

// POST /api/cart/add
router.post('/add', protect, cartAddRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { productId, quantity = 1 } = req.body;

  const product = db.prepare('SELECT id, in_stock FROM products WHERE id = ? AND is_active = 1').get(productId);
  if (!product || !product.in_stock) {
    return res.status(400).json({ success: false, message: 'Product not available' });
  }

  const existing = db.prepare('SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?').get(req.user.id, productId);
  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + quantity, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)').run(req.user.id, productId, quantity);
  }

  res.json({ success: true, data: getCart(db, req.user.id) });
}));

// PUT /api/cart/update
router.put('/update', protect, cartUpdateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { productId, quantity } = req.body;
  db.prepare('UPDATE cart_items SET quantity = ? WHERE user_id = ? AND product_id = ?').run(quantity, req.user.id, productId);
  res.json({ success: true, data: getCart(db, req.user.id) });
}));

// DELETE /api/cart/remove/:productId
router.delete('/remove/:productId', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  db.prepare('DELETE FROM cart_items WHERE user_id = ? AND product_id = ?').run(req.user.id, req.params.productId);
  res.json({ success: true, data: getCart(db, req.user.id) });
}));

// DELETE /api/cart/clear
router.delete('/clear', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(req.user.id);
  res.json({ success: true, data: getCart(db, req.user.id) });
}));

export default router;
