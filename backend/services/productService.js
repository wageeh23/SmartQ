import { getDB } from '../config/db.js';

/**
 * Batch-load specs, features, images, and country_prices for a list of product IDs.
 * Solves N+1 query problem — uses 4 queries total instead of 3×N.
 */
function batchLoadRelations(db, productIds) {
  if (!productIds.length) return { specs: {}, features: {}, images: {}, countryPrices: {} };

  const placeholders = productIds.map(() => '?').join(',');

  const specsRows = db.prepare(
    `SELECT product_id, label, value FROM product_specs WHERE product_id IN (${placeholders})`
  ).all(...productIds);

  const featuresRows = db.prepare(
    `SELECT product_id, feature FROM product_features WHERE product_id IN (${placeholders})`
  ).all(...productIds);

  const imagesRows = db.prepare(
    `SELECT product_id, url FROM product_images WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC`
  ).all(...productIds);

  const pricesRows = db.prepare(
    `SELECT product_id, country, price FROM product_country_prices WHERE product_id IN (${placeholders})`
  ).all(...productIds);

  // Group by product_id
  const groupBy = (rows, key, mapper) => {
    const map = {};
    for (const row of rows) {
      if (!map[row.product_id]) map[row.product_id] = [];
      map[row.product_id].push(mapper(row));
    }
    return map;
  };

  return {
    specs: groupBy(specsRows, 'product_id', (r) => ({ label: r.label, value: r.value })),
    features: groupBy(featuresRows, 'product_id', (r) => r.feature),
    images: groupBy(imagesRows, 'product_id', (r) => r.url),
    countryPrices: groupBy(pricesRows, 'product_id', (r) => ({ country: r.country, price: r.price })),
  };
}

/**
 * Enrich a single product object with its relations.
 */
export function getProductWithDetails(db, id) {
  const product = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(id);
  if (!product) return null;
  const relations = batchLoadRelations(db, [id]);
  return {
    ...product,
    specs: relations.specs[id] || [],
    features: relations.features[id] || [],
    extra_images: relations.images[id] || [],
    country_prices: relations.countryPrices[id] || [],
  };
}

/**
 * Enrich a list of product objects with their relations (batch — efficient).
 */
export function enrichProducts(db, products) {
  const ids = products.map((p) => p.id);
  const relations = batchLoadRelations(db, ids);
  return products.map((p) => ({
    ...p,
    specs: relations.specs[p.id] || [],
    features: relations.features[p.id] || [],
    extra_images: relations.images[p.id] || [],
    country_prices: relations.countryPrices[p.id] || [],
  }));
}

/**
 * Create a product with specs, features, country prices — wrapped in a transaction.
 */
export function createProduct(db, data) {
  const { id, name, description, price, original_price, category, image, sku,
          featured, in_stock, stock_quantity, specs = [], features = [], country_prices = [] } = data;

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO products (id, name, description, price, original_price, category, image, sku, featured, in_stock, stock_quantity)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, name, description, price, original_price || null, category, image, sku,
      featured ? 1 : 0, in_stock !== false ? 1 : 0, stock_quantity || 100);

    const insertSpec = db.prepare('INSERT INTO product_specs (product_id, label, value) VALUES (?, ?, ?)');
    for (const s of specs) insertSpec.run(id, s.label, s.value);

    const insertFeat = db.prepare('INSERT INTO product_features (product_id, feature) VALUES (?, ?)');
    for (const f of features) insertFeat.run(id, f);

    const insertPrice = db.prepare('INSERT OR REPLACE INTO product_country_prices (product_id, country, price) VALUES (?, ?, ?)');
    for (const cp of country_prices) insertPrice.run(id, cp.country, cp.price);
  });

  tx();
  return getProductWithDetails(db, id);
}

/**
 * Update a product with specs, features, country prices — wrapped in a transaction.
 */
export function updateProduct(db, id, data) {
  const { name, description, price, original_price, category, image,
          featured, in_stock, stock_quantity, specs = [], features = [], country_prices = [] } = data;

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE products SET name=?, description=?, price=?, original_price=?, category=?, image=?,
       featured=?, in_stock=?, stock_quantity=?, updated_at=datetime('now') WHERE id=?`
    ).run(name, description, price, original_price || null, category, image,
      featured ? 1 : 0, in_stock !== false ? 1 : 0, stock_quantity || 100, id);

    // Replace specs, features, and country prices
    db.prepare('DELETE FROM product_specs WHERE product_id=?').run(id);
    db.prepare('DELETE FROM product_features WHERE product_id=?').run(id);
    db.prepare('DELETE FROM product_country_prices WHERE product_id=?').run(id);

    const insertSpec = db.prepare('INSERT INTO product_specs (product_id, label, value) VALUES (?, ?, ?)');
    for (const s of specs) insertSpec.run(id, s.label, s.value);

    const insertFeat = db.prepare('INSERT INTO product_features (product_id, feature) VALUES (?, ?)');
    for (const f of features) insertFeat.run(id, f);

    const insertPrice = db.prepare('INSERT OR REPLACE INTO product_country_prices (product_id, country, price) VALUES (?, ?, ?)');
    for (const cp of country_prices) insertPrice.run(id, cp.country, cp.price);
  });

  tx();
  return getProductWithDetails(db, id);
}
