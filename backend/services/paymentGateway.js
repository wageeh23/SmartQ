import { getDB } from '../config/db.js';
import logger from '../config/logger.js';
import { v4 as uuidv4 } from 'uuid';

// ─── Gateway Helpers ──────────────────────────────────────────
function getGatewayConfig() {
  const db = getDB();
  const rows = db.prepare("SELECT key, value FROM site_settings WHERE key LIKE 'payment_%'").all();
  return Object.fromEntries(rows.map(r => [r.key, r.value]));
}

// ─── Stripe Provider ──────────────────────────────────────────
const StripeProvider = {
  name: 'stripe',

  async createSession({ order, config, callbackUrls }) {
    const stripe = (await import('stripe')).default(config.payment_secret_key);
    const lineItems = order.items.map(item => ({
      price_data: {
        currency: (order.currency || 'SAR').toLowerCase(),
        product_data: {
          name: item.name,
          images: item.image ? [item.image] : [],
        },
        unit_amount: Math.round(item.price * 100),
      },
      quantity: item.quantity,
    }));

    if (order.shipping_cost > 0) {
      lineItems.push({
        price_data: {
          currency: (order.currency || 'SAR').toLowerCase(),
          product_data: { name: 'Shipping' },
          unit_amount: Math.round(order.shipping_cost * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      success_url: `${callbackUrls.success}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: callbackUrls.cancel,
      metadata: { order_id: order.id },
    });

    return { sessionId: session.id, url: session.url, gatewayRef: session.id };
  },

  async verifyPayment({ sessionId, config }) {
    const stripe = (await import('stripe')).default(config.payment_secret_key);
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    return {
      paid: session.payment_status === 'paid',
      gatewayPaymentId: session.payment_intent,
      metadata: { status: session.status, paymentStatus: session.payment_status },
    };
  },

  async handleWebhook({ body, headers, config }) {
    const stripe = (await import('stripe')).default(config.payment_secret_key);
    const sig = headers['stripe-signature'];
    const webhookSecret = config.payment_webhook_secret;
    if (!webhookSecret) throw new Error('Webhook secret not configured');

    const event = stripe.webhooks.constructEvent(body, sig, webhookSecret);

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      return {
        orderId: session.metadata.order_id,
        paid: session.payment_status === 'paid',
        gatewayPaymentId: session.payment_intent,
        sessionId: session.id,
      };
    }
    return null;
  },
};

// ─── Moyasar Provider (Saudi Arabia) ──────────────────────────
const MoyasarProvider = {
  name: 'moyasar',

  async createSession({ order, config, callbackUrls }) {
    const res = await fetch('https://api.moyasar.com/v1/invoices', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Basic ${Buffer.from(config.payment_secret_key + ':').toString('base64')}`,
      },
      body: JSON.stringify({
        amount: Math.round(order.final_amount * 100),
        currency: order.currency || 'SAR',
        description: `SmartQ Order #${order.id.slice(0, 8)}`,
        callback_url: callbackUrls.success,
        back_url: callbackUrls.cancel,
        metadata: { order_id: order.id },
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Moyasar session creation failed');

    return { sessionId: data.id, url: data.url, gatewayRef: data.id };
  },

  async verifyPayment({ sessionId, config }) {
    const res = await fetch(`https://api.moyasar.com/v1/invoices/${sessionId}`, {
      headers: {
        Authorization: `Basic ${Buffer.from(config.payment_secret_key + ':').toString('base64')}`,
      },
    });
    const data = await res.json();
    return {
      paid: data.status === 'paid',
      gatewayPaymentId: data.payments?.[0]?.id || sessionId,
      metadata: { status: data.status, amount: data.amount },
    };
  },

  async handleWebhook({ body }) {
    const data = typeof body === 'string' ? JSON.parse(body) : body;
    if (data.type === 'payment_paid') {
      return {
        orderId: data.data?.metadata?.order_id,
        paid: true,
        gatewayPaymentId: data.data?.id,
        sessionId: data.data?.invoice_id,
      };
    }
    return null;
  },
};

// ─── Paystack Provider (Nigeria) ──────────────────────────────
const PaystackProvider = {
  name: 'paystack',

  async createSession({ order, config, callbackUrls }) {
    const res = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.payment_secret_key}`,
      },
      body: JSON.stringify({
        amount: Math.round(order.final_amount * 100),
        currency: order.currency || 'NGN',
        email: order.user_email || 'customer@smartq.com',
        callback_url: callbackUrls.success,
        metadata: { order_id: order.id, cancel_url: callbackUrls.cancel },
      }),
    });
    const data = await res.json();
    if (!data.status) throw new Error(data.message || 'Paystack initialization failed');

    return {
      sessionId: data.data.reference,
      url: data.data.authorization_url,
      gatewayRef: data.data.reference,
    };
  },

  async verifyPayment({ sessionId, config }) {
    const res = await fetch(`https://api.paystack.co/transaction/verify/${sessionId}`, {
      headers: { Authorization: `Bearer ${config.payment_secret_key}` },
    });
    const data = await res.json();
    return {
      paid: data.data?.status === 'success',
      gatewayPaymentId: data.data?.id?.toString() || sessionId,
      metadata: { status: data.data?.status, amount: data.data?.amount },
    };
  },

  async handleWebhook({ body }) {
    const data = typeof body === 'string' ? JSON.parse(body) : body;
    if (data.event === 'charge.success') {
      return {
        orderId: data.data?.metadata?.order_id,
        paid: true,
        gatewayPaymentId: data.data?.id?.toString(),
        sessionId: data.data?.reference,
      };
    }
    return null;
  },
};

// ─── Telr Provider (UAE) ──────────────────────────────────────
const TelrProvider = {
  name: 'telr',

  async createSession({ order, config, callbackUrls }) {
    const res = await fetch('https://secure.telr.com/gateway/order.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'create',
        store: config.payment_telr_store_id || config.payment_public_key,
        authkey: config.payment_secret_key,
        order: {
          cartid: order.id,
          test: config.payment_telr_test === 'true' ? 1 : 0,
          amount: order.final_amount.toFixed(2),
          currency: order.currency || 'AED',
          description: `SmartQ Order #${order.id.slice(0, 8)}`,
        },
        return: {
          authorised: callbackUrls.success,
          declined: callbackUrls.cancel,
          cancelled: callbackUrls.cancel,
        },
      }),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error.message || 'Telr session creation failed');

    return {
      sessionId: data.order?.ref,
      url: data.order?.url,
      gatewayRef: data.order?.ref,
    };
  },

  async verifyPayment({ sessionId, config }) {
    const res = await fetch('https://secure.telr.com/gateway/order.json', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        method: 'check',
        store: config.payment_telr_store_id || config.payment_public_key,
        authkey: config.payment_secret_key,
        order: { ref: sessionId },
      }),
    });
    const data = await res.json();
    const status = data.order?.status?.code;
    return {
      paid: status === '3' || status === 3,
      gatewayPaymentId: data.order?.transaction?.ref || sessionId,
      metadata: { status: data.order?.status },
    };
  },

  async handleWebhook() {
    return null;
  },
};

