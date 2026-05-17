import express from 'express';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';

const router = express.Router();

// GET /api/admin/stats
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const totalProducts = db.prepare('SELECT COUNT(*) as c FROM products WHERE is_active=1').get().c;
  const totalOrders = db.prepare('SELECT COUNT(*) as c FROM orders').get().c;
  const totalUsers = db.prepare("SELECT COUNT(*) as c FROM users WHERE role='customer'").get().c;
  const totalRevenue = db.prepare("SELECT COALESCE(SUM(final_amount),0) as r FROM orders WHERE order_status != 'cancelled'").get().r;
  const pendingOrders = db.prepare("SELECT COUNT(*) as c FROM orders WHERE order_status='pending'").get().c;

  const recentOrders = db.prepare(`
    SELECT o.*, u.name as user_name, u.email as user_email
    FROM orders o LEFT JOIN users u ON o.user_id = u.id
    ORDER BY o.created_at DESC LIMIT 5
  `).all();

  const topProducts = db.prepare(`
    SELECT p.name, p.image, p.price, p.category,
           COALESCE(SUM(oi.quantity),0) as total_sold
    FROM products p
    LEFT JOIN order_items oi ON p.id = oi.product_id
    GROUP BY p.id ORDER BY total_sold DESC LIMIT 5
  `).all();

  res.json({
    success: true,
    data: { totalProducts, totalOrders, totalUsers, totalRevenue, pendingOrders, recentOrders, topProducts },
  });
}));

export default router;
