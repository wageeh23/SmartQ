import express from 'express';
import { protect, adminOnly } from '../middleware/auth.js';
import statsRoutes from './admin/statsRoutes.js';
import settingsRoutes from './admin/settingsRoutes.js';
import productAdminRoutes from './admin/productAdminRoutes.js';
import orderAdminRoutes from './admin/orderAdminRoutes.js';
import userAdminRoutes from './admin/userAdminRoutes.js';
import categoryAdminRoutes from './admin/categoryAdminRoutes.js';

const router = express.Router();

// All admin routes require auth + admin role
router.use(protect, adminOnly);

router.use('/stats', statsRoutes);
router.use('/settings', settingsRoutes);
router.use('/products', productAdminRoutes);
router.use('/orders', orderAdminRoutes);
router.use('/users', userAdminRoutes);
router.use('/categories', categoryAdminRoutes);

export default router;
