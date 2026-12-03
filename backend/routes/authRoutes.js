import express from 'express';
import {
  forgotPassword,
  getMe,
  loginAdmin,
  loginFarmer,
  loginSupplier,
  logout,
  registerFarmer,
  registerSupplier,
  resetPassword,
} from '../controllers/authController.js';
import {
  getAdminDashboardStats,
  updateSupplierApprovalStatus,
} from '../controllers/dashboardController.js';
import { protect, requireApprovedSupplier } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';
import { authRateLimiter } from '../middleware/rateLimitMiddleware.js';
import { uploadSupplierLicense } from '../middleware/uploadMiddleware.js';

const router = express.Router();

// Farmer authentication routes
router.post('/farmer/register', registerFarmer);
router.post('/farmer/login', authRateLimiter, loginFarmer);

// Supplier authentication routes
router.post('/supplier/register', uploadSupplierLicense, registerSupplier);
router.post('/supplier/login', authRateLimiter, loginSupplier);

// Admin authentication routes (no public registration)
router.post('/admin/login', authRateLimiter, loginAdmin);

// Shared session & password recovery routes
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/forgot-password', authRateLimiter, forgotPassword);
router.post('/reset-password', authRateLimiter, resetPassword);

// Role-protected dashboard & verification endpoints
router.get('/admin/stats', protect, authorizeRoles('admin'), getAdminDashboardStats);
router.patch(
  '/admin/suppliers/:id/status',
  protect,
  authorizeRoles('admin'),
  updateSupplierApprovalStatus
);

// Phase 3 readiness verification route for supplier approval gate
router.get(
  '/supplier/product-access-check',
  protect,
  authorizeRoles('supplier'),
  requireApprovedSupplier,
  (_req, res) => {
    res.status(200).json({
      success: true,
      message: 'Supplier is approved for product management.',
    });
  }
);

export default router;
