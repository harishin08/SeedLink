import crypto from 'crypto';
import mongoose from 'mongoose';
import Invoice from '../models/Invoice.js';
import Order, { PAYMENT_METHODS, PAYMENT_STATUSES } from '../models/Order.js';
import Payment from '../models/Payment.js';
import WebhookEvent from '../models/WebhookEvent.js';
import {
  HttpError,
  roundCurrency,
  runInTransaction,
} from '../utils/orderUtils.js';
import {
  createGatewayOrder,
  createGatewayRefund,
  getRazorpayConfig,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../utils/razorpayUtils.js';
import { sanitizeString } from '../utils/validationUtils.js';

const ACTIVE_ORDER_EXCLUDED_STATUSES = ['cancelled', 'rejected'];
const SETTLED_PAYMENT_STATUSES = ['paid', 'refunded', 'partially_refunded'];
const REFUND_LOCK_TTL_MS = 2 * 60 * 1000;

const recomputeRefundTotals = (payment) => {
  const activeRefunds = (payment.refunds || []).filter((r) => r.status !== 'failed');
  const totalPaise = activeRefunds.reduce(
    (sum, r) => sum + Number(r.amountInPaise || Math.round(Number(r.amount || 0) * 100)),
    0
  );
  const refundedAmount = roundCurrency(totalPaise / 100);
  payment.refundedAmount = refundedAmount;

  if (refundedAmount <= 0) {
    payment.status = 'paid';
  } else if (totalPaise >= Number(payment.amountInPaise || 0)) {
    payment.status = 'refunded';
  } else {
    payment.status = 'partially_refunded';
  }
  return payment.status;
};

const computeTrustedCheckoutTotal = (orders) => {
  const total = orders.reduce(
    (sum, ord) => sum + Number(ord.orderTotal || 0) + Number(ord.deliveryCharges || 0),
    0
  );
  return roundCurrency(total);
};

/**
 * @desc    Create a Razorpay payment order for a farmer checkoutGroupId
 * @route   POST /api/payments/create-order
 * @access  Private (Farmer)
 */
export const createRazorpayPaymentOrder = async (req, res, next) => {
  try {
    const checkoutGroupId = sanitizeString(req.body?.checkoutGroupId);
    if (!checkoutGroupId) {
      return res.status(400).json({
        success: false,
        message: 'checkoutGroupId is required.',
      });
    }

    const allGroupOrders = await Order.find({ checkoutGroupId });
    if (!allGroupOrders.length) {
      return res.status(404).json({
        success: false,
        message: 'No orders found for this checkout group.',
      });
    }

    const ownsAll = allGroupOrders.every(
      (ord) => ord.farmer.toString() === req.user._id.toString()
    );
    if (!ownsAll) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only pay for your own orders.',
      });
    }

    const activeOrders = allGroupOrders.filter(
      (ord) => !ACTIVE_ORDER_EXCLUDED_STATUSES.includes(ord.status)
    );
    if (!activeOrders.length) {
      return res.status(400).json({
        success: false,
        message: 'All orders in this checkout have been cancelled or rejected.',
      });
    }

    const existingPayment = await Payment.findOne({ checkoutGroupId });
    if (SETTLED_PAYMENT_STATUSES.includes(existingPayment?.status)) {
      return res.status(409).json({
        success: false,
        message: 'Payment has already been completed for this checkout.',
      });
    }

    const trustedAmount = computeTrustedCheckoutTotal(activeOrders);
    const amountInPaise = Math.round(trustedAmount * 100);
    if (amountInPaise <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Payable order amount must be greater than zero.',
      });
    }

    const gatewayOrder = await createGatewayOrder({
      amountInPaise,
      currency: 'INR',
      receipt: checkoutGroupId,
      notes: {
        checkoutGroupId,
        farmerId: req.user._id.toString(),
        orderCount: String(activeOrders.length),
      },
    });

    const { keyId } = getRazorpayConfig();
    const activeIds = activeOrders.map((o) => o._id);

    const payment = await runInTransaction(async (session) => {
      const now = new Date();
      let payDoc = await Payment.findOne({ checkoutGroupId }).session(session);
      if (SETTLED_PAYMENT_STATUSES.includes(payDoc?.status)) {
        throw new HttpError(
          409,
          'Payment has already been completed for this checkout.'
        );
      }

      if (!payDoc) {
        payDoc = new Payment({
          checkoutGroupId,
          farmer: req.user._id,
          orders: activeIds,
          paymentMethod: 'razorpay',
          status: 'processing',
          amount: trustedAmount,
          amountInPaise,
          currency: 'INR',
          razorpayOrderId: gatewayOrder.id,
          statusHistory: [],
        });
      } else {
        payDoc.orders = activeIds;
        payDoc.paymentMethod = 'razorpay';
        payDoc.status = 'processing';
        payDoc.amount = trustedAmount;
        payDoc.amountInPaise = amountInPaise;
        payDoc.razorpayOrderId = gatewayOrder.id;
        payDoc.failureCode = '';
        payDoc.failureReason = '';
      }

      payDoc.statusHistory.push({
        status: 'processing',
        actor: req.user._id,
        actorRole: 'farmer',
        transactionRef: gatewayOrder.id,
        note: 'Razorpay payment order created; awaiting checkout completion.',
        timestamp: now,
      });

      await payDoc.save({ session });

      await Order.updateMany(
        { _id: { $in: activeIds } },
        {
          $set: {
            paymentMethod: 'razorpay',
            paymentStatus: 'processing',
            payment: payDoc._id,
          },
        },
        { session }
      );

      return payDoc;
    });

    return res.status(200).json({
      success: true,
      checkoutGroupId,
      keyId,
      razorpayOrderId: gatewayOrder.id,
      amount: trustedAmount,
      amountInPaise,
      currency: 'INR',
      simulated: Boolean(gatewayOrder.simulated),
      payment,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.statusCode === 200) {
        return res.status(200).json({
          success: true,
          received: true,
          ...(err.details || {}),
        });
      }
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
};

