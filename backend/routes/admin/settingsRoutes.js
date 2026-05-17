import express from 'express';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';

const router = express.Router();

// GET /api/admin/settings
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ success: true, data: settings });
}));

// PUT /api/admin/settings
router.put('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const updates = req.body;

  if (!updates || typeof updates !== 'object' || Array.isArray(updates)) {
    return res.status(400).json({ success: false, message: 'Request body must be an object' });
  }

  const stmt = db.prepare("INSERT OR REPLACE INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))");
  const tx = db.transaction(() => {
    for (const [key, value] of Object.entries(updates)) {
      stmt.run(key, String(value));
    }
  });
  tx();

  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const settings = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  res.json({ success: true, data: settings });
}));

export default router;
