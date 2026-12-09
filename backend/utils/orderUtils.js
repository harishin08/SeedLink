import crypto from 'crypto';
import mongoose from 'mongoose';
import {
  isValidMobileNumber,
  normalizeMobileNumber,
  sanitizeString,
} from './validationUtils.js';

export class HttpError extends Error {
  constructor(statusCode, message, details = undefined) {
    super(message);
    this.statusCode = statusCode;
    if (details !== undefined) {
      this.details = details;
    }
  }
}

export const roundCurrency = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100;

/**
 * Computes trusted unit selling price from a Product document.
 */
export const getEffectiveUnitPrice = (product) => {
  const regularPrice = Number(product?.price || 0);
  const discountPrice =
    product?.discountPrice !== null && product?.discountPrice !== undefined
      ? Number(product.discountPrice)
      : null;

  if (
    discountPrice !== null &&
    !Number.isNaN(discountPrice) &&
    discountPrice >= 0 &&
    discountPrice < regularPrice
  ) {
    return roundCurrency(discountPrice);
  }

  return roundCurrency(regularPrice);
};

/**
 * Checks whether a product is approved, published, and in stock for cart/checkout.
 */
export const checkProductPurchasable = (product) => {
  if (!product) {
    return { purchasable: false, reason: 'Product no longer exists.' };
  }

  if (product.verificationStatus !== 'approved' || !product.isPublished) {
    return {
      purchasable: false,
      reason: 'Product is not approved or published for sale.',
    };
  }

  if (!product.supplier || typeof product.supplier !== 'object') {
    return {
      purchasable: false,
      reason: 'Product supplier account is invalid or no longer exists.',
    };
  }

  if (product.supplier.role && product.supplier.role !== 'supplier') {
    return {
      purchasable: false,
      reason: 'Product supplier account is invalid.',
    };
  }

  const supplierStatus = product.supplier.supplierDetails?.approvalStatus;
  if (supplierStatus !== 'approved') {
    return {
      purchasable: false,
      reason: 'Supplier account is currently not active for sales.',
    };
  }

  if (Number(product.stockQuantity) <= 0) {
    return {
      purchasable: false,
      reason: 'Product is currently out of stock.',
    };
  }

  return { purchasable: true, reason: '' };
};

const formatCompactDate = () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}${m}${d}`;
};

export const generateOrderNumber = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SL-${formatCompactDate()}-${rand}`;
};

export const generateCheckoutGroupId = () => {
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CHK-${formatCompactDate()}-${rand}`;
};

/**
 * Validates and normalizes delivery address input for checkout.
 */
export const validateDeliveryAddress = (rawAddress = {}) => {
  const recipientName = sanitizeString(rawAddress.recipientName);
  const phoneNumber = normalizeMobileNumber(rawAddress.phoneNumber);
  const addressLine = sanitizeString(rawAddress.addressLine);
  const village = sanitizeString(rawAddress.village);
  const district = sanitizeString(rawAddress.district);
  const state = sanitizeString(rawAddress.state);
  const pincode = sanitizeString(rawAddress.pincode);
  const landmark = sanitizeString(rawAddress.landmark);

  const missing = [];
  if (!recipientName) missing.push('Recipient name');
  if (!phoneNumber) missing.push('Phone number');
  if (!addressLine) missing.push('Delivery address');
  if (!district) missing.push('District');
  if (!state) missing.push('State');
  if (!pincode) missing.push('PIN code');

  if (missing.length > 0) {
    return {
      error: `Please provide all required delivery fields: ${missing.join(', ')}.`,
    };
  }

  if (recipientName.length < 2 || recipientName.length > 120) {
    return { error: 'Recipient name must be between 2 and 120 characters.' };
  }

  if (!isValidMobileNumber(phoneNumber)) {
    return { error: 'Please enter a valid 10-digit mobile number for delivery.' };
  }

  if (addressLine.length < 5 || addressLine.length > 300) {
    return { error: 'Delivery address must be between 5 and 300 characters.' };
  }

  if (!/^\d{6}$/.test(pincode)) {
    return { error: 'Please enter a valid 6-digit PIN code.' };
  }

  return {
    address: {
      recipientName,
      phoneNumber,
      addressLine,
      village,
      district,
      state,
      pincode,
      landmark,
    },
  };
};

/**
 * Executes a callback inside a MongoDB session transaction.
 */
export const runInTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};