// ─── Paymob Provider (Egypt / MENA) ───────────────────────────
const PaymobProvider = {
  name: 'paymob',

  async createSession({ order, config, callbackUrls }) {
    // Step 1 — Auth token
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: config.payment_secret_key }),
    });
    const authData = await authRes.json();
    if (!authData.token) throw new Error('Paymob authentication failed');
    const authToken = authData.token;

    // Step 2 — Order registration
    const orderRes = await fetch('https://accept.paymob.com/api/ecommerce/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        delivery_needed: false,
        amount_cents: Math.round(order.final_amount * 100),
        currency: order.currency || 'EGP',
        merchant_order_id: order.id,
        items: order.items.map(item => ({
          name: item.name,
          amount_cents: Math.round(item.price * 100),
          quantity: item.quantity,
        })),
      }),
    });
    const orderData = await orderRes.json();
    if (!orderData.id) throw new Error('Paymob order registration failed');

    // Step 3 — Payment key
    const integrationId = config.payment_paymob_integration_id || config.payment_public_key;
    const keyRes = await fetch('https://accept.paymob.com/api/acceptance/payment_keys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        auth_token: authToken,
        amount_cents: Math.round(order.final_amount * 100),
        expiration: 3600,
        order_id: orderData.id,
        billing_data: {
          first_name: 'Customer', last_name: 'SmartQ',
          email: order.user_email || 'customer@smartq.com',
          phone_number: 'N/A',
          street: order.shipping_street || 'N/A',
          city: order.shipping_city || 'N/A',
          state: order.shipping_state || 'N/A',
          country: order.shipping_country || 'EG',
          postal_code: order.shipping_zip || '00000',
          apartment: 'N/A', floor: 'N/A', building: 'N/A', shipping_method: 'N/A',
        },
        currency: order.currency || 'EGP',
        integration_id: Number(integrationId),
      }),
    });
    const keyData = await keyRes.json();
    if (!keyData.token) throw new Error('Paymob payment key creation failed');

    const iframeId = config.payment_paymob_iframe_id || '';
    const paymentUrl = `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${keyData.token}`;

    return { sessionId: String(orderData.id), url: paymentUrl, gatewayRef: String(orderData.id) };
  },

  async verifyPayment({ sessionId, config }) {
    const authRes = await fetch('https://accept.paymob.com/api/auth/tokens', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: config.payment_secret_key }),
    });
    const authData = await authRes.json();

    const res = await fetch(`https://accept.paymob.com/api/ecommerce/orders/${sessionId}`, {
      headers: { Authorization: `Bearer ${authData.token}` },
    });
    const data = await res.json();
    const paid = data.paid_amount_cents >= data.amount_cents && data.paid_amount_cents > 0;
    return {
      paid,
      gatewayPaymentId: data.id?.toString() || sessionId,
      metadata: { status: data.order_status, paidAmount: data.paid_amount_cents },
    };
  },

  async handleWebhook({ body }) {
    const data = typeof body === 'string' ? JSON.parse(body) : body;
    const txn = data.obj;
    if (txn && txn.success === true) {
      return {
        orderId: txn.order?.merchant_order_id,
        paid: true,
        gatewayPaymentId: txn.id?.toString(),
        sessionId: txn.order?.id?.toString(),
      };
    }
    return null;
  },
};

