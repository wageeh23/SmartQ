import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { mkdirSync } from 'fs';
import { connectDB, getDB } from './config/db.js';

dotenv.config();

const products = [
  { name: 'Pro Power 12V Car Battery', description: 'High-performance car battery for all vehicles.', price: 299, category: 'car', image: 'https://images.unsplash.com/photo-1620288627223-64a7e2e0d29e?w=600', rating: 4.8, reviews: 124, sku: 'SQ-CAR-12V-001', featured: 1,
    specs: [{ label: 'Voltage', value: '12V' }, { label: 'Capacity', value: '70Ah' }, { label: 'CCA', value: '600A' }, { label: 'Warranty', value: '2 Years' }],
    features: ['Maintenance-free', 'High CCA', 'Vibration resistant', 'Extended life'] },

  { name: 'Ultra Life Phone Battery', description: 'Premium phone battery compatible with major brands.', price: 49, category: 'phone', image: 'https://images.unsplash.com/photo-1609592834577-59ae00e4e89e?w=600', rating: 4.9, reviews: 89, sku: 'SQ-PHN-4500-002', featured: 1,
    specs: [{ label: 'Capacity', value: '4500mAh' }, { label: 'Voltage', value: '3.85V' }, { label: 'Type', value: 'Li-Polymer' }, { label: 'Warranty', value: '1 Year' }],
    features: ['Fast charging', 'Overcharge protection', 'Temp resistant'] },

  { name: 'PowerMax Laptop Battery', description: 'Premium laptop battery with fast charging.', price: 89, category: 'laptop', image: 'https://images.unsplash.com/photo-1593642634443-55adaa723a19?w=600', rating: 4.7, reviews: 156, sku: 'SQ-LAP-5200-003', featured: 1,
    specs: [{ label: 'Capacity', value: '5200mAh' }, { label: 'Voltage', value: '11.1V' }, { label: 'Cells', value: '6 Cell' }],
    features: ['Grade A cells', 'Smart power', 'Overheat protection'] },

  { name: 'Home Energy Storage', description: 'Large capacity home energy storage.', price: 599, category: 'home', image: 'https://images.unsplash.com/photo-1620714223084-8fcacc6dfdcd?w=600', rating: 4.6, reviews: 78, sku: 'SQ-HME-5KWH-004', featured: 1,
    specs: [{ label: 'Capacity', value: '5kWh' }, { label: 'Voltage', value: '48V' }, { label: 'Type', value: 'LiFePO4' }],
    features: ['Deep cycle', 'Solar ready', 'BMS protection'] },

  { name: 'Heavy Duty Truck Battery', description: 'Heavy-duty battery for trucks and SUVs.', price: 449, category: 'car', image: 'https://images.unsplash.com/photo-1619642752583-6b0a67ba0c32?w=600', rating: 4.7, reviews: 92, sku: 'SQ-TRK-12V-005', featured: 0,
    specs: [{ label: 'Voltage', value: '12V' }, { label: 'Capacity', value: '100Ah' }, { label: 'CCA', value: '900A' }],
    features: ['Dual purpose', 'Weather resistant', 'High vibration tolerance'] },

  { name: 'Smartphone Pro Battery', description: 'Premium battery for latest smartphones.', price: 59, category: 'phone', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa3?w=600', rating: 4.8, reviews: 203, sku: 'SQ-PHN-5000-006', featured: 0,
    specs: [{ label: 'Capacity', value: '5000mAh' }, { label: 'Type', value: 'Li-Polymer' }],
    features: ['High density', 'QC 4.0 support', 'IC protection'] },

  { name: 'MacBook Pro Battery', description: 'Original quality MacBook Pro replacement.', price: 129, category: 'laptop', image: 'https://images.unsplash.com/photo-1517336714733-10e19fac90c2?w=600', rating: 4.9, reviews: 167, sku: 'SQ-MBP-7336-007', featured: 0,
    specs: [{ label: 'Capacity', value: '7336mAh' }, { label: 'Voltage', value: '11.36V' }],
    features: ['Original quality', 'Precise fit', 'Smart chip'] },

  { name: 'Solar Power Bank', description: 'Portable solar power bank for outdoor use.', price: 199, category: 'home', image: 'https://images.unsplash.com/photo-1509391365889-3a5d38521754?w=600', rating: 4.5, reviews: 145, sku: 'SQ-SLR-30K-008', featured: 0,
    specs: [{ label: 'Capacity', value: '30000mAh' }, { label: 'Solar', value: '5W panel' }],
    features: ['Solar charging', 'LED flashlight', 'IP65 waterproof'] }
];

const seed = async () => {
  try {
    mkdirSync('./data', { recursive: true });
    const db = connectDB();

    // Clear tables
    db.exec('DELETE FROM order_items; DELETE FROM orders; DELETE FROM cart_items; DELETE FROM product_features; DELETE FROM product_specs; DELETE FROM products; DELETE FROM users;');

    // Insert products
    const insertProduct = db.prepare(`INSERT INTO products (id, name, description, price, category, image, rating, reviews, sku, featured, in_stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
    const insertSpec = db.prepare('INSERT INTO product_specs (product_id, label, value) VALUES (?, ?, ?)');
    const insertFeature = db.prepare('INSERT INTO product_features (product_id, feature) VALUES (?, ?)');

    for (const p of products) {
      const id = uuidv4();
      insertProduct.run(id, p.name, p.description, p.price, p.category, p.image, p.rating, p.reviews, p.sku, p.featured);
      p.specs.forEach(s => insertSpec.run(id, s.label, s.value));
      p.features.forEach(f => insertFeature.run(id, f));
    }

    // Insert admin user
    const adminPass = await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin123', 12);
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    db.prepare('INSERT INTO users (id, name, email, username, password, role) VALUES (?, ?, ?, ?, ?, ?)')
      .run(uuidv4(), 'Admin', process.env.ADMIN_EMAIL || 'admin@smartq.com', adminUsername, adminPass, 'admin');

    console.log('Seed completed successfully!');
    console.log(`- ${products.length} products inserted`);
    console.log(`- Admin username: ${adminUsername}`);
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
};

seed();
