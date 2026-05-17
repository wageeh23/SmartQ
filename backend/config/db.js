import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, '..', 'data', 'smartq.db');

let db;

export const connectDB = () => {
  db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec('PRAGMA foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE,
      password TEXT NOT NULL,
      phone TEXT,
      country TEXT DEFAULT 'SA',
      role TEXT DEFAULT 'customer',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT,
      price REAL NOT NULL,
      original_price REAL,
      category TEXT NOT NULL,
      image TEXT,
      rating REAL DEFAULT 0,
      reviews INTEGER DEFAULT 0,
      in_stock INTEGER DEFAULT 1,
      stock_quantity INTEGER DEFAULT 100,
      sku TEXT UNIQUE NOT NULL,
      featured INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_specs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS product_features (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      feature TEXT NOT NULL,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      quantity INTEGER DEFAULT 1,
      UNIQUE(user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      total_amount REAL NOT NULL,
      shipping_cost REAL DEFAULT 0,
      final_amount REAL NOT NULL,
      payment_method TEXT DEFAULT 'cod',
      payment_status TEXT DEFAULT 'pending',
      order_status TEXT DEFAULT 'pending',
      shipping_street TEXT,
      shipping_city TEXT,
      shipping_state TEXT,
      shipping_zip TEXT,
      shipping_country TEXT,
      notes TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL,
      product_id TEXT NOT NULL,
      name TEXT NOT NULL,
      image TEXT,
      price REAL NOT NULL,
      quantity INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    );
  `);

  // Categories & product images
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name_en TEXT NOT NULL,
      name_ar TEXT NOT NULL,
      icon TEXT DEFAULT '📦',
      slug TEXT UNIQUE NOT NULL,
      sort_order INTEGER DEFAULT 0,
      is_active INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      url TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    INSERT OR IGNORE INTO categories (id, name_en, name_ar, icon, slug, sort_order) VALUES
      ('cat-car',    'Car Batteries',    'بطاريات السيارات', '🚗', 'car',    1),
      ('cat-phone',  'Phone Batteries',  'بطاريات الهواتف',  '📱', 'phone',  2),
      ('cat-laptop', 'Laptop Batteries', 'بطاريات اللابتوب', '💻', 'laptop', 3),
      ('cat-home',   'Home Energy',      'طاقة المنزل',      '🏠', 'home',   4);
  `);

  // New tables for admin
  db.exec(`
    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS product_country_prices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id TEXT NOT NULL,
      country TEXT NOT NULL,
      price REAL NOT NULL,
      UNIQUE(product_id, country),
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    INSERT OR IGNORE INTO site_settings (key, value) VALUES
      ('site_name', 'SmartQ'),
      ('site_logo', ''),
      ('primary_color', '#FFD700'),
      ('secondary_color', '#1A1A1A'),
      ('payment_whatsapp_enabled', 'true'),
      ('payment_visa_enabled', 'false'),
      ('whatsapp_number', '+966500000000'),
      ('hero_title', 'Power Your Life with SmartQ'),
      ('hero_subtitle', 'Premium quality batteries for all your devices'),
      ('hero_image', ''),
      ('shipping_cost', '15'),
      ('free_shipping_threshold', '200');
  `);

  // Migration: add username column if not exists
  try { db.exec('ALTER TABLE users ADD COLUMN username TEXT'); } catch (_) {}
  db.exec("CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users(username) WHERE username IS NOT NULL");

  // ─── Performance Indexes ──────────────────────────────────
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
    CREATE INDEX IF NOT EXISTS idx_products_featured ON products(featured) WHERE featured = 1;
    CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);
    CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(order_status);
    CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
    CREATE INDEX IF NOT EXISTS idx_cart_user ON cart_items(user_id);
    CREATE INDEX IF NOT EXISTS idx_product_specs_product ON product_specs(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_features_product ON product_features(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_prices_product ON product_country_prices(product_id);
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active, sort_order);
  `);

  // ─── Audit Log Table ──────────────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      action TEXT NOT NULL,
      entity TEXT,
      entity_id TEXT,
      details TEXT,
      ip_address TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_log(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_action ON audit_log(action);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
  `);

  // ─── Login Attempts Table (Account Lockout) ───────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS login_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      identifier TEXT NOT NULL,
      attempts INTEGER DEFAULT 1,
      locked_until TEXT,
      last_attempt TEXT DEFAULT (datetime('now'))
    );
    CREATE UNIQUE INDEX IF NOT EXISTS idx_login_identifier ON login_attempts(identifier);
  `);

  // ─── Payment Transactions Table ────────────────────────────
  db.exec(`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      gateway TEXT NOT NULL,
      gateway_session_id TEXT,
      gateway_payment_id TEXT,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'SAR',
      status TEXT DEFAULT 'pending',
      metadata TEXT,
      error_message TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
    CREATE INDEX IF NOT EXISTS idx_txn_order ON payment_transactions(order_id);
    CREATE INDEX IF NOT EXISTS idx_txn_user ON payment_transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_txn_status ON payment_transactions(status);
    CREATE INDEX IF NOT EXISTS idx_txn_gateway ON payment_transactions(gateway);
    CREATE INDEX IF NOT EXISTS idx_txn_gateway_session ON payment_transactions(gateway_session_id);
  `);

  console.log('SQLite connected:', DB_PATH);
  return db;
};

export const getDB = () => {
  if (!db) throw new Error('Database not initialized');
  return db;
};
