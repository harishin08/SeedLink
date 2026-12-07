import express from 'express';
import {
  cancelFarmerOrder,
  checkoutOrders,
  getFarmerOrderById,
  getFarmerOrders,
} from '../controllers/orderController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All farmer checkout and order history routes require an authenticated farmer
router.use(protect, authorizeRoles('farmer'));

router.post('/checkout', checkoutOrders);
router.get('/', getFarmerOrders);
router.get('/:id', getFarmerOrderById);
router.patch('/:id/cancel', cancelFarmerOrder);

export default router;
