import mongoose from 'mongoose';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import { sanitizeString } from '../utils/validationUtils.js';

const ADMIN_SUPPLIER_FIELDS =
  'fullName email mobileNumber state district supplierDetails.businessName supplierDetails.gstNumber supplierDetails.businessRegistrationDetails supplierDetails.approvalStatus';

/**
 * @desc    Get pending products awaiting administrator moderation
 * @route   GET /api/admin/products/pending
 * @access  Private (Admin)
 */
export const getPendingProductsForAdmin = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = { verificationStatus: 'pending' };
    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('supplier', ADMIN_SUPPLIER_FIELDS)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      products,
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
 * @desc    Get all products for admin moderation with status/category/search filters & counts
 * @route   GET /api/admin/products
 * @access  Private (Admin)
 */
export const getAllProductsForAdmin = async (req, res, next) => {
  try {
    const query = {};
    const { verificationStatus, category, q } = req.query;

    if (
      verificationStatus &&
      ['pending', 'approved', 'rejected'].includes(verificationStatus)
    ) {
      query.verificationStatus = verificationStatus;
    }

    if (category && Object.keys(PRODUCT_CATEGORIES).includes(category)) {
      query.category = category;
    }

    if (q && typeof q === 'string' && q.trim()) {
      const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { name: regex },
        { brand: regex },
        { subCategory: regex },
        { manufacturer: regex },
      ];
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const [
      products,
      total,
      totalCount,
      pendingCount,
      approvedCount,
      rejectedCount,
    ] = await Promise.all([
      Product.find(query)
        .populate('supplier', ADMIN_SUPPLIER_FIELDS)
        .populate('approvalInfo.approvedBy', 'fullName email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Product.countDocuments(query),
      Product.countDocuments(),
      Product.countDocuments({ verificationStatus: 'pending' }),
      Product.countDocuments({ verificationStatus: 'approved' }),
      Product.countDocuments({ verificationStatus: 'rejected' }),
    ]);

    return res.status(200).json({
      success: true,
      counts: {
        total: totalCount,
        pending: pendingCount,
        approved: approvedCount,
        rejected: rejectedCount,
      },
      products,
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
 * @desc    Get full moderation details for a single product
 * @route   GET /api/admin/products/:id
 * @access  Private (Admin)
 */
export const getAdminProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const product = await Product.findById(id)
      .populate('supplier', ADMIN_SUPPLIER_FIELDS)
      .populate('approvalInfo.approvedBy', 'fullName email')
      .populate('auditTrail.actor', 'fullName role');

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    return res.status(200).json({ success: true, product });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Approve and publish a supplier product
 * @route   PATCH /api/admin/products/:id/approve
 * @access  Private (Admin)
 */
export const approveProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    if (product.verificationStatus === 'approved' && product.isPublished) {
      return res.status(400).json({
        success: false,
        message: 'This product is already approved and published.',
      });
    }

    const previousStatus = product.verificationStatus;
    const certificationNumber =
      sanitizeString(req.body.certificationNumber) ||
      product.certificationNumber ||
      '';
    const certificationBody =
      sanitizeString(req.body.certificationBody) ||
      product.certificationBody ||
      'SeedLink Verification Board';
    const remarks = sanitizeString(req.body.remarks);

    product.verificationStatus = 'approved';
    product.isPublished = true;
    product.approvalInfo = {
      approvedBy: req.user._id,
      approvedAt: new Date(),
      certificationNumber,
      certificationBody,
      remarks,
    };

    product.auditTrail.push({
      action: 'approved',
      actor: req.user._id,
      actorRole: 'admin',
      previousStatus,
      newStatus: 'approved',
      note: remarks || 'Product approved and published to farmer marketplace.',
    });

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product approved and published successfully.',
      product,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Reject a supplier product with required moderation remarks
 * @route   PATCH /api/admin/products/:id/reject
 * @access  Private (Admin)
 */
export const rejectProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const remarks = sanitizeString(req.body.remarks);
    if (!remarks || remarks.length < 5) {
      return res.status(400).json({
        success: false,
        message:
          'Please provide clear rejection remarks (at least 5 characters).',
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    if (product.verificationStatus === 'rejected') {
      return res.status(400).json({
        success: false,
        message: 'This product is already rejected.',
      });
    }

    const previousStatus = product.verificationStatus;
    product.verificationStatus = 'rejected';
    product.isPublished = false;
    product.approvalInfo = {
      approvedBy: req.user._id,
      approvedAt: null,
      certificationNumber: '',
      certificationBody: '',
      remarks,
    };

    product.auditTrail.push({
      action: 'rejected',
      actor: req.user._id,
      actorRole: 'admin',
      previousStatus,
      newStatus: 'rejected',
      note: remarks,
    });

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product rejected with moderation remarks.',
      product,
    });
  } catch (err) {
    return next(err);
  }
};