// ─── PayPal Provider ──────────────────────────────────────────
const PayPalProvider = {
  name: 'paypal',

  async _getAccessToken(config) {
    const clientId = config.payment_public_key;
    const secret = config.payment_secret_key;
    const base = config.payment_paypal_sandbox === 'true'
      ? 'https://api-m.sandbox.paypal.com'
      : 'https://api-m.paypal.com';

    const res = await fetch(`${base}/v1/oauth2/token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString('base64')}`,
      },
      body: 'grant_type=client_credentials',
    });
    const data = await res.json();
    if (!data.access_token) throw new Error('PayPal authentication failed');
    return { token: data.access_token, base };
  },

  async createSession({ order, config, callbackUrls }) {
    const { token, base } = await this._getAccessToken(config);

    const res = await fetch(`${base}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{
          reference_id: order.id,
          description: `SmartQ Order #${order.id.slice(0, 8)}`,
          amount: {
            currency_code: order.currency || 'USD',
            value: order.final_amount.toFixed(2),
            breakdown: {
              item_total: { currency_code: order.currency || 'USD', value: order.total_amount.toFixed(2) },
              shipping: { currency_code: order.currency || 'USD', value: (order.shipping_cost || 0).toFixed(2) },
            },
          },
          items: order.items.map(item => ({
            name: item.name.slice(0, 127),
            unit_amount: { currency_code: order.currency || 'USD', value: item.price.toFixed(2) },
            quantity: String(item.quantity),
          })),
        }],
        payment_source: {
          paypal: {
            experience_context: {
              brand_name: 'SmartQ',
              return_url: callbackUrls.success,
              cancel_url: callbackUrls.cancel,
              user_action: 'PAY_NOW',
              landing_page: 'LOGIN',
            },
          },
        },
      }),
    });
    const data = await res.json();
    if (data.details) throw new Error(data.details.map(d => d.description).join('; ') || 'PayPal order creation failed');

    const approveLink = data.links?.find(l => l.rel === 'payer-action')?.href || data.links?.find(l => l.rel === 'approve')?.href;
    if (!approveLink) throw new Error('PayPal approve URL not found');

    return { sessionId: data.id, url: approveLink, gatewayRef: data.id };
  },

  async verifyPayment({ sessionId, config }) {
    const { token, base } = await this._getAccessToken(config);

    // Capture the payment
    const captureRes = await fetch(`${base}/v2/checkout/orders/${sessionId}/capture`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });
    const captureData = await captureRes.json();

    const paid = captureData.status === 'COMPLETED';
    const capture = captureData.purchase_units?.[0]?.payments?.captures?.[0];

    return {
      paid,
      gatewayPaymentId: capture?.id || sessionId,
      metadata: { status: captureData.status, captureStatus: capture?.status },
    };
  },

  async handleWebhook({ body }) {
    const data = typeof body === 'string' ? JSON.parse(body) : body;
    if (data.event_type === 'CHECKOUT.ORDER.APPROVED') {
      const resource = data.resource;
      return {
        orderId: resource?.purchase_units?.[0]?.reference_id,
        paid: false,
        gatewayPaymentId: resource?.id,
        sessionId: resource?.id,
      };
    }
    if (data.event_type === 'PAYMENT.CAPTURE.COMPLETED') {
      const resource = data.resource;
      return {
        orderId: resource?.supplementary_data?.related_ids?.order_id,
        paid: true,
        gatewayPaymentId: resource?.id,
        sessionId: resource?.supplementary_data?.related_ids?.order_id,
      };
    }
    return null;
  },
};

