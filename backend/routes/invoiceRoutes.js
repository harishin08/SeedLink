import express from 'express';
import {
  downloadInvoicePdf,
  getInvoiceByOrderId,
  getInvoices,
} from '../controllers/invoiceController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('farmer', 'supplier', 'admin'));

router.get('/', getInvoices);
router.get('/:orderId/download', downloadInvoicePdf);
router.get('/:orderId', getInvoiceByOrderId);

export default router;
