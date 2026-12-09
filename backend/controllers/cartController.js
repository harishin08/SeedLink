import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import {
  checkProductPurchasable,
  getEffectiveUnitPrice,
  roundCurrency,
} from '../utils/orderUtils.js';

const CART_PRODUCT_POPULATE = {
  path: 'items.product',
  select:
    'name brand category subCategory price discountPrice packageSize unit stockQuantity images supplier verificationStatus isPublished',
  populate: {
    path: 'supplier',
    select: 'role fullName state district supplierDetails.businessName supplierDetails.approvalStatus',
  },
};

const parseWholeQuantity = (rawValue) => {
  if (typeof rawValue === 'number') {
    return Number.isSafeInteger(rawValue) ? rawValue : null;
  }
  if (typeof rawValue === 'string' && rawValue.trim() !== '') {
    const parsed = Number(rawValue.trim());
    return Number.isSafeInteger(parsed) ? parsed : null;
  }
  return null;
};

/**
 * Transforms a Cart document into a live-validated payload with trusted DB prices,
 * stock warnings, and totals.
 */
const formatCartResponse = (cartDoc) => {
  const rawItems = cartDoc?.items || [];
  let subtotal = 0;
  let totalUnits = 0;
  let hasUnavailableItems = false;
  let hasStockIssues = false;

  const items = rawItems.map((entry) => {
    const product = entry.product;
    if (!product) {
      hasUnavailableItems = true;
      return {
        productId: null,
        quantity: entry.quantity,
        available: false,
        exceedsStock: true,
        availabilityReason: 'This product has been removed by the supplier.',
        unitPrice: 0,
        regularPrice: 0,
        subtotal: 0,
        product: null,
      };
    }

    const { purchasable, reason } = checkProductPurchasable(product);
    const availableStock = Number(product.stockQuantity) || 0;
    const exceedsStock = entry.quantity > availableStock;
    const unitPrice = getEffectiveUnitPrice(product);
    const regularPrice = roundCurrency(product.price);
    const itemSubtotal = roundCurrency(unitPrice * entry.quantity);

    if (!purchasable) {
      hasUnavailableItems = true;
    }
    if (exceedsStock) {
      hasStockIssues = true;
    }

    subtotal = roundCurrency(subtotal + itemSubtotal);
    totalUnits += entry.quantity;

    return {
      productId: product._id,
      quantity: entry.quantity,
      addedAt: entry.addedAt,
      available: purchasable,
      exceedsStock,
      maxAvailable: availableStock,
      availabilityReason: !purchasable
        ? reason
        : exceedsStock
        ? `Only ${availableStock} unit(s) available in stock.`
        : '',
      unitPrice,
      regularPrice,
      subtotal: itemSubtotal,
      product: {
        _id: product._id,
        name: product.name,
        brand: product.brand,
        category: product.category,
        subCategory: product.subCategory,
        price: product.price,
        discountPrice: product.discountPrice,
        packageSize: product.packageSize,
        unit: product.unit,
        stockQuantity: availableStock,
        images: product.images || [],
        verificationStatus: product.verificationStatus,
        isPublished: product.isPublished,
        supplier: product.supplier || null,
      },
    };
  });

  return {
    _id: cartDoc?._id || null,
    farmer: cartDoc?.farmer || null,
    items,
    summary: {
      itemCount: items.length,
      totalUnits,
      subtotal,
      total: subtotal,
      hasUnavailableItems,
      hasStockIssues,
      canCheckout: items.length > 0 && !hasUnavailableItems && !hasStockIssues,
    },
  };
};

const loadOrCreateFarmerCart = async (farmerId) => {
  let cart = await Cart.findOne({ farmer: farmerId }).populate(CART_PRODUCT_POPULATE);
  if (!cart) {
    cart = await Cart.create({ farmer: farmerId, items: [] });
    cart = await Cart.findById(cart._id).populate(CART_PRODUCT_POPULATE);
  }
  return cart;
};

/**
 * @desc    Get authenticated farmer's persistent shopping cart
 * @route   GET /api/cart
 * @access  Private (Farmer)
 */
