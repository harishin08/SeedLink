import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import CheckoutSubmission from '../models/CheckoutSubmission.js';
import Delivery from '../models/Delivery.js';
import Order, { ORDER_STATUSES, PAYMENT_METHODS } from '../models/Order.js';
import Payment from '../models/Payment.js';
import Product from '../models/Product.js';
import {
  checkProductPurchasable,
  generateCheckoutGroupId,
  generateOrderNumber,
  getEffectiveUnitPrice,
  HttpError,
  roundCurrency,
  runInTransaction,
  validateDeliveryAddress,
} from '../utils/orderUtils.js';
import { sanitizeString } from '../utils/validationUtils.js';

/**
 * @desc    Place multi-supplier orders atomically from farmer's persisted cart
 * @route   POST /api/orders/checkout
 * @access  Private (Farmer)
 */
export const checkoutOrders = async (req, res, next) => {
  try {
    const farmerId = req.user._id;
    const rawIdempotencyKey =
      req.body?.idempotencyKey || req.headers['x-idempotency-key'] || '';
    const idempotencyKey = sanitizeString(String(rawIdempotencyKey));
    const requestedMethod = sanitizeString(
      req.body?.paymentMethod || 'cod'
    ).toLowerCase();

    if (!PAYMENT_METHODS.includes(requestedMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Payment method must be either razorpay or cod.',
      });
    }

    if (idempotencyKey && idempotencyKey.length > 128) {
      return res.status(400).json({
        success: false,
        message: 'Invalid idempotency key.',
      });
    }

    const addressResult = validateDeliveryAddress(req.body?.deliveryAddress || req.body);
    if (addressResult.error) {
      return res.status(400).json({
        success: false,
        message: addressResult.error,
      });
    }
    const deliveryAddress = addressResult.address;

    const checkoutResult = await runInTransaction(async (session) => {
      if (idempotencyKey) {
        const existing = await CheckoutSubmission.findOne({
          farmer: farmerId,
          idempotencyKey,
        }).session(session);

        if (existing) {
          throw new HttpError(
            409,
            'Duplicate order submission detected. This checkout has already been placed.',
            {
              checkoutGroupId: existing.checkoutGroupId,
              orderNumbers: existing.orderNumbers,
            }
          );
        }
      }

      const cart = await Cart.findOne({ farmer: farmerId }).session(session);
      if (!cart || !cart.items.length) {
        throw new HttpError(400, 'Your shopping cart is empty.');
      }

      const checkoutGroupId = generateCheckoutGroupId();
      const supplierBuckets = new Map();

      for (const cartItem of cart.items) {
        if (!Number.isSafeInteger(cartItem.quantity) || cartItem.quantity < 1) {
          throw new HttpError(400, 'Cart contains an invalid item quantity.');
        }

        const product = await Product.findById(cartItem.product)
          .populate(
            'supplier',
            'fullName email mobileNumber state district role supplierDetails.businessName supplierDetails.approvalStatus'
          )
          .session(session);

        if (!product) {
          throw new HttpError(
            409,
            'One of the products in your cart is no longer available. Please review your cart.'
          );
        }

        const availability = checkProductPurchasable(product);
        if (!availability.purchasable) {
          throw new HttpError(
            409,
            `"${product.name}" cannot be ordered: ${availability.reason}`
          );
        }

        // Atomic conditional stock decrement inside transaction prevents overselling
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            isPublished: true,
            verificationStatus: 'approved',
            stockQuantity: { $gte: cartItem.quantity },
          },
          {
            $inc: { stockQuantity: -cartItem.quantity },
          },
          { new: true, session }
        );

        if (!updatedProduct) {
          const latest = await Product.findById(product._id)
            .select('stockQuantity isPublished verificationStatus')
            .session(session);
          const remaining = latest ? Number(latest.stockQuantity) : 0;

          if (!latest || !latest.isPublished || latest.verificationStatus !== 'approved') {
            throw new HttpError(
              409,
              `"${product.name}" became unavailable before checkout.`
            );
          }

          throw new HttpError(
            409,
            remaining <= 0
              ? `"${product.name}" is now out of stock.`
              : `Insufficient stock for "${product.name}". Only ${remaining} unit(s) available.`
          );
        }

        const unitPrice = getEffectiveUnitPrice(product);
        const regularPrice = roundCurrency(product.price);
        const itemSubtotal = roundCurrency(unitPrice * cartItem.quantity);
        const supplierId = product.supplier._id.toString();

        if (!supplierBuckets.has(supplierId)) {
          supplierBuckets.set(supplierId, {
            supplier: product.supplier,
            items: [],
            orderTotal: 0,
          });
        }

        const bucket = supplierBuckets.get(supplierId);
        bucket.items.push({
          product: product._id,
          productName: product.name,
          brand: product.brand,
          category: product.category,
          subCategory: product.subCategory,
          packageSize: product.packageSize,
          unit: product.unit,
          image: product.images?.[0] || '',
          regularPrice,
          unitPrice,
          quantity: cartItem.quantity,
          itemSubtotal,
        });
        bucket.orderTotal = roundCurrency(bucket.orderTotal + itemSubtotal);
      }

      const ordersToCreate = [];
      for (const bucket of supplierBuckets.values()) {
        const sup = bucket.supplier;
        ordersToCreate.push({
          orderNumber: generateOrderNumber(),
          checkoutGroupId,
          idempotencyKey,
          farmer: farmerId,
          supplier: sup._id,
          farmerSnapshot: {
            fullName: req.user.fullName || '',
            email: req.user.email || '',
            mobileNumber: req.user.mobileNumber || '',
          },
          supplierSnapshot: {
            businessName: sup.supplierDetails?.businessName || sup.fullName || '',
            fullName: sup.fullName || '',
            email: sup.email || '',
            mobileNumber: sup.mobileNumber || '',
            district: sup.district || '',
            state: sup.state || '',
          },
          items: bucket.items,
          orderTotal: bucket.orderTotal,
          deliveryCharges: 0,
          paymentMethod: requestedMethod,
          paymentStatus: 'pending',
          deliveryAddress,
          status: 'pending',
          orderDate: new Date(),
          statusHistory: [
            {
              status: 'pending',
              actor: farmerId,
              actorRole: 'farmer',
              note: 'Order placed by farmer.',
              timestamp: new Date(),
            },
          ],
        });
      }

      const createdOrders = await Order.create(ordersToCreate, { session, ordered: true });
      const grandTotal = roundCurrency(
        createdOrders.reduce(
          (sum, ord) => sum + ord.orderTotal + (ord.deliveryCharges || 0),
          0
        )
      );

      // Create unified Payment record for the checkoutGroupId
      const [createdPayment] = await Payment.create(
        [
          {
            checkoutGroupId,
            farmer: farmerId,
            orders: createdOrders.map((o) => o._id),
            paymentMethod: requestedMethod,
            status: 'pending',
            amount: grandTotal,
            amountInPaise: Math.round(grandTotal * 100),
            currency: 'INR',
            statusHistory: [
              {
                status: 'pending',
                actor: farmerId,
                actorRole: 'farmer',
                note:
                  requestedMethod === 'cod'
                    ? 'Cash on Delivery selected at checkout. Payment pending collection.'
                    : 'Razorpay online payment selected at checkout. Awaiting payment.',
                timestamp: new Date(),
              },
            ],
          },
        ],
        { session }
      );

      await Order.updateMany(
        { _id: { $in: createdOrders.map((o) => o._id) } },
        { $set: { payment: createdPayment._id } },
        { session }
      );

      for (const ord of createdOrders) {
        ord.payment = createdPayment._id;
      }

      // Create isolated Delivery record for each supplier order
      const deliveriesToCreate = createdOrders.map((ord) => ({
        order: ord._id,
        checkoutGroupId,
        orderNumber: ord.orderNumber,
        farmer: farmerId,
        supplier: ord.supplier,
        status: 'pending',
        history: [
          {
            status: 'pending',
            actor: farmerId,
            actorRole: 'farmer',
            note: 'Order placed; awaiting supplier confirmation and delivery assignment.',
            timestamp: new Date(),
          },
        ],
      }));
      await Delivery.create(deliveriesToCreate, { session, ordered: true });

      if (idempotencyKey) {
        try {
          await CheckoutSubmission.create(
            [
              {
                farmer: farmerId,
                idempotencyKey,
                checkoutGroupId,
                orderNumbers: createdOrders.map((o) => o.orderNumber),
              },
            ],
            { session }
          );
        } catch (dupErr) {
          if (dupErr?.code === 11000) {
            throw new HttpError(
              409,
              'Duplicate order submission detected. This checkout has already been placed.'
            );
          }
          throw dupErr;
        }
      }

      cart.items = [];
      await cart.save({ session });

      return {
        checkoutGroupId,
        grandTotal,
        paymentMethod: requestedMethod,
        payment: createdPayment,
        orders: createdOrders,
      };
    });

    return res.status(201).json({
      success: true,
      message:
        checkoutResult.orders.length > 1
          ? `${checkoutResult.orders.length} supplier orders placed under checkout ${checkoutResult.checkoutGroupId}.`
          : `Order ${checkoutResult.orders[0].orderNumber} placed successfully.`,
      checkoutGroupId: checkoutResult.checkoutGroupId,
      grandTotal: checkoutResult.grandTotal,
      paymentMethod: checkoutResult.paymentMethod,
      payment: checkoutResult.payment,
      orders: checkoutResult.orders,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
        ...(err.details || {}),
      });
    }
    return next(err);
  }
};

