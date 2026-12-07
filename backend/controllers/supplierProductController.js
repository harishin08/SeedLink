import mongoose from 'mongoose';
import Product, { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../models/Product.js';
import User from '../models/User.js';
import { deleteProductImageFiles } from '../middleware/uploadMiddleware.js';
import { sanitizeUser } from '../utils/tokenUtils.js';
import {
  isValidGstNumber,
  isValidMobileNumber,
  normalizeMobileNumber,
  sanitizeString,
} from '../utils/validationUtils.js';

const LOW_STOCK_THRESHOLD = 10;

const SUPPLIER_SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
};

const parseJsonOrCsvList = (rawValue) => {
  if (Array.isArray(rawValue)) {
    return rawValue.map((item) => sanitizeString(String(item))).filter(Boolean);
  }
  if (typeof rawValue !== 'string' || !rawValue.trim()) return [];
  const trimmed = rawValue.trim();
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => sanitizeString(String(item))).filter(Boolean);
      }
    } catch {
      return [];
    }
  }
  return trimmed
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const parseSpecifications = (rawSpecs) => {
  let list = [];
  if (Array.isArray(rawSpecs)) {
    list = rawSpecs;
  } else if (typeof rawSpecs === 'string' && rawSpecs.trim()) {
    try {
      const parsed = JSON.parse(rawSpecs);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      return { error: 'Specifications must be a valid list of label/value pairs.' };
    }
  }

  const normalized = [];
  for (const item of list) {
    const label = sanitizeString(item?.label);
    const value = sanitizeString(item?.value);
    if (!label && !value) continue;
    if (!label || !value) {
      return { error: 'Each specification must include both a label and a value.' };
    }
    normalized.push({ label, value });
  }
  return { specifications: normalized };
};

const parseOptionalDate = (raw, label) => {
  if (raw === undefined || raw === null || String(raw).trim() === '') {
    return { date: null };
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    return { error: `${label} must be a valid date.` };
  }
  return { date: parsed };
};

