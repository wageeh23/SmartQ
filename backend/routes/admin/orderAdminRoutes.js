import express from 'express';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { orderStatusRules } from '../../utils/validators.js';

const router = express.Router();

// GET /api/admin/orders
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const { status, page = 1, limit = 20 } = req.query;

  let sql = 'SELECT o.*, u.name as user_name, u.email as user_email FROM orders o LEFT JOIN users u ON o.user_id=u.id';
  const params = [];
  if (status) { sql += ' WHERE o.order_status=?'; params.push(status); }
  sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const orders = db.prepare(sql).all(...params);

  // Batch-load order items (N+1 fix)
  if (orders.length) {
    const orderIds = orders.map((o) => o.id);
    const placeholders = orderIds.map(() => '?').join(',');
    const allItems = db.prepare(`SELECT * FROM order_items WHERE order_id IN (${placeholders})`).all(...orderIds);
    const itemsByOrder = {};
    for (const item of allItems) {
      if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
      itemsByOrder[item.order_id].push(item);
    }
    for (const order of orders) {
      order.items = itemsByOrder[order.id] || [];
    }
  }

  const countSql = status
    ? "SELECT COUNT(*) as c FROM orders WHERE order_status=?"
    : 'SELECT COUNT(*) as c FROM orders';
  const total = status
    ? db.prepare(countSql).get(status).c
    : db.prepare(countSql).get().c;

  res.json({ success: true, data: orders, pagination: { page: Number(page), limit: Number(limit), total } });
}));

// PUT /api/admin/orders/:id/status
router.put('/:id/status', orderStatusRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { orderStatus, paymentStatus } = req.body;

  const tx = db.transaction(() => {
    if (orderStatus) db.prepare('UPDATE orders SET order_status=? WHERE id=?').run(orderStatus, req.params.id);
    if (paymentStatus) db.prepare('UPDATE orders SET payment_status=? WHERE id=?').run(paymentStatus, req.params.id);
  });
  tx();

  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(req.params.id);
  res.json({ success: true, data: order });
}));

export default router;
