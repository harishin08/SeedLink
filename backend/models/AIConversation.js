import mongoose from 'mongoose';

const recommendedProductSnapshotSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    name: { type: String, trim: true, default: '' },
    category: { type: String, trim: true, default: '' },
    subCategory: { type: String, trim: true, default: '' },
    brand: { type: String, trim: true, default: '' },
    price: { type: Number, default: 0 },
    discountPrice: { type: Number, default: null },
    effectivePrice: { type: Number, default: 0 },
    packageSize: { type: Number, default: 1 },
    unit: { type: String, trim: true, default: '' },
    stockQuantity: { type: Number, default: 0 },
    inStock: { type: Boolean, default: false },
    supplierName: { type: String, trim: true, default: '' },
    image: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const relatedOrderSnapshotSchema = new mongoose.Schema(
  {
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    orderNumber: { type: String, trim: true, default: '' },
    checkoutGroupId: { type: String, trim: true, default: '' },
    status: { type: String, trim: true, default: '' },
    paymentMethod: { type: String, trim: true, default: '' },
    paymentStatus: { type: String, trim: true, default: '' },
    orderTotal: { type: Number, default: 0 },
    deliveryStatus: { type: String, trim: true, default: '' },
    trackingNumber: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const aiMessageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ['user', 'assistant'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 6000,
    },
    language: {
      type: String,
      enum: ['auto', 'te', 'en', 'roman-te'],
      default: 'auto',
    },
    recommendedProducts: {
      type: [recommendedProductSnapshotSchema],
      default: [],
    },
    relatedOrders: {
      type: [relatedOrderSnapshotSchema],
      default: [],
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const aiConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true,
    },
    conversationId: {
      type: String,
      required: [true, 'Conversation ID is required'],
      trim: true,
      maxlength: 100,
    },
    language: {
      type: String,
      enum: ['auto', 'te', 'en', 'roman-te'],
      default: 'auto',
    },
    messages: {
      type: [aiMessageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

aiConversationSchema.index({ userId: 1, conversationId: 1 }, { unique: true });
aiConversationSchema.index({ userId: 1, updatedAt: -1 });

const AIConversation = mongoose.model('AIConversation', aiConversationSchema);

export default AIConversation;
