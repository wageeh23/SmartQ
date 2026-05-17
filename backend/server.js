import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import hpp from 'hpp';
import { connectDB, getDB } from './config/db.js';
import { mkdirSync } from 'fs';
import { join, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { protect, adminOnly } from './middleware/auth.js';
import { sanitizeBody } from './middleware/sanitize.js';
import { errorHandler } from './middleware/errorHandler.js';
import { logAction } from './middleware/audit.js';
import { requestLogger } from './middleware/requestLogger.js';
import logger from './config/logger.js';
import { BCRYPT_ROUNDS, MAX_FILE_SIZE, ALLOWED_MIME_TYPES, GENERAL_RATE_LIMIT, AUTH_RATE_LIMIT, UPLOAD_RATE_LIMIT, MAX_BODY_SIZE, STATIC_CACHE_MAX_AGE, DEFAULT_PORT, NODE_ENV, MAX_LOGIN_ATTEMPTS, LOCKOUT_DURATION_MIN } from './config/constants.js';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

// Multer config — save to backend/uploads/
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, join(__dirname, 'uploads')),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${extname(file.originalname)}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only image files allowed'));
  }
});

// Import routes
import productRoutes from './routes/productRoutes.js';
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import cartRoutes from './routes/cartRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';

const app = express();

// ─── RATE LIMITERS ────────────────────────────────────────────
const generalLimiter = rateLimit({
  ...GENERAL_RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  ...AUTH_RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many login attempts, please wait 15 minutes.' },
  skipSuccessfulRequests: true,
});

const uploadLimiter = rateLimit({
  ...UPLOAD_RATE_LIMIT,
  message: { success: false, message: 'Upload limit reached, try again in an hour.' },
});

// ─── ALLOWED ORIGINS ─────────────────────────────────────────
const ALLOWED_ORIGINS = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173',
];

// ─── CORE MIDDLEWARE ─────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      scriptSrc:   ["'self'", "'unsafe-inline'"],
      styleSrc:    ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc:     ["'self'", 'https://fonts.gstatic.com'],
      imgSrc:      ["'self'", 'data:', 'blob:', 'https:', 'http://localhost:5000'],
      connectSrc:  ["'self'", 'http://localhost:5000'],
      frameAncestors: ["'none'"],
    },
  },
  hsts: { maxAge: 31536000, includeSubDomains: true },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
}));

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(compression());
app.use(hpp());
if (NODE_ENV !== 'production') app.use(morgan('dev'));
app.use(express.json({ limit: MAX_BODY_SIZE }));
app.use(express.urlencoded({ extended: true, limit: MAX_BODY_SIZE }));
app.use(sanitizeBody);
app.use(requestLogger);
app.use(generalLimiter);

// Serve uploaded images statically (cross-origin allowed, cached 7 days)
app.use('/uploads', (req, res, next) => {
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Cache-Control', `public, max-age=${STATIC_CACHE_MAX_AGE}, immutable`);
  next();
}, express.static(join(__dirname, 'uploads')));

// Image upload endpoint (admin only)
app.post('/api/admin/upload', protect, adminOnly, uploadLimiter, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  const url = `/uploads/${req.file.filename}`;
  res.json({ success: true, url });
});

// API Routes
app.use('/api/products', productRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);

// Public settings endpoint (frontend reads site config)
app.get('/api/settings', (req, res) => {
  try {
    const db = getDB();
    const rows = db.prepare('SELECT key, value FROM site_settings').all();
    const settings = Object.fromEntries(rows.map(r => [r.key, r.value]));
    res.json({ success: true, data: settings });
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', message: 'SmartQ API is running!' });
});

// Error handling middleware
app.use(errorHandler);

// ─── Serve Frontend (production build) ────────────────────
const DIST_DIR = join(__dirname, '..', 'dist');
app.use(express.static(DIST_DIR));
app.get('*', (req, res) => {
  res.sendFile(join(DIST_DIR, 'index.html'));
});

const PORT = process.env.PORT || DEFAULT_PORT;

const initAdmin = async () => {
  const db = getDB();
  // Ensure username column exists (for older databases)
  try { db.exec("ALTER TABLE users ADD COLUMN username TEXT UNIQUE"); } catch(e) {}

  const adminUsername = process.env.ADMIN_USERNAME || 'admin';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin123';
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@smartq.com';

  const admin = db.prepare("SELECT id, username, password FROM users WHERE role='admin'").get();

  if (!admin) {
    const hashed = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
    db.prepare('INSERT INTO users (id, name, email, username, password, role) VALUES (?,?,?,?,?,?)')
      .run(uuidv4(), 'Admin', adminEmail, adminUsername, hashed, 'admin');
    logger.info(`Admin created — username: ${adminUsername}`);
  } else {
    // Only reset password if RESET_ADMIN=true OR current password no longer matches .env
    const shouldReset = process.env.RESET_ADMIN === 'true';
    const matchesEnv = admin.password ? await bcrypt.compare(adminPassword, admin.password) : false;

    if (shouldReset || !matchesEnv) {
      const hashed = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
      db.prepare('UPDATE users SET username=?, password=? WHERE id=?').run(adminUsername, hashed, admin.id);
      logger.info(`Admin password synced from .env — username: ${adminUsername}`);
    } else {
      // Ensure username is in sync without touching the password
      if (admin.username !== adminUsername) {
        db.prepare('UPDATE users SET username=? WHERE id=?').run(adminUsername, admin.id);
      }
      logger.info(`Admin exists — username: ${adminUsername} (password unchanged)`);
    }
  }

  // Clear any stale lockouts on startup so the user is never permanently locked out
  try {
    const cleared = db.prepare('DELETE FROM login_attempts').run();
    if (cleared.changes > 0) logger.info(`Cleared ${cleared.changes} stale login_attempts record(s)`);
  } catch (_) {}
};

const startServer = async () => {
  try {
    mkdirSync('./data', { recursive: true });
    mkdirSync('./uploads', { recursive: true });
    connectDB();
    await initAdmin();
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${NODE_ENV}`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  }
};

startServer();