/**
 * @desc    Verify Razorpay payment signature on backend and mark checkout orders paid
 * @route   POST /api/payments/verify
 * @access  Private (Farmer)
 */
export const verifyRazorpayPayment = async (req, res, next) => {
  try {
    const checkoutGroupId = sanitizeString(req.body?.checkoutGroupId);
    const razorpayOrderId = sanitizeString(req.body?.razorpayOrderId);
    const razorpayPaymentId = sanitizeString(req.body?.razorpayPaymentId);
    const razorpaySignature = sanitizeString(req.body?.razorpaySignature);

    if (
      !checkoutGroupId ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature
    ) {
      return res.status(400).json({
        success: false,
        message:
          'checkoutGroupId, razorpayOrderId, razorpayPaymentId, and razorpaySignature are required.',
      });
    }

    const existing = await Payment.findOne({ checkoutGroupId });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found for this checkout group.',
      });
    }

    if (existing.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only verify your own payments.',
      });
    }

    if (existing.razorpayOrderId !== razorpayOrderId) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay order ID does not match this checkout session.',
      });
    }

    if (['refunded', 'partially_refunded'].includes(existing.status)) {
      return res.status(409).json({
        success: false,
        message: 'This checkout has already been paid and refunded.',
      });
    }

    if (existing.status === 'paid') {
      if (existing.razorpayPaymentId === razorpayPaymentId) {
        return res.status(200).json({
          success: true,
          alreadyVerified: true,
          message: 'Payment is already verified.',
          payment: existing,
        });
      }
      return res.status(409).json({
        success: false,
        message: 'This checkout has already been paid with another transaction.',
      });
    }

    const duplicateTxn = await Payment.findOne({
      razorpayPaymentId,
      _id: { $ne: existing._id },
    });
    if (duplicateTxn) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate Razorpay payment transaction detected.',
      });
    }

    const isSignatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isSignatureValid) {
      await Payment.updateOne(
        { _id: existing._id, status: { $ne: 'paid' } },
        {
          $set: {
            status: 'failed',
            failureCode: 'INVALID_SIGNATURE',
            failureReason: 'Razorpay payment signature verification failed.',
          },
          $push: {
            statusHistory: {
              status: 'failed',
              actor: req.user._id,
              actorRole: 'farmer',
              transactionRef: razorpayPaymentId,
              note: 'Rejected payment verification due to invalid HMAC signature.',
              timestamp: new Date(),
            },
          },
        }
      );

      return res.status(400).json({
        success: false,
        message: 'Invalid payment signature. Payment could not be verified.',
      });
    }

    const updatedPayment = await runInTransaction(async (session) => {
      const payDoc = await Payment.findById(existing._id).session(session);
      if (['refunded', 'partially_refunded'].includes(payDoc.status)) {
        throw new HttpError(409, 'Payment has already been completed and refunded.');
      }
      if (payDoc.status === 'paid') {
        if (payDoc.razorpayPaymentId === razorpayPaymentId) {
          return payDoc;
        }
        throw new HttpError(409, 'Payment already completed with another ID.');
      }

      const now = new Date();
      payDoc.status = 'paid';
      payDoc.paymentMethod = 'razorpay';
      payDoc.razorpayPaymentId = razorpayPaymentId;
      payDoc.razorpaySignatureVerified = true;
      payDoc.paidAt = now;
      payDoc.failureCode = '';
      payDoc.failureReason = '';
      payDoc.statusHistory.push({
        status: 'paid',
        actor: req.user._id,
        actorRole: 'farmer',
        transactionRef: razorpayPaymentId,
        note: 'Razorpay payment signature verified and payment confirmed.',
        timestamp: now,
      });

      await payDoc.save({ session });

      await Order.updateMany(
        {
          checkoutGroupId,
          farmer: req.user._id,
          status: { $nin: ACTIVE_ORDER_EXCLUDED_STATUSES },
        },
        {
          $set: {
            paymentMethod: 'razorpay',
            paymentStatus: 'paid',
            payment: payDoc._id,
          },
        },
        { session }
      );

      await Invoice.updateMany(
        { checkoutGroupId, farmer: req.user._id },
        {
          $set: {
            paymentMethod: 'razorpay',
            paymentStatus: 'paid',
          },
        },
        { session }
      );

      return payDoc;
    });

    return res.status(200).json({
      success: true,
      message: 'Payment verified and confirmed successfully.',
      payment: updatedPayment,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    if (err?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate payment transaction detected.',
      });
    }
    return next(err);
  }
};