const buildValidatedProductData = (body, uploadedImageUrls, existingImageUrls = []) => {
  const name = sanitizeString(body.name);
  const description = sanitizeString(body.description);
  const category = sanitizeString(body.category);
  const subCategory = sanitizeString(body.subCategory);
  const brand = sanitizeString(body.brand);
  const manufacturer = sanitizeString(body.manufacturer);
  const unit = sanitizeString(body.unit);
  const usageInstructions = sanitizeString(body.usageInstructions);
  const availableLocation = sanitizeString(body.availableLocation);
  const comparableGroup = sanitizeString(body.comparableGroup).toLowerCase();
  const certificationNumber = sanitizeString(body.certificationNumber);
  const certificationBody = sanitizeString(body.certificationBody);

  if (!name || !description || !category || !subCategory || !brand || !manufacturer || !unit) {
    return {
      error:
        'Product name, description, product type, category, brand, manufacturer, and unit are required.',
    };
  }

  if (!Object.keys(PRODUCT_CATEGORIES).includes(category)) {
    return { error: 'Product type must be either Seeds or Fertilizers.' };
  }

  if (!PRODUCT_CATEGORIES[category].includes(subCategory)) {
    return {
      error: `Category '${subCategory}' is not valid under '${category}'.`,
    };
  }

  if (!PRODUCT_UNITS.includes(unit)) {
    return { error: `Unit must be one of: ${PRODUCT_UNITS.join(', ')}.` };
  }

  const price = Number(body.price);
  if (Number.isNaN(price) || price <= 0) {
    return { error: 'Product price must be greater than zero.' };
  }

  let discountPrice = null;
  if (
    body.discountPrice !== undefined &&
    body.discountPrice !== null &&
    String(body.discountPrice).trim() !== ''
  ) {
    discountPrice = Number(body.discountPrice);
    if (Number.isNaN(discountPrice) || discountPrice < 0) {
      return { error: 'Discount price must be a non-negative number.' };
    }
    if (discountPrice >= price) {
      return { error: 'Discount price must be lower than the regular price.' };
    }
  }

  const packageSize = Number(body.packageSize);
  if (Number.isNaN(packageSize) || packageSize <= 0) {
    return { error: 'Package size must be greater than zero.' };
  }

  const stockQuantity = Number(body.stockQuantity);
  if (
    Number.isNaN(stockQuantity) ||
    !Number.isInteger(stockQuantity) ||
    stockQuantity < 0
  ) {
    return { error: 'Available quantity must be a whole non-negative number.' };
  }

  const mfgResult = parseOptionalDate(body.manufacturingDate, 'Manufacturing date');
  if (mfgResult.error) return { error: mfgResult.error };

  const expResult = parseOptionalDate(body.expiryDate, 'Expiry date');
  if (expResult.error) return { error: expResult.error };

  if (mfgResult.date && expResult.date && expResult.date <= mfgResult.date) {
    return { error: 'Expiry date must be after the manufacturing date.' };
  }

  const specResult = parseSpecifications(body.specifications);
  if (specResult.error) return { error: specResult.error };

  const suitableCrops = parseJsonOrCsvList(body.suitableCrops);
  const safeExistingImages = existingImageUrls.filter(
    (img) => typeof img === 'string' && img.startsWith('/uploads/products/')
  );
  const images = [...safeExistingImages, ...uploadedImageUrls].slice(0, 5);

  return {
    data: {
      name,
      comparableGroup,
      description,
      category,
      subCategory,
      brand,
      manufacturer,
      price,
      discountPrice,
      packageSize,
      unit,
      stockQuantity,
      images,
      manufacturingDate: mfgResult.date,
      expiryDate: expResult.date,
      certificationNumber,
      certificationBody,
      usageInstructions,
      suitableCrops,
      availableLocation,
      specifications: specResult.specifications,
    },
  };
};

const normalizeForCompare = (val) => {
  if (val instanceof Date) return val.toISOString();
  if (val === null || val === undefined) return '';
  if (Array.isArray(val) || typeof val === 'object') return JSON.stringify(val);
  return String(val);
};

const hasMaterialChanges = (existingProduct, nextData) => {
  const materialFields = [
    'name',
    'comparableGroup',
    'description',
    'category',
    'subCategory',
    'brand',
    'manufacturer',
    'price',
    'discountPrice',
    'packageSize',
    'unit',
    'manufacturingDate',
    'expiryDate',
    'certificationNumber',
    'certificationBody',
    'usageInstructions',
    'suitableCrops',
    'specifications',
    'images',
  ];

  return materialFields.some(
    (field) =>
      normalizeForCompare(existingProduct[field]) !==
      normalizeForCompare(nextData[field])
  );
};

/**
 * @desc    Get authenticated supplier's dashboard statistics and recent products
 * @route   GET /api/supplier/dashboard
 * @access  Private (Supplier)
 */
