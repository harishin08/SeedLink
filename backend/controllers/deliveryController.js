import crypto from 'crypto';
import mongoose from 'mongoose';
import Delivery, {
  ADMIN_DELIVERY_TRANSITIONS,
  DELIVERY_STATUSES,
} from '../models/Delivery.js';
import Order from '../models/Order.js';
import { HttpError, runInTransaction } from '../utils/orderUtils.js';
import { isValidMobileNumber, sanitizeString } from '../utils/validationUtils.js';

const DELIVERY_POPULATE = [
  {
    path: 'order',
    select:
      'orderNumber checkoutGroupId status orderTotal deliveryCharges paymentMethod paymentStatus deliveryAddress items orderDate',
  },
  {
    path: 'farmer',
    select: 'fullName email mobileNumber state district village',
  },
  {
    path: 'supplier',
    select: 'fullName email mobileNumber state district supplierDetails.businessName',
  },
];

/**
 * Ensures a Delivery record exists for a given Order (for backward compatibility with Phase 5 orders).
 */
export const ensureDeliveryForOrder = async (orderDoc) => {
  let delivery = await Delivery.findOne({ order: orderDoc._id }).populate(
    DELIVERY_POPULATE
  );
  if (delivery) return delivery;

  try {
    await Delivery.create({
      order: orderDoc._id,
      checkoutGroupId: orderDoc.checkoutGroupId,
      orderNumber: orderDoc.orderNumber,
      farmer: orderDoc.farmer,
      supplier: orderDoc.supplier,
      status: 'pending',
      history: [
        {
          status: 'pending',
          actorRole: 'system',
          note: 'Delivery record initialized for order.',
          timestamp: orderDoc.orderDate || new Date(),
        },
      ],
    });
  } catch (err) {
    if (err?.code !== 11000) throw err;
  }

  delivery = await Delivery.findOne({ order: orderDoc._id }).populate(
    DELIVERY_POPULATE
  );
  return delivery;
};

const syncMissingDeliveriesForScope = async (scopeFilter) => {
  const orders = await Order.find(scopeFilter)
    .select('_id checkoutGroupId orderNumber farmer supplier orderDate')
    .sort({ orderDate: -1 })
    .limit(50);

  if (!orders.length) return;

  const existing = await Delivery.find({
    order: { $in: orders.map((o) => o._id) },
  }).select('order');
  const existingSet = new Set(existing.map((d) => d.order.toString()));

  const missing = orders.filter((o) => !existingSet.has(o._id.toString()));
  if (!missing.length) return;

  await Delivery.insertMany(
    missing.map((ord) => ({
      order: ord._id,
      checkoutGroupId: ord.checkoutGroupId,
      orderNumber: ord.orderNumber,
      farmer: ord.farmer,
      supplier: ord.supplier,
      status: 'pending',
      history: [
        {
          status: 'pending',
          actorRole: 'system',
          note: 'Delivery record initialized for order.',
          timestamp: ord.orderDate || new Date(),
        },
      ],
    })),
    { ordered: false }
  ).catch(() => {});
};

const canAccessDelivery = (delivery, user) => {
  if (!delivery || !user) return false;
  if (user.role === 'admin') return true;
  const uid = user._id.toString();
  const farmerId = (delivery.farmer?._id || delivery.farmer)?.toString();
  const supplierId = (delivery.supplier?._id || delivery.supplier)?.toString();
  if (user.role === 'farmer') return farmerId === uid;
  if (user.role === 'supplier') return supplierId === uid;
  return false;
};

/**
 * @desc    List deliveries scoped by role (Admin: all, Supplier: own, Farmer: own)
 * @route   GET /api/deliveries
 * @access  Private (Farmer, Supplier, Admin)
 */
