import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body } from 'express-validator';
import { v4 as uuidv4 } from 'uuid';
import { getDB } from '../config/db.js';
import { protect } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';
import logger from '../config/logger.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validate } from '../utils/validators.js';
import { BCRYPT_ROUNDS, JWT_EXPIRY, MAX_LOGIN_ATTEMPTS, LOCKOUT_DURATION_MIN } from '../config/constants.js';

const router = express.Router();

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: JWT_EXPIRY });

// ─── Account Lockout Helper ─────────────────────────────────
function checkLockout(db, identifier) {
  const record = db.prepare('SELECT * FROM login_attempts WHERE identifier = ?').get(identifier);
  if (!record) return { locked: false };
  if (record.locked_until && new Date(record.locked_until + 'Z') > new Date()) {
    const remaining = Math.ceil((new Date(record.locked_until + 'Z') - new Date()) / 60000);
    return { locked: true, remaining };
  }
  return { locked: false, attempts: record.attempts };
}

function recordFailedAttempt(db, identifier) {
  const record = db.prepare('SELECT * FROM login_attempts WHERE identifier = ?').get(identifier);
  if (!record) {
    db.prepare('INSERT INTO login_attempts (identifier, attempts) VALUES (?, 1)').run(identifier);
    return false;
  }
  const newAttempts = record.attempts + 1;
  if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
    const lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MIN * 60 * 1000).toISOString().replace('Z', '').split('.')[0];
    db.prepare('UPDATE login_attempts SET attempts = ?, locked_until = ?, last_attempt = datetime(\'now\') WHERE identifier = ?')
      .run(newAttempts, lockUntil, identifier);
    logger.warn(`Account locked: ${identifier} after ${newAttempts} failed attempts`);
    return true;
  }
  db.prepare('UPDATE login_attempts SET attempts = ?, last_attempt = datetime(\'now\') WHERE identifier = ?')
    .run(newAttempts, identifier);
  return false;
}

function clearAttempts(db, identifier) {
  db.prepare('DELETE FROM login_attempts WHERE identifier = ?').run(identifier);
}

// POST /api/auth/register
router.post('/register', [
  body('name').trim().notEmpty().escape().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
    .matches(/[0-9]/).withMessage('Password must contain a number'),
  validate,
], asyncHandler(async (req, res) => {
  const db = getDB();
  const { name, email, password, phone, country } = req.body;

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ success: false, message: 'Email already registered' });

  const hashed = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const id = uuidv4();

  db.prepare('INSERT INTO users (id, name, email, password, phone, country) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, email, hashed, phone || null, country || 'SA');

  const user = db.prepare('SELECT id, name, email, role, country FROM users WHERE id = ?').get(id);
  logAction(id, 'register', 'user', id, null, req.ip);
  res.status(201).json({ success: true, data: { ...user, token: generateToken(id) } });
}));

// POST /api/auth/login
router.post('/login', [
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
  validate,
], asyncHandler(async (req, res) => {
  const db = getDB();
  const { email, password } = req.body;

  const lockout = checkLockout(db, email);
  if (lockout.locked) {
    return res.status(429).json({ success: false, message: `Account locked. Try again in ${lockout.remaining} minutes.` });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user) {
    recordFailedAttempt(db, email);
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const locked = recordFailedAttempt(db, email);
    if (locked) return res.status(429).json({ success: false, message: `Too many failed attempts. Account locked for ${LOCKOUT_DURATION_MIN} minutes.` });
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  clearAttempts(db, email);
  logAction(user.id, 'login', 'user', user.id, null, req.ip);
  const { password: _, ...safeUser } = user;
  res.json({ success: true, data: { ...safeUser, token: generateToken(user.id) } });
}));

// POST /api/auth/admin-login  (username + password, admin only)
router.post('/admin-login', [
  body('username').trim().notEmpty().withMessage('Username required'),
  body('password').notEmpty().withMessage('Password required'),
  validate,
], asyncHandler(async (req, res) => {
  const db = getDB();
  const { username, password } = req.body;

  const lockout = checkLockout(db, `admin:${username}`);
  if (lockout.locked) {
    return res.status(429).json({ success: false, message: `Account locked. Try again in ${lockout.remaining} minutes.` });
  }

  const user = db.prepare("SELECT * FROM users WHERE username=? AND role='admin'").get(username);
  if (!user) {
    recordFailedAttempt(db, `admin:${username}`);
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    const locked = recordFailedAttempt(db, `admin:${username}`);
    if (locked) return res.status(429).json({ success: false, message: `Too many failed attempts. Account locked for ${LOCKOUT_DURATION_MIN} minutes.` });
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }

  clearAttempts(db, `admin:${username}`);
  logAction(user.id, 'admin_login', 'user', user.id, null, req.ip);
  logger.info(`Admin login: ${username}`, { ip: req.ip });
  const { password: _, ...safeUser } = user;
  res.json({ success: true, data: { ...safeUser, token: generateToken(user.id) } });
}));

// GET /api/auth/profile
router.get('/profile', protect, asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user });
}));

// PUT /api/auth/profile
router.put('/profile', protect, asyncHandler(async (req, res) => {
  const db = getDB();
  const { name, phone, country } = req.body;
  db.prepare("UPDATE users SET name=?, phone=?, country=?, updated_at=datetime('now') WHERE id=?")
    .run(name, phone, country, req.user.id);
  const updated = db.prepare('SELECT id, name, email, phone, country, role FROM users WHERE id = ?').get(req.user.id);
  res.json({ success: true, data: updated });
}));

export default router;
