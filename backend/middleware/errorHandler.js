import logger from '../config/logger.js';
import { NODE_ENV } from '../config/constants.js';

export const errorHandler = (err, req, res, next) => {
  // Respect statusCode set by service/route layer (e.g. err.statusCode = 400)
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // ── Known error types ────────────────────────────────────────

  // SQLite constraint errors
  if (message.includes('UNIQUE constraint failed')) {
    statusCode = 409;
    message = 'Duplicate entry — this record already exists.';
  } else if (message.includes('FOREIGN KEY constraint failed')) {
    statusCode = 400;
    message = 'Referenced record does not exist.';
  }

  // Multer file upload errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = 'File too large. Maximum size is 10MB.';
  }
  if (err.message === 'Only image files allowed') {
    statusCode = 415;
    message = 'Only image files (JPEG, PNG, GIF, WebP) are allowed.';
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired, please log in again';
  }

  // CORS errors
  if (err.message === 'Not allowed by CORS') {
    statusCode = 403;
    message = 'Not allowed by CORS';
  }

  // ── Logging ──────────────────────────────────────────────────
  const logMeta = {
    error: err.message,
    ip: req.ip,
    userId: req.user?.id,
  };
  if (NODE_ENV === 'development') {
    logMeta.stack = err.stack?.split('\n').slice(0, 3).join(' ← ');
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} → ${statusCode}`, logMeta);
  } else {
    logger.warn(`${req.method} ${req.originalUrl} → ${statusCode}`, logMeta);
  }

  // ── Response ─────────────────────────────────────────────────
  // Never leak internal details in production for 500 errors
  const safeMessage = (NODE_ENV === 'production' && statusCode === 500)
    ? 'Internal Server Error'
    : message;

  res.status(statusCode).json({
    success: false,
    message: safeMessage,
    ...(NODE_ENV === 'development' && statusCode >= 500 && { stack: err.stack }),
  });
};
