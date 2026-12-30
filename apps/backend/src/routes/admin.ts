import express from 'express';
import { authenticateAdmin } from '../middleware/auth';
import { createProduct, getAdminProducts, getStats, updateStock, updateProductStatus } from '../controllers/productController';

const router = express.Router();

// Apply Admin Middleware to all routes
router.use(authenticateAdmin);

router.get('/stats', getStats);

// Products
router.get('/products', getAdminProducts);
router.post('/product', createProduct);
router.put('/product/:id/status', updateProductStatus);
router.put('/stock', updateStock);

export default router;