export const getDeliveries = async (req, res, next) => {
  try {
    const scopeFilter = {};
    if (req.user.role === 'farmer') scopeFilter.farmer = req.user._id;
    if (req.user.role === 'supplier') scopeFilter.supplier = req.user._id;

    await syncMissingDeliveriesForScope(scopeFilter);

    const query = { ...scopeFilter };
    const { status, q } = req.query;

    if (status && DELIVERY_STATUSES.includes(status)) {
      query.status = status;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { orderNumber: regex },
        { checkoutGroupId: regex },
        { trackingNumber: regex },
        { partnerName: regex },
        { assignedPerson: regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const matchStage = {};
    if (req.user.role === 'farmer') {
      matchStage.farmer = new mongoose.Types.ObjectId(req.user._id);
    } else if (req.user.role === 'supplier') {
      matchStage.supplier = new mongoose.Types.ObjectId(req.user._id);
    }

    const [deliveries, total, buckets] = await Promise.all([
      Delivery.find(query)
        .populate(DELIVERY_POPULATE)
        .sort({ updatedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Delivery.countDocuments(query),
      Delivery.aggregate([
        { $match: matchStage },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const counts = { all: 0 };
    for (const s of DELIVERY_STATUSES) counts[s] = 0;
    for (const b of buckets) {
      counts[b._id] = b.count;
      counts.all += b.count;
    }

    return res.status(200).json({
      success: true,
      counts,
      deliveries,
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
 * @desc    Get single delivery by delivery ID (ownership enforced)
 * @route   GET /api/deliveries/:id
 * @access  Private (Farmer, Supplier, Admin)
 */
export const getDeliveryById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery ID format.',
      });
    }

    const delivery = await Delivery.findById(id)
      .populate(DELIVERY_POPULATE)
      .populate('history.actor', 'fullName role')
      .populate('deliveryConfirmation.confirmedBy', 'fullName role');

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Delivery record not found.',
      });
    }

    if (!canAccessDelivery(delivery, req.user)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot view another user’s delivery record.',
      });
    }

    return res.status(200).json({
      success: true,
      delivery,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get delivery record for a specific supplier order ID (ownership enforced)
 * @route   GET /api/deliveries/order/:orderId
 * @access  Private (Farmer, Supplier, Admin)
 */
export const getDeliveryByOrderId = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const uid = req.user._id.toString();
    const allowed =
      req.user.role === 'admin' ||
      (req.user.role === 'farmer' && order.farmer.toString() === uid) ||
      (req.user.role === 'supplier' && order.supplier.toString() === uid);

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    const delivery = await ensureDeliveryForOrder(order);

    return res.status(200).json({
      success: true,
      delivery,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Admin assigns delivery partner, personnel, tracking number & ETA
 * @route   POST /api/deliveries/assign
 * @access  Private (Admin)
 */
export const assignDelivery = async (req, res, next) => {
  try {
    const {
      orderId,
      deliveryId,
      assignedPerson,
      partnerName,
      partnerContact,
      trackingNumber,
      estimatedDeliveryDate,
      note,
    } = req.body;

    const targetId = orderId || deliveryId;
    if (!targetId || !mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid orderId or deliveryId is required.',
      });
    }

    const cleanPerson = sanitizeString(assignedPerson);
    const cleanPartner = sanitizeString(partnerName);
    const cleanContact = sanitizeString(partnerContact);
    const cleanNote = sanitizeString(note);

    if (!cleanPartner || cleanPartner.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Delivery partner name is required (at least 2 characters).',
      });
    }

    if (!cleanPerson || cleanPerson.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Assigned delivery personnel name is required.',
      });
    }

    if (!cleanContact || !isValidMobileNumber(cleanContact)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit delivery contact number.',
      });
    }

    let parsedEta = null;
    if (estimatedDeliveryDate) {
      parsedEta = new Date(estimatedDeliveryDate);
      if (Number.isNaN(parsedEta.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Estimated delivery date must be a valid date.',
        });
      }
    }

    const updated = await runInTransaction(async (session) => {
      let delivery = deliveryId
        ? await Delivery.findById(deliveryId).session(session)
        : await Delivery.findOne({ order: orderId }).session(session);

      const order = await Order.findById(
        delivery ? delivery.order : orderId
      ).session(session);

      if (!order) {
        throw new HttpError(404, 'Order not found.');
      }

      if (['cancelled', 'rejected'].includes(order.status)) {
        throw new HttpError(
          400,
          `Cannot assign delivery for a ${order.status} order.`
        );
      }

      if (!delivery) {
        delivery = new Delivery({
          order: order._id,
          checkoutGroupId: order.checkoutGroupId,
          orderNumber: order.orderNumber,
          farmer: order.farmer,
          supplier: order.supplier,
          status: 'pending',
          history: [],
        });
      }

      if (['delivered', 'returned'].includes(delivery.status)) {
        throw new HttpError(
          400,
          `Cannot reassign delivery because it is already ${delivery.status}.`
        );
      }

      const finalTracking =
        sanitizeString(trackingNumber) ||
        delivery.trackingNumber ||
        `SLTRK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

      const nextStatus =
        delivery.status === 'pending' || delivery.status === 'failed'
          ? 'assigned'
          : delivery.status;

      delivery.assignedPerson = cleanPerson;
      delivery.partnerName = cleanPartner;
      delivery.partnerContact = cleanContact;
      delivery.trackingNumber = finalTracking;
      delivery.estimatedDeliveryDate = parsedEta || delivery.estimatedDeliveryDate;
      delivery.status = nextStatus;
      delivery.history.push({
        status: nextStatus,
        actor: req.user._id,
        actorRole: 'admin',
        note:
          cleanNote ||
          `Assigned to ${cleanPerson} (${cleanPartner}, ${cleanContact}). Tracking: ${finalTracking}.`,
        timestamp: new Date(),
      });

      await delivery.save({ session });
      return delivery;
    });

    const populated = await Delivery.findById(updated._id).populate(
      DELIVERY_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: `Delivery assigned for order ${populated.orderNumber} (Tracking: ${populated.trackingNumber}).`,
      delivery: populated,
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

/**
 * @desc    Admin updates delivery status via validated transitions & records failed attempts
 * @route   PATCH /api/deliveries/:id/status
 * @access  Private (Admin)
 */
export const updateDeliveryStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery ID format.',
      });
    }

    const nextStatus = sanitizeString(req.body?.status).toLowerCase();
    const note = sanitizeString(req.body?.note);
    const location = sanitizeString(req.body?.location);

    if (!DELIVERY_STATUSES.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery status.',
      });
    }

    if (nextStatus === 'failed' && note.length < 3) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a reason/note when recording a failed delivery attempt.',
      });
    }

    const updated = await runInTransaction(async (session) => {
      const delivery = await Delivery.findById(id).session(session);
      if (!delivery) {
        throw new HttpError(404, 'Delivery record not found.');
      }

      const order = await Order.findById(delivery.order).session(session);
      if (!order) {
        throw new HttpError(
          404,
          'Associated order not found. Cannot update an orphaned delivery record.'
        );
      }
      if (['cancelled', 'rejected'].includes(order.status)) {
        throw new HttpError(
          400,
          `Cannot update delivery for a ${order.status} order.`
        );
      }

      const allowed = ADMIN_DELIVERY_TRANSITIONS[delivery.status] || [];
      if (!allowed.includes(nextStatus)) {
        throw new HttpError(
          400,
          `Invalid delivery transition from '${delivery.status}' to '${nextStatus}'.`
        );
      }

      const now = new Date();
      delivery.status = nextStatus;

      if (nextStatus === 'failed') {
        delivery.attempts.push({
          attemptNumber: delivery.attempts.length + 1,
          attemptedAt: now,
          outcome: 'failed',
          reason: note,
          recordedBy: req.user._id,
        });
      }

      if (nextStatus === 'delivered') {
        delivery.deliveredAt = now;
        delivery.attempts.push({
          attemptNumber: delivery.attempts.length + 1,
          attemptedAt: now,
          outcome: 'delivered',
          reason: note || 'Package delivered to recipient.',
          recordedBy: req.user._id,
        });
        if (!delivery.deliveryConfirmation?.confirmed) {
          delivery.deliveryConfirmation = {
            confirmed: true,
            confirmedBy: req.user._id,
            confirmedByRole: 'admin',
            confirmedAt: now,
            receiverName: order?.deliveryAddress?.recipientName || '',
            note: note || 'Delivery confirmed by administrator.',
          };
        }

        if (order && ['accepted', 'processing'].includes(order.status)) {
          order.status = 'completed';
          order.completedAt = now;
          order.statusHistory.push({
            status: 'completed',
            actor: req.user._id,
            actorRole: 'admin',
            note: 'Order completed upon confirmed delivery.',
            timestamp: now,
          });
          await order.save({ session });
        }
      }

      delivery.history.push({
        status: nextStatus,
        actor: req.user._id,
        actorRole: 'admin',
        note: note || `Delivery status updated to ${nextStatus.replace(/_/g, ' ')}.`,
        location,
        timestamp: now,
      });

      await delivery.save({ session });
      return delivery;
    });

    const populated = await Delivery.findById(updated._id).populate(
      DELIVERY_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: `Delivery status updated to ${populated.status.replace(/_/g, ' ')}.`,
      delivery: populated,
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

/**
 * @desc    Supplier marks their own order shipment as ready for pickup with preparation details
 * @route   PATCH /api/deliveries/:id/shipment
 * @access  Private (Supplier)
 */
export const updateSupplierShipmentPrep = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery ID format.',
      });
    }

    const readyForPickup =
      req.body?.readyForPickup !== undefined ? Boolean(req.body.readyForPickup) : true;
    const rawPackageCount =
      req.body?.packageCount === undefined ? 1 : req.body.packageCount;
    let packageCount = null;
    if (typeof rawPackageCount === 'number') {
      packageCount = Number.isSafeInteger(rawPackageCount) ? rawPackageCount : null;
    } else if (typeof rawPackageCount === 'string' && rawPackageCount.trim() !== '') {
      const parsed = Number(rawPackageCount.trim());
      packageCount = Number.isSafeInteger(parsed) ? parsed : null;
    }
    const weightNote = sanitizeString(req.body?.weightNote);
    const dispatchNotes = sanitizeString(req.body?.dispatchNotes);

    if (packageCount === null || packageCount < 1 || packageCount > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Package count must be a whole number between 1 and 1000.',
      });
    }

    const delivery = await Delivery.findById(id);
    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: 'Delivery record not found.',
      });
    }

    if (delivery.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage shipments for your own orders.',
      });
    }

    const order = await Order.findById(delivery.order);
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Associated order not found for this delivery record.',
      });
    }
    if (['cancelled', 'rejected', 'pending'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message:
          'Accept the order first before marking its shipment as ready for pickup.',
      });
    }

    if (['delivered', 'returned'].includes(delivery.status)) {
      return res.status(400).json({
        success: false,
        message: `Shipment details cannot be updated once delivery is ${delivery.status}.`,
      });
    }

    const now = new Date();
    delivery.shipmentPreparation = {
      readyForPickup,
      readyAt: readyForPickup ? now : null,
      packageCount,
      weightNote,
      dispatchNotes,
      updatedBy: req.user._id,
    };

    delivery.history.push({
      status: delivery.status,
      actor: req.user._id,
      actorRole: 'supplier',
      note: readyForPickup
        ? `Supplier marked shipment ready for pickup (${packageCount} pkg${
            weightNote ? `, ${weightNote}` : ''
          }).${dispatchNotes ? ` Note: ${dispatchNotes}` : ''}`
        : `Supplier updated shipment preparation details.${
            dispatchNotes ? ` Note: ${dispatchNotes}` : ''
          }`,
      timestamp: now,
    });

    await delivery.save();
    const populated = await Delivery.findById(delivery._id).populate(
      DELIVERY_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: readyForPickup
        ? 'Shipment marked as ready for pickup.'
        : 'Shipment preparation details updated.',
      delivery: populated,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Confirm delivery (Admin confirms delivery, or Farmer confirms receipt when out_for_delivery/delivered)
 * @route   PATCH /api/deliveries/:id/confirm
 * @access  Private (Admin, Farmer)
 */
export const confirmDelivery = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery ID format.',
      });
    }

    const note = sanitizeString(req.body?.note);
    const receiverName = sanitizeString(req.body?.receiverName);

    const updated = await runInTransaction(async (session) => {
      const delivery = await Delivery.findById(id).session(session);
      if (!delivery) {
        throw new HttpError(404, 'Delivery record not found.');
      }

      const order = await Order.findById(delivery.order).session(session);
      if (!order) {
        throw new HttpError(404, 'Associated order not found.');
      }

      if (['cancelled', 'rejected'].includes(order.status)) {
        throw new HttpError(
          400,
          `Cannot confirm delivery for a ${order.status} order.`
        );
      }

      const now = new Date();

      if (req.user.role === 'farmer') {
        if (delivery.farmer.toString() !== req.user._id.toString()) {
          throw new HttpError(
            403,
            'Access denied. You can only confirm receipt for your own orders.'
          );
        }

        if (!['out_for_delivery', 'delivered'].includes(delivery.status)) {
          throw new HttpError(
            400,
            'Receipt can only be confirmed once your order is out for delivery or marked delivered.'
          );
        }

        if (delivery.farmerReceiptConfirmation?.confirmed) {
          throw new HttpError(
            409,
            'You have already confirmed receipt for this delivery.'
          );
        }

        delivery.farmerReceiptConfirmation = {
          confirmed: true,
          confirmedAt: now,
          note: note || 'Order receipt confirmed by farmer.',
        };

        if (delivery.status === 'out_for_delivery') {
          delivery.status = 'delivered';
          delivery.deliveredAt = now;
          delivery.deliveryConfirmation = {
            confirmed: true,
            confirmedBy: req.user._id,
            confirmedByRole: 'farmer',
            confirmedAt: now,
            receiverName: receiverName || req.user.fullName || '',
            note: note || 'Receipt confirmed by farmer.',
          };
          if (['accepted', 'processing'].includes(order.status)) {
            order.status = 'completed';
            order.completedAt = now;
            order.statusHistory.push({
              status: 'completed',
              actor: req.user._id,
              actorRole: 'farmer',
              note: 'Order completed upon farmer receipt confirmation.',
              timestamp: now,
            });
            await order.save({ session });
          }
        }

        delivery.history.push({
          status: delivery.status,
          actor: req.user._id,
          actorRole: 'farmer',
          note: note || 'Farmer confirmed receipt of the order.',
          timestamp: now,
        });

        await delivery.save({ session });
        return delivery;
      }

      // Admin confirmation
      if (!['assigned', 'picked_up', 'in_transit', 'out_for_delivery'].includes(delivery.status)) {
        throw new HttpError(
          400,
          delivery.status === 'delivered'
            ? 'Delivery has already been confirmed.'
            : `Cannot confirm delivery from '${delivery.status}' status. Assign or dispatch first.`
        );
      }

      delivery.status = 'delivered';
      delivery.deliveredAt = now;
      delivery.deliveryConfirmation = {
        confirmed: true,
        confirmedBy: req.user._id,
        confirmedByRole: 'admin',
        confirmedAt: now,
        receiverName: receiverName || order.deliveryAddress?.recipientName || '',
        note: note || 'Delivery confirmed by administrator.',
      };
      delivery.attempts.push({
        attemptNumber: delivery.attempts.length + 1,
        attemptedAt: now,
        outcome: 'delivered',
        reason: note || 'Delivery confirmed.',
        recordedBy: req.user._id,
      });
      delivery.history.push({
        status: 'delivered',
        actor: req.user._id,
        actorRole: 'admin',
        note: note || 'Delivery confirmed by administrator.',
        timestamp: now,
      });

      if (['accepted', 'processing'].includes(order.status)) {
        order.status = 'completed';
        order.completedAt = now;
        order.statusHistory.push({
          status: 'completed',
          actor: req.user._id,
          actorRole: 'admin',
          note: 'Order completed upon confirmed delivery.',
          timestamp: now,
        });
        await order.save({ session });
      }

      await delivery.save({ session });
      return delivery;
    });

    const populated = await Delivery.findById(updated._id).populate(
      DELIVERY_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: 'Delivery confirmation recorded successfully.',
      delivery: populated,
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
