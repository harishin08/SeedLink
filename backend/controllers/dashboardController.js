import mongoose from 'mongoose';
import User from '../models/User.js';
import { sanitizeUser } from '../utils/tokenUtils.js';

/**
 * @desc    Fetch real database user counts and pending supplier approvals for Admin Dashboard
 * @route   GET /api/auth/admin/stats
 * @access  Private (Admin only)
 */
export const getAdminDashboardStats = async (_req, res, next) => {
  try {
    const [totalUsers, totalFarmers, totalSuppliers, pendingSuppliers, pendingSupplierList] =
      await Promise.all([
        User.countDocuments(),
        User.countDocuments({ role: 'farmer' }),
        User.countDocuments({ role: 'supplier' }),
        User.countDocuments({
          role: 'supplier',
          'supplierDetails.approvalStatus': 'pending',
        }),
        User.find({
          role: 'supplier',
          'supplierDetails.approvalStatus': 'pending',
        })
          .sort({ createdAt: -1 })
          .limit(20),
      ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalUsers,
        totalFarmers,
        totalSuppliers,
        pendingSuppliers,
      },
      pendingSupplierAccounts: pendingSupplierList.map(sanitizeUser),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Approve or reject a supplier account
 * @route   PATCH /api/auth/admin/suppliers/:id/status
 * @access  Private (Admin only)
 */
export const updateSupplierApprovalStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { approvalStatus, approvalNotes } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid supplier ID format.',
      });
    }

    if (!['pending', 'approved', 'rejected'].includes(approvalStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Approval status must be pending, approved, or rejected.',
      });
    }

    const supplier = await User.findOne({ _id: id, role: 'supplier' });
    if (!supplier) {
      return res.status(404).json({
        success: false,
        message: 'Supplier account not found.',
      });
    }

    supplier.supplierDetails.approvalStatus = approvalStatus;
    if (typeof approvalNotes === 'string') {
      supplier.supplierDetails.approvalNotes = approvalNotes.trim();
    }
    await supplier.save();

    return res.status(200).json({
      success: true,
      message: `Supplier status updated to ${approvalStatus}.`,
      user: sanitizeUser(supplier),
    });
  } catch (error) {
    return next(error);
  }
};
