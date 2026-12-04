import mongoose from 'mongoose';
import Product, { PRODUCT_CATEGORIES, PRODUCT_UNITS } from '../models/Product.js';
import { deleteProductImageFiles } from '../middleware/uploadMiddleware.js';
import { sanitizeString } from '../utils/validationUtils.js';

const LOW_STOCK_THRESHOLD = 10;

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
      recentProducts,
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
      Product.find(baseFilter).sort({ createdAt: -1 }).limit(5),
    ]);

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
      },
      recentProducts,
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

    const [products, total] = await Promise.all([
      Product.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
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
