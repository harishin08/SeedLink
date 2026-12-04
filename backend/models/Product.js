import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = {
  Seeds: [
    'Rice seeds',
    'Wheat seeds',
    'Maize seeds',
    'Cotton seeds',
    'Vegetable seeds',
    'Pulses seeds',
  ],
  Fertilizers: [
    'Organic fertilizers',
    'Chemical fertilizers',
    'Bio-fertilizers',
    'NPK fertilizers',
    'Urea',
    'Compost',
  ],
};

export const ALL_SUB_CATEGORIES = [
  ...PRODUCT_CATEGORIES.Seeds,
  ...PRODUCT_CATEGORIES.Fertilizers,
];

export const PRODUCT_UNITS = ['kg', 'g', 'L', 'mL', 'packet', 'bag'];

const specificationSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewerName: { type: String, required: true, trim: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const approvalInfoSchema = new mongoose.Schema(
  {
    approvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    approvedAt: { type: Date, default: null },
    certificationNumber: { type: String, trim: true, default: '' },
    certificationBody: { type: String, trim: true, default: '' },
    remarks: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [150, 'Product name cannot exceed 150 characters'],
    },
    comparableGroup: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      trim: true,
      maxlength: [3000, 'Description cannot exceed 3000 characters'],
    },
    category: {
      type: String,
      enum: Object.keys(PRODUCT_CATEGORIES),
      required: [true, 'Product category is required'],
      index: true,
    },
    subCategory: {
      type: String,
      enum: ALL_SUB_CATEGORIES,
      required: [true, 'Product sub-category is required'],
      index: true,
    },
    brand: {
      type: String,
      required: [true, 'Brand name is required'],
      trim: true,
      index: true,
    },
    manufacturer: {
      type: String,
      required: [true, 'Manufacturer name is required'],
      trim: true,
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative'],
      index: true,
    },
    packageSize: {
      type: Number,
      required: [true, 'Package size is required'],
      min: [0.01, 'Package size must be greater than zero'],
    },
    unit: {
      type: String,
      enum: PRODUCT_UNITS,
      required: [true, 'Unit is required'],
    },
    stockQuantity: {
      type: Number,
      required: true,
      min: [0, 'Stock quantity cannot be negative'],
      default: 0,
    },
    images: {
      type: [String],
      default: [],
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Supplier reference is required'],
      index: true,
    },
    manufacturingDate: {
      type: Date,
      default: null,
    },
    expiryDate: {
      type: Date,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    approvalInfo: {
      type: approvalInfoSchema,
      default: () => ({}),
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    specifications: {
      type: [specificationSchema],
      default: [],
    },
    reviews: {
      type: [reviewSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index({ name: 'text', brand: 'text', manufacturer: 'text', subCategory: 'text' });

/**
 * Validate that subCategory belongs to the selected top-level category.
 */
productSchema.pre('validate', function validateCategoryPair() {
  const allowedSubCategories = PRODUCT_CATEGORIES[this.category] || [];
  if (this.subCategory && !allowedSubCategories.includes(this.subCategory)) {
    this.invalidate(
      'subCategory',
      `Sub-category '${this.subCategory}' is invalid for category '${this.category}'.`
    );
  }
});

const Product = mongoose.model('Product', productSchema);

export default Product;