export const getMyCart = async (req, res, next) => {
  try {
    const cart = await loadOrCreateFarmerCart(req.user._id);
    return res.status(200).json({
      success: true,
      cart: formatCartResponse(cart),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Add an approved & published product to the farmer's cart
 * @route   POST /api/cart/items
 * @access  Private (Farmer)
 */
export const addItemToCart = async (req, res, next) => {
  try {
    const { productId } = req.body || {};
    const rawQuantity = req.body?.quantity === undefined ? 1 : req.body.quantity;

    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'A valid product ID is required.',
      });
    }

    const parsedQty = parseWholeQuantity(rawQuantity);
    if (parsedQty === null || parsedQty < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a whole number of at least 1.',
      });
    }

    const product = await Product.findById(productId).populate(
      'supplier',
      'role fullName supplierDetails.businessName supplierDetails.approvalStatus'
    );

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found.',
      });
    }

    const availability = checkProductPurchasable(product);
    if (!availability.purchasable) {
      return res.status(400).json({
        success: false,
        message: availability.reason,
      });
    }

    let cart = await Cart.findOne({ farmer: req.user._id });
    if (!cart) {
      cart = new Cart({ farmer: req.user._id, items: [] });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );
    const currentQty = existingIndex >= 0 ? cart.items[existingIndex].quantity : 0;
    const nextQty = currentQty + parsedQty;
    const maxAllowedQty = Math.max(0, Math.floor(Number(product.stockQuantity) || 0));

    if (!Number.isSafeInteger(nextQty) || nextQty > maxAllowedQty) {
      return res.status(400).json({
        success: false,
        message: `Cannot add ${parsedQty} unit(s). Only ${maxAllowedQty} unit(s) available in stock (currently ${currentQty} in your cart).`,
      });
    }

    if (existingIndex >= 0) {
      cart.items[existingIndex].quantity = nextQty;
    } else {
      cart.items.push({ product: product._id, quantity: parsedQty });
    }

    await cart.save();
    const populatedCart = await Cart.findById(cart._id).populate(
      CART_PRODUCT_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: `${product.name} added to your cart.`,
      cart: formatCartResponse(populatedCart),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Update quantity for a product in the farmer's cart (0 removes item)
 * @route   PATCH /api/cart/items/:productId
 * @access  Private (Farmer)
 */
export const updateCartItemQuantity = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const rawQuantity = req.body?.quantity;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const parsedQty = parseWholeQuantity(rawQuantity);
    if (parsedQty === null || parsedQty < 0) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a whole non-negative number.',
      });
    }

    const cart = await Cart.findOne({ farmer: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Shopping cart not found.',
      });
    }

    const existingIndex = cart.items.findIndex(
      (item) => item.product.toString() === productId
    );
    if (existingIndex < 0) {
      return res.status(404).json({
        success: false,
        message: 'Product is not in your shopping cart.',
      });
    }

    if (parsedQty === 0) {
      cart.items.splice(existingIndex, 1);
      await cart.save();
      const populatedCart = await Cart.findById(cart._id).populate(
        CART_PRODUCT_POPULATE
      );
      return res.status(200).json({
        success: true,
        message: 'Product removed from cart.',
        cart: formatCartResponse(populatedCart),
      });
    }

    const product = await Product.findById(productId).populate(
      'supplier',
      'role fullName supplierDetails.businessName supplierDetails.approvalStatus'
    );

    const availability = checkProductPurchasable(product);
    if (!availability.purchasable) {
      return res.status(400).json({
        success: false,
        message: availability.reason,
      });
    }

    const maxAllowedQty = Math.max(0, Math.floor(Number(product.stockQuantity) || 0));
    if (parsedQty > maxAllowedQty) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${parsedQty}) exceeds available stock (${maxAllowedQty}).`,
      });
    }

    cart.items[existingIndex].quantity = parsedQty;
    await cart.save();

    const populatedCart = await Cart.findById(cart._id).populate(
      CART_PRODUCT_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: 'Cart quantity updated.',
      cart: formatCartResponse(populatedCart),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Remove a single product from the farmer's cart
 * @route   DELETE /api/cart/items/:productId
 * @access  Private (Farmer)
 */
export const removeItemFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const cart = await Cart.findOne({ farmer: req.user._id });
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Shopping cart not found.',
      });
    }

    const beforeCount = cart.items.length;
    cart.items = cart.items.filter(
      (item) => item.product.toString() !== productId
    );

    if (cart.items.length === beforeCount) {
      return res.status(404).json({
        success: false,
        message: 'Product is not in your shopping cart.',
      });
    }

    await cart.save();
    const populatedCart = await Cart.findById(cart._id).populate(
      CART_PRODUCT_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
      cart: formatCartResponse(populatedCart),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Clear all items from the authenticated farmer's cart
 * @route   DELETE /api/cart
 * @access  Private (Farmer)
 */
export const clearMyCart = async (req, res, next) => {
  try {
    const cart = await Cart.findOneAndUpdate(
      { farmer: req.user._id },
      { $set: { items: [] } },
      { new: true, upsert: true }
    ).populate(CART_PRODUCT_POPULATE);

    return res.status(200).json({
      success: true,
      message: 'Shopping cart cleared.',
      cart: formatCartResponse(cart),
    });
  } catch (err) {
    return next(err);
  }
};
