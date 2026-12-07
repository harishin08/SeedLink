import mongoose from 'mongoose';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import { roundCurrency } from '../utils/orderUtils.js';

/**
 * @desc    Read-only Admin order monitoring across all farmers and suppliers
 * @route   GET /api/admin/orders
 * @access  Private (Admin)
 */
export const getAllOrdersForAdmin = async (req, res, next) => {
  try {
    const { status, q, startDate, endDate } = req.query;
    const query = {};

    if (status && ORDER_STATUSES.includes(status)) {
      query.status = status;
    }

    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) {
        const parsedStart = new Date(startDate);
        if (Number.isNaN(parsedStart.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid startDate filter.',
          });
        }
        dateFilter.$gte = parsedStart;
      }
      if (endDate) {
        const parsedEnd = new Date(endDate);
        if (Number.isNaN(parsedEnd.getTime())) {
          return res.status(400).json({
            success: false,
            message: 'Invalid endDate filter.',
          });
        }
        parsedEnd.setHours(23, 59, 59, 999);
        dateFilter.$lte = parsedEnd;
      }
      if (Object.keys(dateFilter).length > 0) {
        query.orderDate = dateFilter;
      }
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { orderNumber: regex },
        { checkoutGroupId: regex },
        { 'farmerSnapshot.fullName': regex },
        { 'supplierSnapshot.businessName': regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [orders, total, statusBuckets] = await Promise.all([
      Order.find(query)
        .populate('farmer', 'fullName email mobileNumber state district')
        .populate(
          'supplier',
          'fullName email mobileNumber state district supplierDetails.businessName'
        )
        .sort({ orderDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query),
      Order.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            totalAmount: { $sum: '$orderTotal' },
          },
        },
      ]),
    ]);

    const counts = {
      all: 0,
      pending: 0,
      accepted: 0,
      processing: 0,
      completed: 0,
      rejected: 0,
      cancelled: 0,
      totalValue: 0,
    };
    for (const bucket of statusBuckets) {
      counts[bucket._id] = bucket.count;
      counts.all += bucket.count;
      if (!['rejected', 'cancelled'].includes(bucket._id)) {
        counts.totalValue = roundCurrency(counts.totalValue + bucket.totalAmount);
      }
    }

    return res.status(200).json({
      success: true,
      counts,
      orders,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Read-only Admin single order details view
 * @route   GET /api/admin/orders/:id
 * @access  Private (Admin)
 */
export const getAdminOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await Order.findById(id)
      .populate('farmer', 'fullName email mobileNumber state district village')
      .populate(
        'supplier',
        'fullName email mobileNumber state district supplierDetails.businessName supplierDetails.gstNumber'
      )
      .populate('statusHistory.actor', 'fullName role');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    return res.status(200).json({
      success: true,
      order,
    });
  } catch (err) {
    return next(err);
  }
};
