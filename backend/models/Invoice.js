import mongoose from 'mongoose';
import { PAYMENT_METHODS, PAYMENT_STATUSES } from './Order.js';

const invoiceItemSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true, trim: true },
    brand: { type: String, trim: true, default: '' },
    packageSize: { type: Number, required: true },
    unit: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    itemSubtotal: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      unique: true,
      index: true,
    },
    orderNumber: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    checkoutGroupId: {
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
    farmerDetails: {
      fullName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      mobileNumber: { type: String, trim: true, default: '' },
      deliveryAddress: {
        recipientName: { type: String, trim: true, default: '' },
        phoneNumber: { type: String, trim: true, default: '' },
        addressLine: { type: String, trim: true, default: '' },
        village: { type: String, trim: true, default: '' },
        district: { type: String, trim: true, default: '' },
        state: { type: String, trim: true, default: '' },
        pincode: { type: String, trim: true, default: '' },
      },
    },
    supplierDetails: {
      businessName: { type: String, trim: true, default: '' },
      fullName: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, default: '' },
      mobileNumber: { type: String, trim: true, default: '' },
      district: { type: String, trim: true, default: '' },
      state: { type: String, trim: true, default: '' },
      gstNumber: { type: String, trim: true, default: '' },
    },
    items: {
      type: [invoiceItemSchema],
      default: [],
    },
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryCharges: {
      type: Number,
      default: 0,
      min: 0,
    },
    finalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'cod',
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    invoiceDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

invoiceSchema.index({ farmer: 1, invoiceDate: -1 });
invoiceSchema.index({ supplier: 1, invoiceDate: -1 });

const Invoice = mongoose.model('Invoice', invoiceSchema);

export default Invoice;
