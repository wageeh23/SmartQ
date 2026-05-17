import express from 'express';
import { getDB } from '../config/db.js';
import { protect, adminOnly } from '../middleware/auth.js';
import asyncHandler from '../utils/asyncHandler.js';
import { orderCreateRules, orderStatusRules } from '../utils/validators.js';
import { getOrderWithItems, createOrder } from '../services/orderService.js';

const router = express.Router();

// GET /api/orders
router.get('/', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
  const enriched = orders.map((o) => getOrderWithItems(db, o.id));
  res.json({ success: true, data: enriched });
}));

// GET /api/orders/:id
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  res.json({ success: true, data: getOrderWithItems(db, req.params.id) });
}));

// POST /api/orders — with validation, transaction, idempotency, stock check
router.post('/', protect, orderCreateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { items, shippingAddress, paymentMethod, notes } = req.body;
  const order = createOrder(db, { userId: req.user.id, items, shippingAddress, paymentMethod, notes });
  res.status(201).json({ success: true, data: order });
}));

// PUT /api/orders/:id/status (admin only)
router.put('/:id/status', protect, adminOnly, orderStatusRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { orderStatus } = req.body;
  db.prepare('UPDATE orders SET order_status = ? WHERE id = ?').run(orderStatus, req.params.id);
  res.json({ success: true, data: getOrderWithItems(db, req.params.id) });
}));

export default router;