// ─── COD (Cash on Delivery) ───────────────────────────────────
const CODProvider = {
  name: 'cod',
  async createSession({ order }) {
    return { sessionId: `cod_${order.id}`, url: null, gatewayRef: `cod_${order.id}` };
  },
  async verifyPayment() {
    return { paid: false, gatewayPaymentId: null, metadata: { note: 'COD - pay on delivery' } };
  },
  async handleWebhook() { return null; },
};

// ─── Provider Registry ────────────────────────────────────────
const PROVIDERS = {
  stripe: StripeProvider,
  moyasar: MoyasarProvider,
  paystack: PaystackProvider,
  telr: TelrProvider,
  paymob: PaymobProvider,
  paypal: PayPalProvider,
  cod: CODProvider,
  whatsapp: CODProvider,
};

function getProvider(gateway) {
  const provider = PROVIDERS[gateway];
  if (!provider) throw new Error(`Unknown payment gateway: ${gateway}`);
  return provider;
}

// ─── Public API ───────────────────────────────────────────────
export async function createPaymentSession({ orderId, gateway, callbackUrls }) {
  const db = getDB();
  const config = getGatewayConfig();
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) throw new Error('Order not found');

  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  const user = db.prepare('SELECT email FROM users WHERE id = ?').get(order.user_id);
  order.user_email = user?.email;

  const provider = getProvider(gateway);

  const txnId = uuidv4();
  db.prepare(`INSERT INTO payment_transactions (id, order_id, user_id, gateway, amount, currency, status)
              VALUES (?, ?, ?, ?, ?, ?, 'pending')`)
    .run(txnId, orderId, order.user_id, gateway, order.final_amount, order.shipping_country || 'SAR');

  try {
    const result = await provider.createSession({ order, config, callbackUrls });

    db.prepare("UPDATE payment_transactions SET gateway_session_id = ?, updated_at = datetime('now') WHERE id = ?")
      .run(result.sessionId, txnId);

    db.prepare("UPDATE orders SET payment_method = ? WHERE id = ?").run(gateway, orderId);

    logger.info(`Payment session created`, { gateway, orderId, txnId, sessionId: result.sessionId });

    return { transactionId: txnId, ...result };
  } catch (err) {
    db.prepare("UPDATE payment_transactions SET status = 'failed', error_message = ?, updated_at = datetime('now') WHERE id = ?")
      .run(err.message, txnId);
    throw err;
  }
}

