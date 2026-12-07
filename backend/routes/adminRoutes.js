import express from 'express';
import {
  approveProduct,
  getAdminProductById,
  getAllProductsForAdmin,
  getPendingProductsForAdmin,
  rejectProduct,
} from '../controllers/adminProductController.js';
import {
  getAdminOrderById,
  getAllOrdersForAdmin,
} from '../controllers/adminOrderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All routes require authenticated admin role
router.use(protect, authorizeRoles('admin'));

router.get('/products/pending', getPendingProductsForAdmin);
router.get('/products', getAllProductsForAdmin);
router.get('/products/:id', getAdminProductById);
router.patch('/products/:id/approve', approveProduct);
router.patch('/products/:id/reject', rejectProduct);

// Phase 5: Read-only Admin Order Monitoring
router.get('/orders', getAllOrdersForAdmin);
router.get('/orders/:id', getAdminOrderById);

export default router;
