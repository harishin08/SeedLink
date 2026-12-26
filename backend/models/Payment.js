import mongoose from 'mongoose';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from './Order.js';

export const REFUND_STATUSES = ['created', 'processed', 'failed'];

const refundEntrySchema = new mongoose.Schema(
  {
    refundId: {
      type: String,
      required: true,
      trim: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: '',
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, 'Refund amount must be positive'],
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: [1, 'Refund amount in paise must be positive'],
    },
    reason: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: REFUND_STATUSES,
      default: 'created',
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
    processedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const paymentHistoryEntrySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorRole: {
      type: String,
      enum: ['farmer', 'supplier', 'admin', 'system', 'webhook'],
      default: 'system',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    transactionRef: {
      type: String,
      trim: true,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const codCollectionEntrySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
    },
    collectedAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    collectedAt: {
      type: Date,
      default: Date.now,
    },
    collectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    checkoutGroupId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    orders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        required: true,
      },
    ],
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Payment amount cannot be negative'],
    },
    amountInPaise: {
      type: Number,
      required: true,
      min: [0, 'Amount in paise cannot be negative'],
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    razorpaySignatureVerified: {
      type: Boolean,
      default: false,
    },
    refundedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refunds: {
      type: [refundEntrySchema],
      default: [],
    },
    refundLockAt: {
      type: Date,
      default: null,
    },
    failureCode: {
      type: String,
      trim: true,
      default: '',
    },
    failureReason: {
      type: String,
      trim: true,
      default: '',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    codCollections: {
      type: [codCollectionEntrySchema],
      default: [],
    },
    statusHistory: {
      type: [paymentHistoryEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ farmer: 1, createdAt: -1 });
paymentSchema.index({ status: 1, paymentMethod: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

export default Payment;
