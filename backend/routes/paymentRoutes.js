import express from 'express';
import { getDB } from '../config/db.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { logAction } from '../middleware/audit.js';
import logger from '../config/logger.js';
import asyncHandler from '../utils/asyncHandler.js';
import { paymentSessionRules, paymentVerifyRules } from '../utils/validators.js';
import {
  createPaymentSession,
  verifyPayment,
  handleWebhook,
  getTransactions,
  getEnabledGateways,
} from '../services/paymentGateway.js';

const router = express.Router();

// GET /api/payments/gateways — list enabled gateways (public)
router.get('/gateways', asyncHandler(async (req, res) => {
  const gateways = getEnabledGateways();
  res.json({ success: true, data: gateways });
}));

// POST /api/payments/create-session — create payment session for an order
router.post('/create-session', protect, paymentSessionRules, asyncHandler(async (req, res) => {
  const { orderId, gateway } = req.body;

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const callbackUrls = {
    success: `${frontendUrl}/checkout/success?order_id=${orderId}&gateway=${gateway}`,
    cancel: `${frontendUrl}/checkout/cancel?order_id=${orderId}`,
  };

  const result = await createPaymentSession({ orderId, gateway, callbackUrls });

  logAction(req.user.id, 'payment_session_created', 'payment', result.transactionId, JSON.stringify({ gateway, orderId }), req.ip);

  res.json({ success: true, data: result });
}));

// GET /api/payments/verify — verify payment status
router.get('/verify', protect, paymentVerifyRules, asyncHandler(async (req, res) => {
  const { session_id, gateway } = req.query;
  const result = await verifyPayment({ sessionId: session_id, gateway });
  res.json({ success: true, data: result });
}));

// POST /api/payments/webhook/:gateway — receive payment webhook
router.post('/webhook/:gateway', express.raw({ type: 'application/json' }), asyncHandler(async (req, res) => {
  const { gateway } = req.params;
  const result = await handleWebhook({ gateway, body: req.body, headers: req.headers });
  logger.info(`Webhook received: ${gateway}`, { processed: result.processed });
  res.json({ received: true });
}));

// GET /api/payments/transactions — admin: list all transactions
router.get('/transactions', protect, adminOnly, asyncHandler(async (req, res) => {
  const { page, limit, status, gateway } = req.query;
  const result = getTransactions({ page, limit, status, gateway });
  res.json({ success: true, ...result });
}));

// GET /api/payments/stats — admin: payment stats
router.get('/stats', protect, adminOnly, asyncHandler(async (req, res) => {
  const db = getDB();

  const totalRevenue = db.prepare("SELECT COALESCE(SUM(amount), 0) as total FROM payment_transactions WHERE status = 'paid'").get().total;
  const totalTransactions = db.prepare('SELECT COUNT(*) as c FROM payment_transactions').get().c;
  const paidTransactions = db.prepare("SELECT COUNT(*) as c FROM payment_transactions WHERE status = 'paid'").get().c;
  const pendingTransactions = db.prepare("SELECT COUNT(*) as c FROM payment_transactions WHERE status = 'pending'").get().c;
  const failedTransactions = db.prepare("SELECT COUNT(*) as c FROM payment_transactions WHERE status = 'failed'").get().c;

  const byGateway = db.prepare(`
    SELECT gateway, COUNT(*) as count, COALESCE(SUM(CASE WHEN status='paid' THEN amount ELSE 0 END), 0) as revenue
    FROM payment_transactions GROUP BY gateway
  `).all();

  res.json({
    success: true,
    data: { totalRevenue, totalTransactions, paidTransactions, pendingTransactions, failedTransactions, byGateway },
  });
}));

export default router;