export const getSupplierDashboard = async (req, res, next) => {
  try {
    const supplierId = req.user._id;
    const baseFilter = { supplier: supplierId };

    const [
      totalProducts,
      approvedProducts,
      pendingProducts,
      rejectedProducts,
      outOfStockProducts,
      lowStockProducts,
      stockAgg,
      recentProducts,
      activityProducts,
    ] = await Promise.all([
      Product.countDocuments(baseFilter),
      Product.countDocuments({ ...baseFilter, verificationStatus: 'approved' }),
      Product.countDocuments({ ...baseFilter, verificationStatus: 'pending' }),
      Product.countDocuments({ ...baseFilter, verificationStatus: 'rejected' }),
      Product.countDocuments({ ...baseFilter, stockQuantity: 0 }),
      Product.countDocuments({
        ...baseFilter,
        stockQuantity: { $gt: 0, $lte: LOW_STOCK_THRESHOLD },
      }),
      Product.aggregate([
        { $match: baseFilter },
        { $group: { _id: null, totalStock: { $sum: '$stockQuantity' } } },
      ]),
      Product.find(baseFilter).sort({ createdAt: -1 }).limit(5),
      Product.find(baseFilter)
        .select('name verificationStatus auditTrail updatedAt')
        .sort({ updatedAt: -1 })
        .limit(8),
    ]);

    const totalStock = stockAgg?.[0]?.totalStock || 0;
    const recentActivity = activityProducts
      .flatMap((prod) =>
        (prod.auditTrail || []).map((entry) => ({
          productId: prod._id,
          productName: prod.name,
          action: entry.action,
          note: entry.note,
          newStatus: entry.newStatus,
          timestamp: entry.timestamp || prod.updatedAt,
        }))
      )
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);

    return res.status(200).json({
      success: true,
      accountApprovalStatus:
        req.user.supplierDetails?.approvalStatus || 'pending',
      stats: {
        totalProducts,
        approvedProducts,
        pendingProducts,
        rejectedProducts,
        outOfStockProducts,
        lowStockProducts,
        totalStock,
      },
      recentProducts,
      recentActivity,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get products belonging exclusively to the authenticated supplier
 * @route   GET /api/supplier/products
 * @access  Private (Supplier)
 */
export const getMyProducts = async (req, res, next) => {
  try {
    const query = { supplier: req.user._id };
    const { category, verificationStatus, q } = req.query;

    if (category && Object.keys(PRODUCT_CATEGORIES).includes(category)) {
      query.category = category;
    }

    if (
      verificationStatus &&
      ['pending', 'approved', 'rejected'].includes(verificationStatus)
    ) {
      query.verificationStatus = verificationStatus;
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
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;
    const sortKey = SUPPLIER_SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
    const sortOrder = SUPPLIER_SORT_OPTIONS[sortKey];

    const [products, total] = await Promise.all([
      Product.find(query).sort(sortOrder).skip(skip).limit(limit),
      Product.countDocuments(query),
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
 * @desc    Get a single product owned by the authenticated supplier
 * @route   GET /api/supplier/products/:id
 * @access  Private (Supplier)
 */
export const getMyProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const product = await Product.findById(id).populate(
      'auditTrail.actor',
      'fullName role'
    );
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    if (product.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own products.',
      });
    }

    return res.status(200).json({ success: true, product });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Create a new supplier product (always enters as pending & unpublished)
 * @route   POST /api/supplier/products
 * @access  Private (Approved Supplier only)
 */
export const createSupplierProduct = async (req, res, next) => {
  const uploadedUrls = (req.files || []).map(
    (file) => `/uploads/products/${file.filename}`
  );

  try {
    const { data, error } = buildValidatedProductData(req.body, uploadedUrls);
    if (error) {
      await deleteProductImageFiles(uploadedUrls);
      return res.status(400).json({ success: false, message: error });
    }

    const product = await Product.create({
      ...data,
      supplier: req.user._id,
      verificationStatus: 'pending',
      isPublished: false,
      approvalInfo: {},
      auditTrail: [
        {
          action: 'submitted',
          actor: req.user._id,
          actorRole: 'supplier',
          previousStatus: '',
          newStatus: 'pending',
          note: 'Product submitted for administrator approval.',
        },
      ],
    });

    return res.status(201).json({
      success: true,
      message:
        'Product submitted successfully and is pending administrator approval.',
      product,
    });
  } catch (err) {
    await deleteProductImageFiles(uploadedUrls);
    return next(err);
  }
};

/**
 * @desc    Update an existing supplier product with ownership check and re-review logic
 * @route   PUT /api/supplier/products/:id
 * @access  Private (Approved Supplier only)
 */
export const updateSupplierProduct = async (req, res, next) => {
  const uploadedUrls = (req.files || []).map(
    (file) => `/uploads/products/${file.filename}`
  );

  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      await deleteProductImageFiles(uploadedUrls);
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const product = await Product.findById(id);
    if (!product) {
      await deleteProductImageFiles(uploadedUrls);
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    if (product.supplier.toString() !== req.user._id.toString()) {
      await deleteProductImageFiles(uploadedUrls);
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot edit another supplier’s product.',
      });
    }

    const requestedExistingImages =
      req.body.existingImages !== undefined
        ? parseJsonOrCsvList(req.body.existingImages)
        : product.images;

    // Only keep existing images that actually belong to this product
    const validKeptImages = requestedExistingImages.filter((img) =>
      product.images.includes(img)
    );

    const { data, error } = buildValidatedProductData(
      req.body,
      uploadedUrls,
      validKeptImages
    );
    if (error) {
      await deleteProductImageFiles(uploadedUrls);
      return res.status(400).json({ success: false, message: error });
    }

    const previousImages = [...product.images];
    const materialChanged = hasMaterialChanges(product, data);
    const previousStatus = product.verificationStatus;

    Object.assign(product, data);

    let reapprovalTriggered = false;
    if (materialChanged && previousStatus !== 'pending') {
      reapprovalTriggered = true;
      product.verificationStatus = 'pending';
      product.isPublished = false;
      product.approvalInfo = {
        approvedBy: null,
        approvedAt: null,
        certificationNumber: '',
        certificationBody: '',
        remarks: '',
      };
      product.auditTrail.push({
        action: 'edited_reapproval_required',
        actor: req.user._id,
        actorRole: 'supplier',
        previousStatus,
        newStatus: 'pending',
        note: 'Material product fields updated; product reset to pending review.',
      });
    } else {
      product.auditTrail.push({
        action: 'updated_minor',
        actor: req.user._id,
        actorRole: 'supplier',
        previousStatus,
        newStatus: product.verificationStatus,
        note: materialChanged
          ? 'Pending product details updated.'
          : 'Stock quantity or availability location updated.',
      });
    }

    await product.save();

    // Remove images that were detached during this update
    const removedImages = previousImages.filter(
      (img) => !product.images.includes(img)
    );
    await deleteProductImageFiles(removedImages);

    return res.status(200).json({
      success: true,
      reapprovalTriggered,
      message: reapprovalTriggered
        ? 'Product updated and sent back for administrator re-approval.'
        : 'Product updated successfully.',
      product,
    });
  } catch (err) {
    await deleteProductImageFiles(uploadedUrls);
    return next(err);
  }
};

/**
 * @desc    Delete a supplier-owned product and clean up its uploaded images
 * @route   DELETE /api/supplier/products/:id
 * @access  Private (Approved Supplier only)
 */
export const deleteSupplierProduct = async (req, res, next) => {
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

    if (product.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot delete another supplier’s product.',
      });
    }

    const imagesToRemove = [...(product.images || [])];
    await product.deleteOne();
    await deleteProductImageFiles(imagesToRemove);

    return res.status(200).json({
      success: true,
      message: 'Product deleted successfully.',
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Update only the stock quantity of a supplier-owned product
 * @route   PATCH /api/supplier/products/:id/stock
 * @access  Private (Approved Supplier only)
 */
export const updateSupplierProductStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid product ID format.' });
    }

    const rawQty = req.body.stockQuantity;
    const stockQuantity = Number(rawQty);
    if (
      rawQty === undefined ||
      rawQty === null ||
      String(rawQty).trim() === '' ||
      Number.isNaN(stockQuantity) ||
      !Number.isInteger(stockQuantity) ||
      stockQuantity < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Stock quantity must be a whole non-negative number.',
      });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: 'Product not found.' });
    }

    if (product.supplier.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You cannot update stock for another supplier’s product.',
      });
    }

    const previousQty = product.stockQuantity;
    product.stockQuantity = stockQuantity;
    product.auditTrail.push({
      action: 'stock_updated',
      actor: req.user._id,
      actorRole: 'supplier',
      previousStatus: product.verificationStatus,
      newStatus: product.verificationStatus,
      note: `Stock quantity updated from ${previousQty} to ${stockQuantity}.`,
    });

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Stock quantity updated successfully.',
      product,
    });
  } catch (err) {
    return next(err);
  }
};

