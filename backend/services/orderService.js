import { getDB } from '../config/db.js';
import { v4 as uuidv4 } from 'uuid';

/**
 * Get order with its items.
 */
export function getOrderWithItems(db, orderId) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  if (!order) return null;
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
  return order;
}

/**
 * Create an order — wrapped in a DB transaction for data integrity.
 * Validates products, calculates totals, inserts order + items, clears cart.
 */
export function createOrder(db, { userId, items, shippingAddress, paymentMethod = 'cod', notes }) {
  if (!items?.length) {
    const err = new Error('No items provided');
    err.statusCode = 400;
    throw err;
  }

  // Idempotency: check for duplicate orders within the last 60 seconds
  const recentDuplicate = db.prepare(
    `SELECT id FROM orders
     WHERE user_id = ? AND payment_method = ? AND created_at > datetime('now', '-60 seconds')
     ORDER BY created_at DESC LIMIT 1`
  ).get(userId, paymentMethod);

  if (recentDuplicate) {
    return getOrderWithItems(db, recentDuplicate.id);
  }

  let totalAmount = 0;
  const orderItems = [];

  for (const item of items) {
    const product = db.prepare('SELECT * FROM products WHERE id = ? AND in_stock = 1 AND is_active = 1').get(item.productId);
    if (!product) {
      const err = new Error(`Product ${item.productId} not found or out of stock`);
      err.statusCode = 400;
      throw err;
    }
    if (product.stock_quantity < item.quantity) {
      const err = new Error(`Insufficient stock for "${product.name}" (available: ${product.stock_quantity})`);
      err.statusCode = 400;
      throw err;
    }
    orderItems.push({ product, quantity: item.quantity });
    totalAmount += product.price * item.quantity;
  }

  const shippingCost = totalAmount > 500 ? 0 : 25;
  const finalAmount = totalAmount + shippingCost;
  const orderId = uuidv4();

  // Transaction: insert order + items + decrement stock + clear cart
  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO orders (id, user_id, total_amount, shipping_cost, final_amount, payment_method, notes,
       shipping_street, shipping_city, shipping_state, shipping_zip, shipping_country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(orderId, userId, totalAmount, shippingCost, finalAmount, paymentMethod, notes || null,
      shippingAddress?.street, shippingAddress?.city, shippingAddress?.state,
      shippingAddress?.zipCode, shippingAddress?.country);

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, name, image, price, quantity) VALUES (?, ?, ?, ?, ?, ?)'
    );
    const decrementStock = db.prepare(
      'UPDATE products SET stock_quantity = stock_quantity - ? WHERE id = ?'
    );

    for (const { product, quantity } of orderItems) {
      insertItem.run(orderId, product.id, product.name, product.image, product.price, quantity);
      decrementStock.run(quantity, product.id);
    }

    // Clear user's cart
    db.prepare('DELETE FROM cart_items WHERE user_id = ?').run(userId);
  });

  tx();
  return getOrderWithItems(db, orderId);
}
