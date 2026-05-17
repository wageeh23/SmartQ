import { body, param, query, validationResult } from 'express-validator';

/**
 * Middleware: check validation results and return 400 if errors exist.
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }
  next();
};

// ─── Product Validators ──────────────────────────────────────
export const productCreateRules = [
  body('name').trim().notEmpty().withMessage('Product name is required')
    .isLength({ max: 200 }).withMessage('Name must be under 200 characters'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('sku').trim().notEmpty().withMessage('SKU is required'),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('original_price').optional({ nullable: true }).isFloat({ gt: 0 }),
  body('featured').optional().isBoolean(),
  body('in_stock').optional().isBoolean(),
  body('stock_quantity').optional().isInt({ min: 0 }),
  body('specs').optional().isArray(),
  body('specs.*.label').optional().trim().notEmpty(),
  body('specs.*.value').optional().trim().notEmpty(),
  body('features').optional().isArray(),
  body('features.*').optional().trim().notEmpty(),
  body('country_prices').optional().isArray(),
  body('country_prices.*.country').optional().trim().notEmpty(),
  body('country_prices.*.price').optional().isFloat({ gt: 0 }),
  validate,
];

export const productUpdateRules = [
  param('id').trim().notEmpty().withMessage('Product ID is required'),
  body('name').trim().notEmpty().withMessage('Product name is required'),
  body('price').isFloat({ gt: 0 }).withMessage('Price must be a positive number'),
  body('category').trim().notEmpty().withMessage('Category is required'),
  body('description').optional().trim().isLength({ max: 5000 }),
  body('original_price').optional({ nullable: true }).isFloat({ gt: 0 }),
  body('featured').optional().isBoolean(),
  body('in_stock').optional().isBoolean(),
  body('stock_quantity').optional().isInt({ min: 0 }),
  validate,
];

// ─── Order Validators ────────────────────────────────────────
export const orderCreateRules = [
  body('items').isArray({ min: 1 }).withMessage('At least one item is required'),
  body('items.*.productId').trim().notEmpty().withMessage('Product ID is required'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('shippingAddress').isObject().withMessage('Shipping address is required'),
  body('shippingAddress.street').trim().notEmpty().withMessage('Street is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.country').trim().notEmpty().withMessage('Country is required'),
  body('paymentMethod').optional().isIn(['cod', 'whatsapp', 'stripe', 'paypal', 'paymob', 'moyasar', 'paystack', 'telr']),
  body('notes').optional().trim().isLength({ max: 1000 }),
  validate,
];

// ─── Cart Validators ─────────────────────────────────────────
export const cartAddRules = [
  body('productId').trim().notEmpty().withMessage('Product ID is required'),
  body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  validate,
];

export const cartUpdateRules = [
  body('productId').trim().notEmpty().withMessage('Product ID is required'),
  body('quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  validate,
];

// ─── Payment Validators ──────────────────────────────────────
export const paymentSessionRules = [
  body('orderId').trim().notEmpty().withMessage('Order ID is required'),
  body('gateway').trim().notEmpty().withMessage('Gateway is required')
    .isIn(['stripe', 'paypal', 'paymob', 'moyasar', 'paystack', 'telr', 'cod', 'whatsapp']),
  validate,
];

export const paymentVerifyRules = [
  query('session_id').trim().notEmpty().withMessage('Session ID is required'),
  query('gateway').trim().notEmpty().withMessage('Gateway is required'),
  validate,
];

// ─── Category Validators ─────────────────────────────────────
export const categoryCreateRules = [
  body('name_en').trim().notEmpty().withMessage('English name is required'),
  body('name_ar').trim().notEmpty().withMessage('Arabic name is required'),
  body('slug').trim().notEmpty().withMessage('Slug is required')
    .matches(/^[a-z0-9-]+$/).withMessage('Slug must be lowercase alphanumeric with hyphens'),
  body('icon').optional().trim(),
  body('sort_order').optional().isInt({ min: 0 }),
  validate,
];

export const categoryUpdateRules = [
  param('id').trim().notEmpty().withMessage('Category ID is required'),
  body('name_en').trim().notEmpty().withMessage('English name is required'),
  body('name_ar').trim().notEmpty().withMessage('Arabic name is required'),
  body('icon').optional().trim(),
  body('sort_order').optional().isInt({ min: 0 }),
  body('is_active').optional().isBoolean(),
  validate,
];

// ─── User Admin Validators ───────────────────────────────────
export const userCreateRules = [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('phone').optional().trim(),
  body('country').optional().trim(),
  body('role').optional().isIn(['customer', 'admin']),
  validate,
];

export const userUpdateRules = [
  param('id').trim().notEmpty().withMessage('User ID is required'),
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('password').optional().isLength({ min: 8 }),
  body('phone').optional().trim(),
  body('country').optional().trim(),
  body('role').optional().isIn(['customer', 'admin']),
  validate,
];

// ─── Settings Validators ─────────────────────────────────────
export const settingsUpdateRules = [
  body().isObject().withMessage('Request body must be an object'),
  validate,
];

// ─── Order Status Validators ─────────────────────────────────
export const orderStatusRules = [
  param('id').trim().notEmpty().withMessage('Order ID is required'),
  body('orderStatus').optional().isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  body('paymentStatus').optional().isIn(['pending', 'paid', 'failed', 'refunded']),
  validate,
];

// ─── ID Param Validator ──────────────────────────────────────
export const idParamRule = [
  param('id').trim().notEmpty().withMessage('ID parameter is required'),
  validate,
];