const formatSupplierProfile = (userDoc) => {
  const sanitized = sanitizeUser(userDoc);
  if (sanitized.supplierDetails?.licenseDocument) {
    const { originalName, mimeType, size } =
      sanitized.supplierDetails.licenseDocument;
    sanitized.supplierDetails.licenseDocument = {
      originalName: originalName || '',
      mimeType: mimeType || '',
      size: size || 0,
    };
  }
  return sanitized;
};

/**
 * @desc    Get authenticated supplier's profile information
 * @route   GET /api/supplier/profile
 * @access  Private (Supplier)
 */
export const getSupplierProfile = async (req, res, next) => {
  try {
    const supplier = await User.findById(req.user._id);
    if (!supplier) {
      return res
        .status(404)
        .json({ success: false, message: 'Supplier account not found.' });
    }

    return res.status(200).json({
      success: true,
      user: formatSupplierProfile(supplier),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Update permitted supplier profile information (cannot alter role or approvalStatus)
 * @route   PUT /api/supplier/profile
 * @access  Private (Supplier)
 */
export const updateSupplierProfile = async (req, res, next) => {
  try {
    const supplier = await User.findById(req.user._id);
    if (!supplier) {
      return res
        .status(404)
        .json({ success: false, message: 'Supplier account not found.' });
    }

    const fullName = sanitizeString(req.body.fullName);
    const mobileNumber = normalizeMobileNumber(req.body.mobileNumber);
    const state = sanitizeString(req.body.state);
    const district = sanitizeString(req.body.district);
    const address = sanitizeString(req.body.address);
    const businessName = sanitizeString(
      req.body.businessName ?? req.body.supplierDetails?.businessName
    );
    const gstNumber = sanitizeString(
      req.body.gstNumber ?? req.body.supplierDetails?.gstNumber
    ).toUpperCase();
    const businessRegistrationDetails = sanitizeString(
      req.body.businessRegistrationDetails ??
        req.body.supplierDetails?.businessRegistrationDetails
    );

    if (!fullName || fullName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Supplier full name must be at least 2 characters.',
      });
    }

    if (!businessName) {
      return res.status(400).json({
        success: false,
        message: 'Business name is required.',
      });
    }

    if (!isValidMobileNumber(mobileNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number.',
      });
    }

    if (!state || !district) {
      return res.status(400).json({
        success: false,
        message: 'State and district are required.',
      });
    }

    if (!isValidGstNumber(gstNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 15-character GSTIN or leave it blank.',
      });
    }

    const duplicateMobile = await User.findOne({
      mobileNumber,
      _id: { $ne: supplier._id },
    });
    if (duplicateMobile) {
      return res.status(409).json({
        success: false,
        message: 'Another account is already registered with this mobile number.',
      });
    }

    supplier.fullName = fullName;
    supplier.mobileNumber = mobileNumber;
    supplier.state = state;
    supplier.district = district;
    supplier.address = address;

    if (!supplier.supplierDetails) {
      supplier.supplierDetails = {};
    }
    supplier.supplierDetails.businessName = businessName;
    if (gstNumber !== undefined) {
      supplier.supplierDetails.gstNumber = gstNumber;
    }
    if (businessRegistrationDetails) {
      supplier.supplierDetails.businessRegistrationDetails =
        businessRegistrationDetails;
    }

    await supplier.save();

    return res.status(200).json({
      success: true,
      message: 'Supplier profile updated successfully.',
      user: formatSupplierProfile(supplier),
    });
  } catch (err) {
    return next(err);
  }
};
