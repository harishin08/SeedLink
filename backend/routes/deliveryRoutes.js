import express from 'express';
import {
  assignDelivery,
  confirmDelivery,
  getDeliveries,
  getDeliveryById,
  getDeliveryByOrderId,
  updateDeliveryStatus,
  updateSupplierShipmentPrep,
} from '../controllers/deliveryController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect);

// Static and assignment routes before /:id
router.get('/', authorizeRoles('farmer', 'supplier', 'admin'), getDeliveries);
router.post('/assign', authorizeRoles('admin'), assignDelivery);
router.get(
  '/order/:orderId',
  authorizeRoles('farmer', 'supplier', 'admin'),
  getDeliveryByOrderId
);

router.get('/:id', authorizeRoles('farmer', 'supplier', 'admin'), getDeliveryById);
router.patch('/:id/status', authorizeRoles('admin'), updateDeliveryStatus);
router.patch(
  '/:id/shipment',
  authorizeRoles('supplier'),
  updateSupplierShipmentPrep
);
router.patch(
  '/:id/confirm',
  authorizeRoles('admin', 'farmer'),
  confirmDelivery
);

export default router;
