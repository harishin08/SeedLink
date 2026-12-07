import express from 'express';
import {
  createSupplierProduct,
  deleteSupplierProduct,
  getMyProductById,
  getMyProducts,
  getSupplierDashboard,
  getSupplierProfile,
  updateSupplierProduct,
  updateSupplierProductStock,
  updateSupplierProfile,
} from '../controllers/supplierProductController.js';
import {
  getSupplierOrderById,
  getSupplierOrders,
  updateSupplierOrderStatus,
} from '../controllers/supplierOrderController.js';
import { protect, requireApprovedSupplier } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { uploadProductImages } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// All routes require authenticated supplier role
router.use(protect, authorizeRoles('supplier'));

router.get('/dashboard', getSupplierDashboard);
router.get('/profile', getSupplierProfile);
router.put('/profile', updateSupplierProfile);
router.get('/products', getMyProducts);
router.get('/products/:id', getMyProductById);

// Product creation, modification, stock updates, and deletion require admin-approved supplier account
router.post('/products', requireApprovedSupplier, uploadProductImages, createSupplierProduct);
router.put('/products/:id', requireApprovedSupplier, uploadProductImages, updateSupplierProduct);
router.patch('/products/:id/stock', requireApprovedSupplier, updateSupplierProductStock);
router.delete('/products/:id', requireApprovedSupplier, deleteSupplierProduct);

// Phase 5: Supplier Order Management
router.get('/orders', getSupplierOrders);
router.get('/orders/:id', getSupplierOrderById);
router.patch('/orders/:id/status', updateSupplierOrderStatus);

export default router;
