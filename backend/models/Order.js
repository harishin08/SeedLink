import mongoose from 'mongoose';

export const ORDER_STATUSES = [
  'pending',
  'accepted',
  'processing',
  'completed',
  'rejected',
  'cancelled',
];

export const PAYMENT_METHODS = ['razorpay', 'cod'];

export const PAYMENT_STATUSES = [
  'pending',
  'processing',
  'paid',
  'failed',
  'refunded',
  'partially_refunded',
];

export const SUPPLIER_ORDER_TRANSITIONS = {
  pending: ['accepted', 'rejected'],
  accepted: ['processing', 'completed'],
  processing: ['completed'],
  completed: [],
  rejected: [],
  cancelled: [],
};

const orderItemSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    brand: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: '',
    },
    subCategory: {
      type: String,
      trim: true,
      default: '',
    },
    packageSize: {
      type: Number,
      required: true,
    },
    unit: {
      type: String,
      required: true,
      trim: true,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    regularPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Order item quantity must be a safe whole number',
      },
    },
    itemSubtotal: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const deliveryAddressSchema = new mongoose.Schema(
  {
    recipientName: {
      type: String,
      required: [true, 'Recipient name is required'],
      trim: true,
      maxlength: 120,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      maxlength: 20,
    },
    addressLine: {
      type: String,
      required: [true, 'Delivery address is required'],
      trim: true,
      maxlength: 300,
    },
    village: {
      type: String,
      trim: true,
      maxlength: 100,
      default: '',
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      maxlength: 100,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      maxlength: 100,
    },
    pincode: {
      type: String,
      required: [true, 'PIN code is required'],
      trim: true,
      maxlength: 12,
    },
    landmark: {
      type: String,
      trim: true,
      maxlength: 150,
      default: '',
    },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ORDER_STATUSES,
      required: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorRole: {
      type: String,
      enum: ['farmer', 'supplier', 'admin'],
      required: true,
    },
    note: {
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

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    checkoutGroupId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer reference is required'],
      index: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Supplier reference is required'],
      index: true,
    },
    farmerSnapshot: {
      fullName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      mobileNumber: { type: String, trim: true, default: '' },
    },
    supplierSnapshot: {
      businessName: { type: String, trim: true, default: '' },
      fullName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      mobileNumber: { type: String, trim: true, default: '' },
      district: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
    },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (val) => Array.isArray(val) && val.length > 0,
        message: 'Order must contain at least one item',
      },
    },
    orderTotal: {
      type: Number,
      required: true,
      min: [0, 'Order total cannot be negative'],
    },
    deliveryCharges: {
      type: Number,
      default: 0,
      min: [0, 'Delivery charges cannot be negative'],
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'cod',
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    codCollection: {
      collected: { type: Boolean, default: false },
      collectedAmount: { type: Number, default: 0 },
      collectedAt: { type: Date, default: null },
      collectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      notes: { type: String, trim: true, default: '' },
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      required: [true, 'Delivery address is required'],
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      index: true,
    },
    orderDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    acceptedAt: { type: Date, default: null },
    processingAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    rejectedAt: { type: Date, default: null },
    rejectionInfo: {
      reason: { type: String, trim: true, default: '' },
      rejectedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      rejectedAt: { type: Date, default: null },
    },
    cancellationInfo: {
      reason: { type: String, trim: true, default: '' },
      cancelledBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      cancelledAt: { type: Date, default: null },
    },
    statusHistory: {
      type: [statusHistorySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

orderSchema.index({ farmer: 1, orderDate: -1 });
orderSchema.index({ supplier: 1, orderDate: -1 });
orderSchema.index({ status: 1, orderDate: -1 });

const Order = mongoose.model('Order', orderSchema);

export default Order;
