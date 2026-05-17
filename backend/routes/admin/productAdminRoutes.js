import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { productCreateRules, productUpdateRules, idParamRule } from '../../utils/validators.js';
import { enrichProducts, getProductWithDetails, createProduct, updateProduct } from '../../services/productService.js';

const router = express.Router();

// GET /api/admin/products
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const products = db.prepare('SELECT * FROM products WHERE is_active=1 ORDER BY created_at DESC').all();
  const enriched = enrichProducts(db, products);
  res.json({ success: true, data: enriched });
}));

// POST /api/admin/products
router.post('/', productCreateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const id = uuidv4();
  const product = createProduct(db, { id, ...req.body });
  res.status(201).json({ success: true, data: product });
}));

// PUT /api/admin/products/:id
router.put('/:id', productUpdateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const product = updateProduct(db, req.params.id, req.body);
  res.json({ success: true, data: product });
}));

// POST /api/admin/products/:id/images
router.post('/:id/images', asyncHandler(async (req, res) => {
  const db = getDB();
  const { urls } = req.body;
  if (!Array.isArray(urls)) return res.status(400).json({ success: false, message: 'urls must be an array' });

  const tx = db.transaction(() => {
    db.prepare('DELETE FROM product_images WHERE product_id=?').run(req.params.id);
    const stmt = db.prepare('INSERT INTO product_images (product_id, url, sort_order) VALUES (?, ?, ?)');
    urls.forEach((url, i) => stmt.run(req.params.id, url, i));
  });
  tx();

  const images = db.prepare('SELECT * FROM product_images WHERE product_id=? ORDER BY sort_order').all(req.params.id);
  res.json({ success: true, data: images });
}));

// GET /api/admin/products/:id/images
router.get('/:id/images', asyncHandler(async (req, res) => {
  const db = getDB();
  const images = db.prepare('SELECT * FROM product_images WHERE product_id=? ORDER BY sort_order').all(req.params.id);
  res.json({ success: true, data: images });
}));

// PATCH /api/admin/products/:id/stock
router.patch('/:id/stock', asyncHandler(async (req, res) => {
  const db = getDB();
  const { in_stock } = req.body;
  db.prepare("UPDATE products SET in_stock=?, updated_at=datetime('now') WHERE id=?")
    .run(in_stock ? 1 : 0, req.params.id);
  res.json({ success: true, data: { in_stock: !!in_stock } });
}));

// DELETE /api/admin/products/:id (soft delete)
router.delete('/:id', idParamRule, asyncHandler(async (req, res) => {
  const db = getDB();
  db.prepare('UPDATE products SET is_active=0 WHERE id=?').run(req.params.id);
  res.json({ success: true, message: 'Product deleted' });
}));

export default router;