export async function verifyPayment({ sessionId, gateway }) {
  const db = getDB();
  const config = getGatewayConfig();
  const provider = getProvider(gateway);

  const result = await provider.verifyPayment({ sessionId, config });

  const txn = db.prepare('SELECT * FROM payment_transactions WHERE gateway_session_id = ?').get(sessionId);
  if (txn) {
    const newStatus = result.paid ? 'paid' : 'failed';
    db.prepare("UPDATE payment_transactions SET status = ?, gateway_payment_id = ?, metadata = ?, updated_at = datetime('now') WHERE id = ?")
      .run(newStatus, result.gatewayPaymentId, JSON.stringify(result.metadata), txn.id);

    if (result.paid) {
      db.prepare("UPDATE orders SET payment_status = 'paid', order_status = 'confirmed' WHERE id = ?").run(txn.order_id);
      logger.info(`Payment verified: PAID`, { gateway, orderId: txn.order_id, sessionId });
    } else {
      logger.warn(`Payment verified: NOT PAID`, { gateway, orderId: txn.order_id, sessionId });
    }
  }

  return { ...result, transaction: txn };
}

export async function handleWebhook({ gateway, body, headers }) {
  const config = getGatewayConfig();
  const provider = getProvider(gateway);
  const db = getDB();

  const result = await provider.handleWebhook({ body, headers, config });
  if (!result) return { processed: false };

  if (result.paid && result.sessionId) {
    const txn = db.prepare('SELECT * FROM payment_transactions WHERE gateway_session_id = ?').get(result.sessionId);
    if (txn) {
      db.prepare("UPDATE payment_transactions SET status = 'paid', gateway_payment_id = ?, updated_at = datetime('now') WHERE id = ?")
        .run(result.gatewayPaymentId, txn.id);
      db.prepare("UPDATE orders SET payment_status = 'paid', order_status = 'confirmed' WHERE id = ?").run(txn.order_id);
      logger.info(`Webhook: payment confirmed`, { gateway, orderId: txn.order_id });
    }
  }

  return { processed: true, ...result };
}

export function getTransactions({ page = 1, limit = 20, status, gateway }) {
  const db = getDB();
  let sql = `SELECT pt.*, o.final_amount as order_total, u.name as user_name, u.email as user_email
             FROM payment_transactions pt
             LEFT JOIN orders o ON pt.order_id = o.id
             LEFT JOIN users u ON pt.user_id = u.id`;
  const conditions = [];
  const params = [];

  if (status) { conditions.push('pt.status = ?'); params.push(status); }
  if (gateway) { conditions.push('pt.gateway = ?'); params.push(gateway); }
  if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');

  sql += ' ORDER BY pt.created_at DESC LIMIT ? OFFSET ?';
  params.push(Number(limit), (Number(page) - 1) * Number(limit));

  const transactions = db.prepare(sql).all(...params);
  const total = db.prepare('SELECT COUNT(*) as c FROM payment_transactions').get().c;

  return { transactions, pagination: { page: Number(page), limit: Number(limit), total } };
}

export function getEnabledGateways() {
  const config = getGatewayConfig();
  const gateways = [];

  if (config.payment_whatsapp_enabled === 'true') {
    gateways.push({ id: 'whatsapp', name: 'WhatsApp', icon: 'message-circle', color: 'green' });
  }
  if (config.payment_visa_enabled === 'true') {
    const gw = config.payment_gateway || 'stripe';
    const names = { stripe: 'Credit/Debit Card (Stripe)', moyasar: 'Mada / Card (Moyasar)', paystack: 'Card (Paystack)', telr: 'Card (Telr)', paymob: 'Card / Wallet (Paymob)', paypal: 'PayPal' };
    gateways.push({ id: gw, name: names[gw] || 'Card Payment', icon: 'credit-card', color: 'blue' });
  }
  gateways.push({ id: 'cod', name: 'Cash on Delivery', icon: 'banknote', color: 'yellow' });

  return gateways;
}
