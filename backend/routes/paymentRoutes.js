import express from 'express';
import {
  collectCodPayment,
  createRazorpayPaymentOrder,
  getPaymentByCheckoutGroup,
  getPaymentHistory,
  initiatePaymentRefund,
  recordRazorpayFailure,
  selectCashOnDelivery,
  verifyRazorpayPayment,
} from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Note: /api/payments/webhook is mounted directly in server.js before express.json()
// so it receives the untouched raw Request Buffer for HMAC-SHA256 verification.

router.use(protect);

// Farmer payment initiation, verification & COD selection
router.post('/create-order', authorizeRoles('farmer'), createRazorpayPaymentOrder);
router.post('/verify', authorizeRoles('farmer'), verifyRazorpayPayment);
router.post('/failure', authorizeRoles('farmer'), recordRazorpayFailure);
router.post('/cod/select', authorizeRoles('farmer'), selectCashOnDelivery);

// Admin COD collection & refund initiation
router.post('/cod/collect', authorizeRoles('admin'), collectCodPayment);
router.post('/:paymentId/refund', authorizeRoles('admin'), initiatePaymentRefund);

// Shared authenticated reads (static /history before /:checkoutGroupId)
router.get('/history', authorizeRoles('farmer', 'admin'), getPaymentHistory);
router.get(
  '/:checkoutGroupId',
  authorizeRoles('farmer', 'admin'),
  getPaymentByCheckoutGroup
);

export default router;
