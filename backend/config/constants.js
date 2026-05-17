// ─── Server ────────────────────────────────────────────────
export const DEFAULT_PORT = 5000;
export const NODE_ENV = process.env.NODE_ENV || 'development';

// ─── Auth ──────────────────────────────────────────────────
export const BCRYPT_ROUNDS = 12;
export const JWT_EXPIRY = '7d';
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MIN = 30;

// ─── Rate Limits ───────────────────────────────────────────
export const GENERAL_RATE_LIMIT = { windowMs: 15 * 60 * 1000, max: 150 };
export const AUTH_RATE_LIMIT = { windowMs: 15 * 60 * 1000, max: 10 };
export const UPLOAD_RATE_LIMIT = { windowMs: 60 * 60 * 1000, max: 30 };

// ─── Upload ────────────────────────────────────────────────
export const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml'];

// ─── Body Parser ───────────────────────────────────────────
export const MAX_BODY_SIZE = '1mb';

// ─── Cache ─────────────────────────────────────────────────
export const STATIC_CACHE_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds
export const API_CACHE_MAX_AGE = 60; // 1 minute in seconds

// ─── Pagination ────────────────────────────────────────────
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;
