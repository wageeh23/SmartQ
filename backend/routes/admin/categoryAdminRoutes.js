import express from 'express';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { categoryCreateRules, categoryUpdateRules, idParamRule } from '../../utils/validators.js';

const router = express.Router();

// GET /api/admin/categories
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const cats = db.prepare('SELECT * FROM categories ORDER BY sort_order ASC').all();
  const withCount = cats.map((c) => ({
    ...c,
    product_count: db.prepare('SELECT COUNT(*) as n FROM products WHERE category=? AND is_active=1').get(c.slug)?.n || 0,
  }));
  res.json({ success: true, data: withCount });
}));

// POST /api/admin/categories
router.post('/', categoryCreateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { name_en, name_ar, icon, slug, sort_order } = req.body;
  const id = 'cat-' + slug;
  db.prepare('INSERT INTO categories (id, name_en, name_ar, icon, slug, sort_order) VALUES (?,?,?,?,?,?)')
    .run(id, name_en, name_ar, icon || '📦', slug, sort_order || 0);
  res.status(201).json({ success: true, data: db.prepare('SELECT * FROM categories WHERE id=?').get(id) });
}));

// PUT /api/admin/categories/:id
router.put('/:id', categoryUpdateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { name_en, name_ar, icon, sort_order, is_active } = req.body;
  db.prepare('UPDATE categories SET name_en=?, name_ar=?, icon=?, sort_order=?, is_active=? WHERE id=?')
    .run(name_en, name_ar, icon, sort_order, is_active ? 1 : 0, req.params.id);
  res.json({ success: true, data: db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id) });
}));

// DELETE /api/admin/categories/:id
router.delete('/:id', idParamRule, asyncHandler(async (req, res) => {
  const db = getDB();
  const count = db.prepare(
    'SELECT COUNT(*) as n FROM products WHERE category=(SELECT slug FROM categories WHERE id=?) AND is_active=1'
  ).get(req.params.id)?.n;
  if (count > 0) {
    return res.status(400).json({ success: false, message: `Cannot delete: ${count} active product(s) in this category` });
  }
  db.prepare('DELETE FROM categories WHERE id=?').run(req.params.id);
  res.json({ success: true, message: 'Category deleted' });
}));

// PUT /api/admin/categories/reorder
router.put('/reorder', asyncHandler(async (req, res) => {
  const db = getDB();
  const { order } = req.body;
  if (!Array.isArray(order)) return res.status(400).json({ success: false, message: 'order must be an array' });

  const tx = db.transaction(() => {
    const stmt = db.prepare('UPDATE categories SET sort_order=? WHERE id=?');
    for (const { id, sort_order } of order) stmt.run(sort_order, id);
  });
  tx();

  res.json({ success: true });
}));

export default router;