/**
 * @desc    Record failed or cancelled Razorpay checkout attempt without marking paid
 * @route   POST /api/payments/failure
 * @access  Private (Farmer)
 */
export const recordRazorpayFailure = async (req, res, next) => {
  try {
    const checkoutGroupId = sanitizeString(req.body?.checkoutGroupId);
    const errorCode = sanitizeString(req.body?.errorCode);
    const errorDescription = sanitizeString(req.body?.errorDescription);
    const cancelled = Boolean(req.body?.cancelled);

    if (!checkoutGroupId) {
      return res.status(400).json({
        success: false,
        message: 'checkoutGroupId is required.',
      });
    }

    const payment = await Payment.findOne({ checkoutGroupId });
    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    if (payment.farmer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    if (SETTLED_PAYMENT_STATUSES.includes(payment.status)) {
      return res.status(409).json({
        success: false,
        message: 'Cannot mark an already paid or refunded payment as failed.',
      });
    }

    const nextStatus = cancelled ? 'pending' : 'failed';
    const note = cancelled
      ? 'Farmer closed Razorpay checkout before completing payment.'
      : errorDescription || 'Razorpay payment failed.';

    payment.status = nextStatus;
    payment.failureCode = cancelled ? 'CHECKOUT_CANCELLED' : errorCode || 'PAYMENT_FAILED';
    payment.failureReason = note;
    payment.statusHistory.push({
      status: nextStatus,
      actor: req.user._id,
      actorRole: 'farmer',
      note,
      timestamp: new Date(),
    });
    await payment.save();

    await Order.updateMany(
      {
        checkoutGroupId,
        farmer: req.user._id,
        status: { $nin: ACTIVE_ORDER_EXCLUDED_STATUSES },
      },
      { $set: { paymentStatus: nextStatus } }
    );

    return res.status(200).json({
      success: true,
      message: cancelled
        ? 'Payment checkout was cancelled. You can retry payment or switch to Cash on Delivery.'
        : 'Payment failure recorded. No charges were applied.',
      payment,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Select or switch an unpaid checkoutGroupId to Cash on Delivery (COD)
 * @route   POST /api/payments/cod/select
 * @access  Private (Farmer)
 */
export const selectCashOnDelivery = async (req, res, next) => {
  try {
    const checkoutGroupId = sanitizeString(req.body?.checkoutGroupId);
    if (!checkoutGroupId) {
      return res.status(400).json({
        success: false,
        message: 'checkoutGroupId is required.',
      });
    }

    const payment = await runInTransaction(async (session) => {
      const orders = await Order.find({ checkoutGroupId }).session(session);
      if (!orders.length) {
        throw new HttpError(404, 'Checkout orders not found.');
      }
      if (!orders.every((o) => o.farmer.toString() === req.user._id.toString())) {
        throw new HttpError(403, 'Access denied.');
      }

      const activeOrders = orders.filter(
        (o) => !ACTIVE_ORDER_EXCLUDED_STATUSES.includes(o.status)
      );
      if (!activeOrders.length) {
        throw new HttpError(400, 'No active orders remain in this checkout.');
      }

      const trustedAmount = computeTrustedCheckoutTotal(activeOrders);
      let payDoc = await Payment.findOne({ checkoutGroupId }).session(session);

      if (SETTLED_PAYMENT_STATUSES.includes(payDoc?.status)) {
        throw new HttpError(409, 'This checkout has already been paid.');
      }

      const now = new Date();
      if (!payDoc) {
        payDoc = new Payment({
          checkoutGroupId,
          farmer: req.user._id,
          orders: activeOrders.map((o) => o._id),
          paymentMethod: 'cod',
          status: 'pending',
          amount: trustedAmount,
          amountInPaise: Math.round(trustedAmount * 100),
          currency: 'INR',
          statusHistory: [],
        });
      } else {
        payDoc.paymentMethod = 'cod';
        payDoc.status = 'pending';
        payDoc.amount = trustedAmount;
        payDoc.amountInPaise = Math.round(trustedAmount * 100);
        payDoc.failureCode = '';
        payDoc.failureReason = '';
      }

      payDoc.statusHistory.push({
        status: 'pending',
        actor: req.user._id,
        actorRole: 'farmer',
        note: 'Cash on Delivery selected. Payment remains pending until delivery collection.',
        timestamp: now,
      });
      await payDoc.save({ session });

      await Order.updateMany(
        { _id: { $in: activeOrders.map((o) => o._id) } },
        {
          $set: {
            paymentMethod: 'cod',
            paymentStatus: 'pending',
            payment: payDoc._id,
          },
        },
        { session }
      );

      await Invoice.updateMany(
        { checkoutGroupId, farmer: req.user._id },
        { $set: { paymentMethod: 'cod', paymentStatus: 'pending' } },
        { session }
      );

      return payDoc;
    });

    return res.status(200).json({
      success: true,
      message: 'Cash on Delivery selected. Payment will be collected upon delivery.',
      payment,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.statusCode === 200) {
        return res.status(200).json({
          success: true,
          received: true,
          ...(err.details || {}),
        });
      }
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
};

/**
 * @desc    Admin records Cash on Delivery (COD) collection for a specific supplier order
 * @route   POST /api/payments/cod/collect
 * @access  Private (Admin)
 */
export const collectCodPayment = async (req, res, next) => {
  try {
    const { orderId, collectedAmount, notes } = req.body;
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid orderId is required.',
      });
    }

    const noteText = sanitizeString(notes);
    if (noteText.length > 300) {
      return res.status(400).json({
        success: false,
        message: 'Collection notes cannot exceed 300 characters.',
      });
    }

    const result = await runInTransaction(async (session) => {
      const order = await Order.findById(orderId).session(session);
      if (!order) {
        throw new HttpError(404, 'Order not found.');
      }

      if (order.paymentMethod !== 'cod') {
        throw new HttpError(
          400,
          'COD collection can only be recorded for Cash on Delivery orders.'
        );
      }

      if (ACTIVE_ORDER_EXCLUDED_STATUSES.includes(order.status)) {
        throw new HttpError(
          400,
          `Cannot record COD collection for a ${order.status} order.`
        );
      }

      if (order.paymentStatus === 'paid' || order.codCollection?.collected) {
        throw new HttpError(
          409,
          'Cash on Delivery payment has already been collected for this order.'
        );
      }

      const expectedAmount = roundCurrency(
        Number(order.orderTotal || 0) + Number(order.deliveryCharges || 0)
      );

      if (collectedAmount !== undefined && collectedAmount !== null && collectedAmount !== '') {
        const parsed = roundCurrency(collectedAmount);
        if (Number.isNaN(parsed) || parsed !== expectedAmount) {
          throw new HttpError(
            400,
            `Collected amount must exactly match the trusted order total of ₹${expectedAmount}.`
          );
        }
      }

      const now = new Date();
      order.paymentStatus = 'paid';
      order.codCollection = {
        collected: true,
        collectedAmount: expectedAmount,
        collectedAt: now,
        collectedBy: req.user._id,
        notes: noteText || 'Cash collected upon delivery.',
      };
      await order.save({ session });

      let payment = await Payment.findOne({
        checkoutGroupId: order.checkoutGroupId,
      }).session(session);

      if (!payment) {
        payment = new Payment({
          checkoutGroupId: order.checkoutGroupId,
          farmer: order.farmer,
          orders: [order._id],
          paymentMethod: 'cod',
          status: 'pending',
          amount: expectedAmount,
          amountInPaise: Math.round(expectedAmount * 100),
          currency: 'INR',
          codCollections: [],
          statusHistory: [],
        });
      }

      const alreadyRecorded = payment.codCollections.some(
        (c) => c.order.toString() === order._id.toString()
      );
      if (alreadyRecorded) {
        throw new HttpError(
          409,
          'COD collection already recorded on payment record.'
        );
      }

      payment.codCollections.push({
        order: order._id,
        orderNumber: order.orderNumber,
        collectedAmount: expectedAmount,
        collectedAt: now,
        collectedBy: req.user._id,
        notes: noteText || 'Cash collected upon delivery.',
      });

      const activeGroupOrders = await Order.find({
        checkoutGroupId: order.checkoutGroupId,
        status: { $nin: ACTIVE_ORDER_EXCLUDED_STATUSES },
      }).session(session);

      const allPaid = activeGroupOrders.every(
        (o) => o._id.toString() === order._id.toString() || o.paymentStatus === 'paid'
      );

      payment.status = allPaid ? 'paid' : 'processing';
      if (allPaid) {
        payment.paidAt = now;
      }
      payment.statusHistory.push({
        status: payment.status,
        actor: req.user._id,
        actorRole: 'admin',
        transactionRef: order.orderNumber,
        note: `COD ₹${expectedAmount} collected for order ${order.orderNumber}.`,
        timestamp: now,
      });

      await payment.save({ session });

      await Invoice.updateOne(
        { order: order._id },
        { $set: { paymentMethod: 'cod', paymentStatus: 'paid' } },
        { session }
      );

      return { order, payment };
    });

    return res.status(200).json({
      success: true,
      message: `COD collection of ₹${result.order.codCollection.collectedAmount} recorded for order ${result.order.orderNumber}.`,
      order: result.order,
      payment: result.payment,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.statusCode === 200) {
        return res.status(200).json({
          success: true,
          received: true,
          ...(err.details || {}),
        });
      }
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
};

/**
 * @desc    Razorpay raw-body webhook handler with HMAC-SHA256 verification and idempotency
 * @route   POST /api/payments/webhook
 * @access  Public (Verified by Razorpay Webhook Signature)
 */
export const handleRazorpayWebhook = async (req, res, next) => {
  try {
    const signatureHeader = req.headers['x-razorpay-signature'];
    if (!Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Raw request body is required for webhook signature verification.',
      });
    }

    const isValid = verifyRazorpayWebhookSignature(req.body, signatureHeader);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid Razorpay webhook signature.',
      });
    }

    let eventPayload;
    try {
      eventPayload = JSON.parse(req.body.toString('utf8'));
    } catch {
      return res.status(400).json({
        success: false,
        message: 'Malformed webhook JSON payload.',
      });
    }

    const eventType = sanitizeString(eventPayload?.event);
    const paymentEntity = eventPayload?.payload?.payment?.entity || null;
    const orderEntity = eventPayload?.payload?.order?.entity || null;
    const refundEntity = eventPayload?.payload?.refund?.entity || null;

    const razorpayOrderId =
      paymentEntity?.order_id || orderEntity?.id || '';
    const razorpayPaymentId =
      paymentEntity?.id || refundEntity?.payment_id || '';

    const rawEventId = req.headers['x-razorpay-event-id'];
    const eventId = rawEventId
      ? sanitizeString(String(rawEventId))
      : crypto
          .createHash('sha256')
          .update(
            `${eventType}|${razorpayOrderId}|${razorpayPaymentId}|${
              eventPayload?.created_at || ''
            }|${refundEntity?.id || ''}`
          )
          .digest('hex');

    const outcome = await runInTransaction(async (session) => {
      const existingEvent = await WebhookEvent.findOne({ eventId }).session(
        session
      );
      if (existingEvent) {
        return { duplicate: true };
      }

      try {
        await WebhookEvent.create(
          [
            {
              eventId,
              eventType,
              razorpayOrderId,
              razorpayPaymentId,
              processedAt: new Date(),
            },
          ],
          { session }
        );
      } catch (dupErr) {
        if (dupErr?.code === 11000) {
          throw new HttpError(200, 'Duplicate webhook event ignored.', {
            duplicate: true,
          });
        }
        throw dupErr;
      }

      if (!razorpayOrderId && !razorpayPaymentId) {
        return { ignored: true };
      }

      const payment = await Payment.findOne(
        razorpayOrderId
          ? { razorpayOrderId }
          : { razorpayPaymentId }
      ).session(session);

      if (!payment) {
        return { ignored: true };
      }

      const now = new Date();

      if (eventType === 'payment.captured' || eventType === 'order.paid') {
        const entityAmount = Number(
          paymentEntity?.amount ?? orderEntity?.amount_paid ?? orderEntity?.amount
        );

        if (entityAmount !== payment.amountInPaise) {
          payment.statusHistory.push({
            status: payment.status,
            actorRole: 'webhook',
            transactionRef: razorpayPaymentId,
            note: `Webhook amount mismatch (${entityAmount} vs expected ${payment.amountInPaise}). Ignored.`,
            timestamp: now,
          });
          await payment.save({ session });
          throw new HttpError(400, 'Webhook payment amount mismatch.');
        }

        if (payment.status !== 'paid') {
          payment.status = 'paid';
          payment.paymentMethod = 'razorpay';
          if (razorpayPaymentId) {
            payment.razorpayPaymentId = razorpayPaymentId;
          }
          payment.razorpaySignatureVerified = true;
          payment.paidAt = now;
          payment.failureCode = '';
          payment.failureReason = '';
          payment.statusHistory.push({
            status: 'paid',
            actorRole: 'webhook',
            transactionRef: razorpayPaymentId || razorpayOrderId,
            note: `Payment confirmed via Razorpay webhook (${eventType}).`,
            timestamp: now,
          });
          await payment.save({ session });

          await Order.updateMany(
            {
              checkoutGroupId: payment.checkoutGroupId,
              status: { $nin: ACTIVE_ORDER_EXCLUDED_STATUSES },
            },
            {
              $set: {
                paymentMethod: 'razorpay',
                paymentStatus: 'paid',
                payment: payment._id,
              },
            },
            { session }
          );

          await Invoice.updateMany(
            { checkoutGroupId: payment.checkoutGroupId },
            { $set: { paymentMethod: 'razorpay', paymentStatus: 'paid' } },
            { session }
          );
        }
      } else if (eventType === 'payment.failed') {
        if (payment.status !== 'paid') {
          const reason =
            sanitizeString(paymentEntity?.error_description) ||
            'Payment failed at Razorpay gateway.';
          payment.status = 'failed';
          payment.failureCode = sanitizeString(paymentEntity?.error_code) || 'WEBHOOK_FAILED';
          payment.failureReason = reason;
          payment.statusHistory.push({
            status: 'failed',
            actorRole: 'webhook',
            transactionRef: razorpayPaymentId || razorpayOrderId,
            note: reason,
            timestamp: now,
          });
          await payment.save({ session });

          await Order.updateMany(
            {
              checkoutGroupId: payment.checkoutGroupId,
              status: { $nin: ACTIVE_ORDER_EXCLUDED_STATUSES },
            },
            { $set: { paymentStatus: 'failed' } },
            { session }
          );
        }
      } else if (
        eventType === 'refund.created' ||
        eventType === 'refund.processed' ||
        eventType === 'refund.failed'
      ) {
        const refundId = sanitizeString(refundEntity?.id);
        const refundedPaise = Number(refundEntity?.amount || 0);
        const refundReason = sanitizeString(refundEntity?.notes?.reason);

        if (refundId && (refundedPaise > 0 || eventType === 'refund.failed')) {
          const existingIndex = (payment.refunds || []).findIndex(
            (r) => r.refundId === refundId
          );

          if (eventType === 'refund.failed') {
            const failNote =
              sanitizeString(refundEntity?.failure_reason) ||
              'Refund failed at Razorpay gateway.';
            if (existingIndex >= 0) {
              payment.refunds[existingIndex].status = 'failed';
              payment.refunds[existingIndex].failureReason = failNote;
            } else if (refundedPaise > 0) {
              payment.refunds.push({
                refundId,
                amount: roundCurrency(refundedPaise / 100),
                amountInPaise: refundedPaise,
                reason: refundReason || 'Refund recorded via Razorpay webhook',
                status: 'failed',
                failureReason: failNote,
                createdAt: now,
              });
            }
            const nextStatus = recomputeRefundTotals(payment);
            payment.statusHistory.push({
              status: nextStatus,
              actorRole: 'webhook',
              transactionRef: refundId,
              note: `Refund ${refundId} failed: ${failNote}`,
              timestamp: now,
            });
            await payment.save({ session });

            await Order.updateMany(
              { checkoutGroupId: payment.checkoutGroupId },
              { $set: { paymentStatus: nextStatus } },
              { session }
            );
            await Invoice.updateMany(
              { checkoutGroupId: payment.checkoutGroupId },
              { $set: { paymentStatus: nextStatus } },
              { session }
            );
          } else {
            const nextRefundStatus =
              eventType === 'refund.processed' ? 'processed' : 'created';
            let shouldPersist = false;

            if (existingIndex >= 0) {
              const entry = payment.refunds[existingIndex];
              if (
                entry.status !== 'failed' &&
                nextRefundStatus === 'processed' &&
                entry.status !== 'processed'
              ) {
                entry.status = 'processed';
                entry.processedAt = now;
                shouldPersist = true;
              }
            } else if (refundedPaise > 0) {
              payment.refunds.push({
                refundId,
                amount: roundCurrency(refundedPaise / 100),
                amountInPaise: refundedPaise,
                reason: refundReason || 'Refund recorded via Razorpay webhook',
                status: nextRefundStatus,
                createdAt: now,
                processedAt: nextRefundStatus === 'processed' ? now : null,
              });
              shouldPersist = true;
            }

            if (shouldPersist) {
              const nextStatus = recomputeRefundTotals(payment);
              payment.statusHistory.push({
                status: nextStatus,
                actorRole: 'webhook',
                transactionRef: refundId,
                note: `Refund ${refundId} of ₹${roundCurrency(
                  refundedPaise / 100
                )} (${eventType}).`,
                timestamp: now,
              });
              await payment.save({ session });

              await Order.updateMany(
                { checkoutGroupId: payment.checkoutGroupId },
                { $set: { paymentStatus: nextStatus } },
                { session }
              );

              await Invoice.updateMany(
                { checkoutGroupId: payment.checkoutGroupId },
                { $set: { paymentStatus: nextStatus } },
                { session }
              );
            }
          }
        }
      }

      return { processed: true };
    });

    return res.status(200).json({
      success: true,
      received: true,
      ...outcome,
    });
  } catch (err) {
    if (err instanceof HttpError) {
      if (err.statusCode === 200) {
        return res.status(200).json({
          success: true,
          received: true,
          ...(err.details || {}),
        });
      }
      return res.status(err.statusCode).json({
        success: false,
        message: err.message,
      });
    }
    return next(err);
  }
};

/**
 * @desc    Admin initiates a full or partial Razorpay refund for a paid online payment
 * @route   POST /api/payments/:paymentId/refund
 * @access  Private (Admin)
 */
export const initiatePaymentRefund = async (req, res, next) => {
  const { paymentId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid payment ID format.',
    });
  }

  const reason = sanitizeString(req.body?.reason);
  if (reason.length < 3 || reason.length > 500) {
    return res.status(400).json({
      success: false,
      message: 'A refund reason between 3 and 500 characters is required.',
    });
  }

  const rawIdempotencyKey =
    req.body?.idempotencyKey || req.headers['x-idempotency-key'] || '';
  const idempotencyKey = sanitizeString(String(rawIdempotencyKey));
  if (idempotencyKey.length > 128) {
    return res.status(400).json({
      success: false,
      message: 'Invalid idempotency key.',
    });
  }

  const rawAmount = req.body?.amount;
  const hasExplicitAmount =
    rawAmount !== undefined && rawAmount !== null && String(rawAmount).trim() !== '';
  let requestedAmount = null;

  if (hasExplicitAmount) {
    if (typeof rawAmount === 'boolean' || Array.isArray(rawAmount)) {
      return res.status(400).json({
        success: false,
        message: 'Refund amount must be a valid positive number.',
      });
    }
    const num = Number(rawAmount);
    if (!Number.isFinite(num) || num <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Refund amount must be greater than zero.',
      });
    }
    requestedAmount = roundCurrency(num);
    if (requestedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Refund amount must be at least ₹0.01.',
      });
    }
  }

  let lockAcquired = false;

  try {
    const existing = await Payment.findById(paymentId);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Payment record not found.',
      });
    }

    if (existing.paymentMethod !== 'razorpay' || !existing.razorpayPaymentId) {
      return res.status(400).json({
        success: false,
        message: 'Gateway refunds can only be issued for paid Razorpay transactions.',
      });
    }

    if (existing.status === 'refunded') {
      return res.status(409).json({
        success: false,
        message: 'This payment has already been fully refunded.',
      });
    }

    if (!['paid', 'partially_refunded'].includes(existing.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot refund a payment with status '${existing.status}'.`,
      });
    }

    if (
      idempotencyKey &&
      (existing.refunds || []).some(
        (r) => r.idempotencyKey === idempotencyKey && r.status !== 'failed'
      )
    ) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate refund request detected for this idempotency key.',
      });
    }

    const totalPaise = Number(existing.amountInPaise || Math.round(existing.amount * 100));
    const alreadyRefundedPaise = (existing.refunds || [])
      .filter((r) => r.status !== 'failed')
      .reduce(
        (sum, r) => sum + Number(r.amountInPaise || Math.round(Number(r.amount || 0) * 100)),
        0
      );
    const remainingPaise = Math.max(0, totalPaise - alreadyRefundedPaise);

    if (remainingPaise <= 0) {
      return res.status(409).json({
        success: false,
        message: 'No refundable balance remains on this payment.',
      });
    }

    const refundPaise = hasExplicitAmount
      ? Math.round(requestedAmount * 100)
      : remainingPaise;

    if (refundPaise > remainingPaise) {
      return res.status(400).json({
        success: false,
        message: `Requested refund exceeds remaining refundable balance of ₹${roundCurrency(
          remainingPaise / 100
        )}.`,
      });
    }

    const refundAmount = roundCurrency(refundPaise / 100);
    const now = new Date();
    const expiredLockCutoff = new Date(now.getTime() - REFUND_LOCK_TTL_MS);

    const lockedPayment = await Payment.findOneAndUpdate(
      {
        _id: existing._id,
        status: { $in: ['paid', 'partially_refunded'] },
        $or: [{ refundLockAt: null }, { refundLockAt: { $lt: expiredLockCutoff } }],
      },
      { $set: { refundLockAt: now } },
      { new: true }
    );

    if (!lockedPayment) {
      return res.status(409).json({
        success: false,
        message: 'Another refund operation is currently in progress for this payment.',
      });
    }
    lockAcquired = true;

    const gatewayRefund = await createGatewayRefund({
      razorpayPaymentId: lockedPayment.razorpayPaymentId,
      amountInPaise: refundPaise,
      notes: {
        checkoutGroupId: lockedPayment.checkoutGroupId,
        paymentId: lockedPayment._id.toString(),
        reason,
      },
    });

    const updatedPayment = await runInTransaction(async (session) => {
      const payDoc = await Payment.findById(lockedPayment._id).session(session);
      if (!payDoc) {
        throw new HttpError(404, 'Payment record not found.');
      }

      if (
        idempotencyKey &&
        (payDoc.refunds || []).some(
          (r) => r.idempotencyKey === idempotencyKey && r.status !== 'failed'
        )
      ) {
        throw new HttpError(409, 'Duplicate refund request detected.');
      }

      const refundStatus =
        gatewayRefund.status === 'processed'
          ? 'processed'
          : gatewayRefund.status === 'failed'
          ? 'failed'
          : 'created';

      const eventNow = new Date();
      const duplicateId = (payDoc.refunds || []).some(
        (r) => r.refundId === gatewayRefund.id
      );

      if (!duplicateId) {
        payDoc.refunds.push({
          refundId: gatewayRefund.id,
          idempotencyKey,
          amount: refundAmount,
          amountInPaise: refundPaise,
          reason,
          status: refundStatus,
          initiatedBy: req.user._id,
          createdAt: eventNow,
          processedAt: refundStatus === 'processed' ? eventNow : null,
        });
      }

      payDoc.refundLockAt = null;
      const nextStatus = recomputeRefundTotals(payDoc);

      payDoc.statusHistory.push({
        status: nextStatus,
        actor: req.user._id,
        actorRole: 'admin',
        transactionRef: gatewayRefund.id,
        note: `Admin initiated refund ${gatewayRefund.id} of ₹${refundAmount}. Reason: ${reason}`,
        timestamp: eventNow,
      });

      await payDoc.save({ session });

      await Order.updateMany(
        { checkoutGroupId: payDoc.checkoutGroupId },
        { $set: { paymentStatus: nextStatus } },
        { session }
      );

      await Invoice.updateMany(
        { checkoutGroupId: payDoc.checkoutGroupId },
        { $set: { paymentStatus: nextStatus } },
        { session }
      );

      return payDoc;
    });

    lockAcquired = false;

    const populated = await Payment.findById(updatedPayment._id)
      .populate('farmer', 'fullName email mobileNumber')
      .populate(
        'orders',
        'orderNumber status orderTotal deliveryCharges paymentMethod paymentStatus supplierSnapshot codCollection'
      )
      .populate('refunds.initiatedBy', 'fullName email');

    return res.status(200).json({
      success: true,
      message: `Refund of ₹${refundAmount} initiated (${gatewayRefund.id}).`,
      payment: populated,
    });
  } catch (err) {
    if (lockAcquired) {
      await Payment.updateOne(
        { _id: paymentId },
        { $set: { refundLockAt: null } }
      ).catch(() => {});
    }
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
 * @desc    Get payment history (Farmer: own payments; Admin: all payments)
 * @route   GET /api/payments/history
 * @access  Private (Farmer, Admin)
 */
export const getPaymentHistory = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role === 'farmer') {
      query.farmer = req.user._id;
    }

    const { status, method, q } = req.query;
    if (status && PAYMENT_STATUSES.includes(status)) {
      query.status = status;
    }
    if (method && PAYMENT_METHODS.includes(method)) {
      query.paymentMethod = method;
    }
    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { checkoutGroupId: regex },
        { razorpayOrderId: regex },
        { razorpayPaymentId: regex },
        { 'refunds.refundId': regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const matchStage =
      req.user.role === 'farmer'
        ? { farmer: new mongoose.Types.ObjectId(req.user._id) }
        : {};

    let paymentsQuery = Payment.find(query)
      .populate('farmer', 'fullName email mobileNumber')
      .populate(
        'orders',
        'orderNumber status orderTotal deliveryCharges paymentMethod paymentStatus supplierSnapshot codCollection'
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    if (req.user.role === 'admin') {
      paymentsQuery = paymentsQuery.populate('refunds.initiatedBy', 'fullName email');
    }

    const [payments, total, buckets] = await Promise.all([
      paymentsQuery,
      Payment.countDocuments(query),
      Payment.aggregate([
        { $match: matchStage },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),
    ]);

    const counts = {
      all: 0,
      pending: 0,
      processing: 0,
      paid: 0,
      failed: 0,
      refunded: 0,
      partially_refunded: 0,
      paidTotalAmount: 0,
    };
    for (const b of buckets) {
      counts[b._id] = b.count;
      counts.all += b.count;
      if (b._id === 'paid') {
        counts.paidTotalAmount = roundCurrency(b.amount);
      }
    }

    return res.status(200).json({
      success: true,
      counts,
      payments,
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
 * @desc    Get payment details by checkoutGroupId (Farmer owner or Admin)
 * @route   GET /api/payments/:checkoutGroupId
 * @access  Private (Farmer, Admin)
 */
export const getPaymentByCheckoutGroup = async (req, res, next) => {
  try {
    const checkoutGroupId = sanitizeString(req.params.checkoutGroupId);
    if (!checkoutGroupId) {
      return res.status(400).json({
        success: false,
        message: 'checkoutGroupId is required.',
      });
    }

    const orders = await Order.find({ checkoutGroupId }).populate(
      'supplier',
      'fullName supplierDetails.businessName'
    );

    if (!orders.length) {
      return res.status(404).json({
        success: false,
        message: 'Checkout orders not found.',
      });
    }

    const isOwner = orders.every(
      (o) => o.farmer.toString() === req.user._id.toString()
    );
    if (req.user.role !== 'admin' && !isOwner) {
      return res.status(403).json({
        success: false,
        message: 'Access denied.',
      });
    }

    let paymentQuery = Payment.findOne({ checkoutGroupId })
      .populate('farmer', 'fullName email mobileNumber')
      .populate('codCollections.collectedBy', 'fullName email');

    if (req.user.role === 'admin') {
      paymentQuery = paymentQuery.populate('refunds.initiatedBy', 'fullName email');
    }

    let payment = await paymentQuery;

    const activeOrders = orders.filter(
      (o) => !ACTIVE_ORDER_EXCLUDED_STATUSES.includes(o.status)
    );
    const grandTotal = computeTrustedCheckoutTotal(
      activeOrders.length > 0 ? activeOrders : orders
    );

    if (!payment) {
      payment = await Payment.create({
        checkoutGroupId,
        farmer: orders[0].farmer,
        orders: orders.map((o) => o._id),
        paymentMethod: orders[0].paymentMethod || 'cod',
        status: orders[0].paymentStatus || 'pending',
        amount: grandTotal,
        amountInPaise: Math.round(grandTotal * 100),
        currency: 'INR',
      });
    }

    return res.status(200).json({
      success: true,
      payment,
      orders,
      grandTotal,
    });
  } catch (err) {
    return next(err);
  }
};