/**
 * @desc    Get authenticated farmer's order history (supports filtering & grouping)
 * @route   GET /api/orders
 * @access  Private (Farmer)
 */
export const getFarmerOrders = async (req, res, next) => {
  try {
    const farmerId = req.user._id;
    const { status, q } = req.query;
    const query = { farmer: farmerId };

    if (status && ORDER_STATUSES.includes(status)) {
      query.status = status;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { orderNumber: regex },
        { checkoutGroupId: regex },
        { 'supplierSnapshot.businessName': regex },
        { 'items.productName': regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const skip = (page - 1) * limit;

    const [orders, total, statusBuckets] = await Promise.all([
      Order.find(query)
        .populate('supplier', 'fullName email mobileNumber state district supplierDetails.businessName')
        .sort({ orderDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(query),
      Order.aggregate([
        { $match: { farmer: new mongoose.Types.ObjectId(farmerId) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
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
    };
    for (const bucket of statusBuckets) {
      counts[bucket._id] = bucket.count;
      counts.all += bucket.count;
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
 * @desc    Get single order details owned by the authenticated farmer
 * @route   GET /api/orders/:id
 * @access  Private (Farmer)
 */
export const getFarmerOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await Order.findById(id)
      .populate('supplier', 'fullName email mobileNumber state district supplierDetails.businessName')
      .populate('statusHistory.actor', 'fullName role');

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own orders.',
      });
    }

    // Also include sibling supplier order numbers from the same checkout group
    const relatedOrders = await Order.find({
      farmer: req.user._id,
      checkoutGroupId: order.checkoutGroupId,
      _id: { $ne: order._id },
    }).select('_id orderNumber status orderTotal supplierSnapshot.businessName');

    return res.status(200).json({
      success: true,
      order,
      relatedOrders,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Cancel a pending farmer order and restore product stock
 * @route   PATCH /api/orders/:id/cancel
 * @access  Private (Farmer)
 */
export const cancelFarmerOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const reason = sanitizeString(req.body?.reason) || 'Cancelled by farmer';
    if (reason.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Cancellation reason cannot exceed 500 characters.',
      });
    }

    const updatedOrder = await runInTransaction(async (session) => {
      const existing = await Order.findById(id).session(session);
      if (!existing) {
        throw new HttpError(404, 'Order not found.');
      }

      if (existing.farmer.toString() !== req.user._id.toString()) {
        throw new HttpError(
          403,
          'Access denied. You can only cancel your own orders.'
        );
      }

      if (existing.status !== 'pending') {
        throw new HttpError(
          400,
          `Order cannot be cancelled because it is already ${existing.status}. Only pending orders can be cancelled.`
        );
      }

      const now = new Date();
      const cancelled = await Order.findOneAndUpdate(
        {
          _id: existing._id,
          farmer: req.user._id,
          status: 'pending',
        },
        {
          $set: {
            status: 'cancelled',
            cancellationInfo: {
              reason,
              cancelledBy: req.user._id,
              cancelledAt: now,
            },
          },
          $push: {
            statusHistory: {
              status: 'cancelled',
              actor: req.user._id,
              actorRole: 'farmer',
              note: reason,
              timestamp: now,
            },
          },
        },
        { new: true, session }
      ).populate(
        'supplier',
        'fullName email mobileNumber state district supplierDetails.businessName'
      );

      if (!cancelled) {
        throw new HttpError(
          409,
          'Order status changed concurrently and could not be cancelled.'
        );
      }

      for (const item of cancelled.items) {
        await Product.updateOne(
          { _id: item.product },
          { $inc: { stockQuantity: item.quantity } },
          { session }
        );
      }

      return cancelled;
    });

    return res.status(200).json({
      success: true,
      message: `Order ${updatedOrder.orderNumber} has been cancelled and stock has been restored.`,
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
