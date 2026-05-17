import express from 'express';
import { getDB } from '../config/db.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProductWithDetails, enrichProducts } from '../services/productService.js';

const router = express.Router();

// GET /api/products/categories — MUST be before /:id to avoid route shadowing
router.get('/categories', asyncHandler(async (req, res) => {
  const db = getDB();
  const cats = db.prepare('SELECT id, name_en, name_ar, icon, slug FROM categories WHERE is_active=1 ORDER BY sort_order ASC').all();
  res.json({ success: true, data: cats });
}));

// GET /api/products
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const { category, search, minPrice, maxPrice, featured, page = 1, limit = 20, sort } = req.query;

  let sql = 'SELECT * FROM products WHERE is_active = 1';
  const params = [];

  if (category) { sql += ' AND category = ?'; params.push(category); }
  if (featured === 'true') { sql += ' AND featured = 1'; }
  if (minPrice) { sql += ' AND price >= ?'; params.push(Number(minPrice)); }
  if (maxPrice) { sql += ' AND price <= ?'; params.push(Number(maxPrice)); }
  if (search) { sql += ' AND (name LIKE ? OR description LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

  if (sort === 'price-asc') sql += ' ORDER BY price ASC';
  else if (sort === 'price-desc') sql += ' ORDER BY price DESC';
  else sql += ' ORDER BY created_at DESC';

  const total = db.prepare(`SELECT COUNT(*) as count FROM (${sql})`).get(...params).count;
  const offset = (Number(page) - 1) * Number(limit);
  sql += ' LIMIT ? OFFSET ?';
  params.push(Number(limit), offset);

  const products = db.prepare(sql).all(...params);
  const enriched = enrichProducts(db, products);

  res.json({
    success: true,
    data: enriched,
    pagination: { page: Number(page), limit: Number(limit), total, pages: Math.ceil(total / Number(limit)) },
  });
}));

// GET /api/products/:id
router.get('/:id', asyncHandler(async (req, res) => {
  const db = getDB();
  const product = getProductWithDetails(db, req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  res.json({ success: true, data: product });
}));

// GET /api/products/:id/related
router.get('/:id/related', asyncHandler(async (req, res) => {
  const db = getDB();
  const product = db.prepare('SELECT category FROM products WHERE id = ?').get(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found' });
  const related = db.prepare('SELECT * FROM products WHERE category = ? AND id != ? AND is_active = 1 LIMIT 4')
    .all(product.category, req.params.id);
  const enriched = enrichProducts(db, related);
  res.json({ success: true, data: enriched });
}));

export default router;
