import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { getDB } from '../../config/db.js';
import asyncHandler from '../../utils/asyncHandler.js';
import { userCreateRules, userUpdateRules, idParamRule } from '../../utils/validators.js';
import { BCRYPT_ROUNDS } from '../../config/constants.js';

const router = express.Router();

const USER_SELECT = 'SELECT id, name, email, phone, country, role, avatar, created_at FROM users';

// GET /api/admin/users
router.get('/', asyncHandler(async (req, res) => {
  const db = getDB();
  const users = db.prepare(`${USER_SELECT} ORDER BY created_at DESC`).all();
  res.json({ success: true, data: users });
}));

// POST /api/admin/users
router.post('/', userCreateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { name, email, password, phone, country, role, avatar } = req.body;

  const existing = db.prepare('SELECT id FROM users WHERE email=?').get(email);
  if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });

  const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const id = uuidv4();

  db.prepare('INSERT INTO users (id, name, email, password, phone, country, role, avatar) VALUES (?,?,?,?,?,?,?,?)')
    .run(id, name, email, hashed, phone || null, country || 'SA', role || 'customer', avatar || null);

  const user = db.prepare(`${USER_SELECT} WHERE id=?`).get(id);
  res.status(201).json({ success: true, data: user });
}));

// PUT /api/admin/users/:id
router.put('/:id', userUpdateRules, asyncHandler(async (req, res) => {
  const db = getDB();
  const { name, email, password, phone, country, role, avatar } = req.body;

  if (password) {
    const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
    db.prepare("UPDATE users SET name=?, email=?, password=?, phone=?, country=?, role=?, avatar=?, updated_at=datetime('now') WHERE id=?")
      .run(name, email, hashed, phone || null, country || 'SA', role || 'customer', avatar || null, req.params.id);
  } else {
    db.prepare("UPDATE users SET name=?, email=?, phone=?, country=?, role=?, avatar=?, updated_at=datetime('now') WHERE id=?")
      .run(name, email, phone || null, country || 'SA', role || 'customer', avatar || null, req.params.id);
  }

  const user = db.prepare(`${USER_SELECT} WHERE id=?`).get(req.params.id);
  res.json({ success: true, data: user });
}));

// DELETE /api/admin/users/:id
router.delete('/:id', idParamRule, asyncHandler(async (req, res) => {
  const db = getDB();
  // Prevent deleting self
  if (req.params.id === req.user.id) {
    return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
  }
  db.prepare('DELETE FROM users WHERE id=?').run(req.params.id);
  res.json({ success: true, message: 'User deleted' });
}));

export default router;
