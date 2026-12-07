import mongoose from 'mongoose';
import Order, {
  ORDER_STATUSES,
  SUPPLIER_ORDER_TRANSITIONS,
} from '../models/Order.js';
import Product from '../models/Product.js';
import { HttpError, roundCurrency, runInTransaction } from '../utils/orderUtils.js';
import { sanitizeString } from '../utils/validationUtils.js';

/**
 * @desc    List orders containing the authenticated supplier's products only
 * @route   GET /api/supplier/orders
 * @access  Private (Supplier)
 */
export const getSupplierOrders = async (req, res, next) => {
  try {
    const supplierId = req.user._id;
    const { status, q, startDate, endDate } = req.query;
    const query = { supplier: supplierId };

    if (status && ORDER_STATUSES.includes(status)) {
      query.status = status;
    }

    if (startDate || endDate) {
      const dateFilter = {};
      if (startDate) {
        const parsedStart = new Date(startDate);
        if (!Number.isNaN(parsedStart.getTime())) {
          dateFilter.$gte = parsedStart;
        }
      }
      if (endDate) {
        const parsedEnd = new Date(endDate);
        if (!Number.isNaN(parsedEnd.getTime())) {
          parsedEnd.setHours(23, 59, 59, 999);
          dateFilter.$lte = parsedEnd;
        }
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
        { 'deliveryAddress.recipientName': regex },
        { 'deliveryAddress.phoneNumber': regex },
        { 'items.productName': regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const [orders, total, statusBuckets] = await Promise.all([
      Order.find(query)
        .populate('farmer', 'fullName email mobileNumber state district village')
        .sort({ orderDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query),
      Order.aggregate([
        { $match: { supplier: new mongoose.Types.ObjectId(supplierId) } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            revenue: { $sum: '$orderTotal' },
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
      completedRevenue: 0,
    };
    for (const bucket of statusBuckets) {
      counts[bucket._id] = bucket.count;
      counts.all += bucket.count;
      if (bucket._id === 'completed') {
        counts.completedRevenue = roundCurrency(bucket.revenue);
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
 * @desc    Get single supplier order detail (ownership verified)
 * @route   GET /api/supplier/orders/:id
 * @access  Private (Supplier)
 */
export const getSupplierOrderById = async (req, res, next) => {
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
      .populate('statusHistory.actor', 'fullName role');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage orders for your own products.',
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

/**
 * @desc    Accept, reject (with required reason), or update fulfilment status for a supplier order
 * @route   PATCH /api/supplier/orders/:id/status
 * @access  Private (Supplier)
 */
export const updateSupplierOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const nextStatus = sanitizeString(req.body?.status).toLowerCase();
    const reason = sanitizeString(req.body?.reason);
    const note = sanitizeString(req.body?.note);

    if (!['accepted', 'processing', 'completed', 'rejected'].includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message:
          'Invalid status. Suppliers can set status to accepted, processing, completed, or rejected.',
      });
    }

    if (nextStatus === 'rejected' && reason.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason (at least 3 characters) is required when rejecting an order.',
      });
    }

    if (reason.length > 500 || note.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Reason or note cannot exceed 500 characters.',
      });
    }

    const updatedOrder = await runInTransaction(async (session) => {
      const order = await Order.findById(id).session(session);
      if (!order) {
        throw new HttpError(404, 'Order not found.');
      }

      if (order.supplier.toString() !== req.user._id.toString()) {
        throw new HttpError(
          403,
          'Access denied. You can only update orders belonging to your account.'
        );
      }

      const allowedNext = SUPPLIER_ORDER_TRANSITIONS[order.status] || [];
      if (!allowedNext.includes(nextStatus)) {
        throw new HttpError(
          400,
          `Invalid status transition from '${order.status}' to '${nextStatus}'.`
        );
      }

      const now = new Date();
      const setPayload = { status: nextStatus };

      if (nextStatus === 'accepted') setPayload.acceptedAt = now;
      if (nextStatus === 'processing') setPayload.processingAt = now;
      if (nextStatus === 'completed') setPayload.completedAt = now;
      if (nextStatus === 'rejected') {
        setPayload.rejectedAt = now;
        setPayload.rejectionInfo = {
          reason,
          rejectedBy: req.user._id,
          rejectedAt: now,
        };
      }

      const historyNote =
        nextStatus === 'rejected'
          ? reason
          : note || `Order marked as ${nextStatus} by supplier.`;

      const saved = await Order.findOneAndUpdate(
        {
          _id: order._id,
          supplier: req.user._id,
          status: order.status,
        },
        {
          $set: setPayload,
          $push: {
            statusHistory: {
              status: nextStatus,
              actor: req.user._id,
              actorRole: 'supplier',
              note: historyNote,
              timestamp: now,
            },
          },
        },
        { new: true, session }
      ).populate('farmer', 'fullName email mobileNumber state district village');

      if (!saved) {
        throw new HttpError(
          409,
          'Order status changed concurrently. Please refresh and try again.'
        );
      }

      // Restore inventory atomically when supplier rejects an order
      if (nextStatus === 'rejected') {
        for (const item of saved.items) {
          await Product.updateOne(
            { _id: item.product },
            { $inc: { stockQuantity: item.quantity } },
            { session }
          );
        }
      }

      return saved;
    });

    return res.status(200).json({
      success: true,
      message: `Order ${updatedOrder.orderNumber} updated to ${updatedOrder.status}.`,
      order: updatedOrder,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
};
