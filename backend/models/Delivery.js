import mongoose from 'mongoose';

export const DELIVERY_STATUSES = [
  'pending',
  'assigned',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'failed',
  'returned',
];

export const ADMIN_DELIVERY_TRANSITIONS = {
  pending: ['assigned', 'picked_up', 'failed'],
  assigned: ['picked_up', 'in_transit', 'failed'],
  picked_up: ['in_transit', 'out_for_delivery', 'delivered', 'failed'],
  in_transit: ['out_for_delivery', 'delivered', 'failed'],
  out_for_delivery: ['delivered', 'failed'],
  failed: ['assigned', 'out_for_delivery', 'returned'],
  delivered: [],
  returned: [],
};

const deliveryHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    actorRole: {
      type: String,
      enum: ['admin', 'supplier', 'farmer', 'system'],
      default: 'system',
    },
    note: {
      type: String,
      trim: true,
      default: '',
    },
    location: {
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

const deliveryAttemptSchema = new mongoose.Schema(
  {
    attemptNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    attemptedAt: {
      type: Date,
      default: Date.now,
    },
    outcome: {
      type: String,
      enum: ['failed', 'delivered'],
      required: true,
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
    recordedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    checkoutGroupId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: DELIVERY_STATUSES,
      default: 'pending',
      index: true,
    },
    assignedPerson: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    partnerName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    partnerContact: {
      type: String,
      trim: true,
      maxlength: 40,
      default: '',
    },
    trackingNumber: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
      index: true,
    },
    estimatedDeliveryDate: {
      type: Date,
      default: null,
    },
    shipmentPreparation: {
      readyForPickup: { type: Boolean, default: false },
      readyAt: { type: Date, default: null },
      packageCount: { type: Number, default: 1, min: 1 },
      weightNote: { type: String, trim: true, maxlength: 100, default: '' },
      dispatchNotes: { type: String, trim: true, maxlength: 500, default: '' },
      updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
    },
    attempts: {
      type: [deliveryAttemptSchema],
      default: [],
    },
    deliveryConfirmation: {
      confirmed: { type: Boolean, default: false },
      confirmedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      confirmedByRole: {
        type: String,
        enum: ['admin', 'farmer', ''],
        default: '',
      },
      confirmedAt: { type: Date, default: null },
      receiverName: { type: String, trim: true, default: '' },
      note: { type: String, trim: true, default: '' },
    },
    farmerReceiptConfirmation: {
      confirmed: { type: Boolean, default: false },
      confirmedAt: { type: Date, default: null },
      note: { type: String, trim: true, default: '' },
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    history: {
      type: [deliveryHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

deliverySchema.index({ supplier: 1, status: 1, createdAt: -1 });
deliverySchema.index({ farmer: 1, createdAt: -1 });

const Delivery = mongoose.model('Delivery', deliverySchema);

export default Delivery;
