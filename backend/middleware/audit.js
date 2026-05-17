import { getDB } from '../config/db.js';
import logger from '../config/logger.js';

export function auditLog(action, entity = null, entityId = null, details = null) {
  return (req, res, next) => {
    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (body?.success) {
        try {
          const db = getDB();
          const userId = req.user?.id || null;
          const ip = req.ip || req.connection?.remoteAddress || 'unknown';
          db.prepare('INSERT INTO audit_log (user_id, action, entity, entity_id, details, ip_address) VALUES (?,?,?,?,?,?)')
            .run(userId, action, entity, entityId || req.params?.id || null, details || null, ip);
        } catch (e) {
          logger.warn('Audit log failed', { error: e.message });
        }
      }
      return originalJson(body);
    };
    next();
  };
}

export function logAction(userId, action, entity, entityId, details, ip) {
  try {
    const db = getDB();
    db.prepare('INSERT INTO audit_log (user_id, action, entity, entity_id, details, ip_address) VALUES (?,?,?,?,?,?)')
      .run(userId, action, entity, entityId, typeof details === 'string' ? details : JSON.stringify(details), ip);
  } catch (e) {
    logger.warn('Audit log failed', { error: e.message });
  }
}
