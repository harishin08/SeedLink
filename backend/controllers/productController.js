import mongoose from 'mongoose';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import { getEffectiveUnitPrice } from '../utils/orderUtils.js';

const SUPPLIER_PUBLIC_FIELDS = 'supplierDetails.businessName state district';

/**
 * Strips internal approval metadata and reviewer user IDs from farmer-facing responses.
 */
const sanitizeProductForRole = (productDoc, role) => {
  const obj =
    typeof productDoc?.toObject === 'function'
      ? productDoc.toObject()
      : { ...productDoc };

  if (role !== 'admin') {
    delete obj.auditTrail;
    if (obj.approvalInfo) {
      obj.approvalInfo = {
        approvedAt: obj.approvalInfo.approvedAt || null,
        certificationNumber: obj.approvalInfo.certificationNumber || '',
        certificationBody: obj.approvalInfo.certificationBody || '',
      };
    }
    if (Array.isArray(obj.reviews)) {
      obj.reviews = obj.reviews.map(
        ({ _id, reviewerName, rating, comment, createdAt }) => ({
          _id,
          reviewerName,
          rating,
          comment,
          createdAt,
        })
      );
    }
  }

  return obj;
};

const SORT_OPTIONS = {
  price_asc: { price: 1, createdAt: -1 },
  price_desc: { price: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  name_asc: { name: 1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Returns the base visibility filter ensuring farmers only see published & approved products.
 */
const getRoleVisibilityFilter = (user) => {
  if (user?.role === 'admin') {
    return {};
  }
  return {
    isPublished: true,
    verificationStatus: 'approved',
  };
};

/**
 * Normalizes package size to a common base unit (kg or L) for accurate price comparison.
 */
const computeUnitComparison = (product) => {
  const size = Number(product.packageSize);
  const price = getEffectiveUnitPrice(product);
  if (!size || size <= 0 || Number.isNaN(price)) {
    return {
      comparableByUnit: false,
      unitFamily: product.unit,
      commonUnit: product.unit,
      pricePerCommonUnit: null,
    };
  }

  if (product.unit === 'kg') {
    return {
      comparableByUnit: true,
      unitFamily: 'weight',
      commonUnit: 'kg',
      pricePerCommonUnit: Number((price / size).toFixed(2)),
    };
  }

  if (product.unit === 'g') {
    const kgAmount = size / 1000;
    return {
      comparableByUnit: true,
      unitFamily: 'weight',
      commonUnit: 'kg',
      pricePerCommonUnit: Number((price / kgAmount).toFixed(2)),
    };
  }

  if (product.unit === 'L') {
    return {
      comparableByUnit: true,
      unitFamily: 'volume',
      commonUnit: 'L',
      pricePerCommonUnit: Number((price / size).toFixed(2)),
    };
  }

  if (product.unit === 'mL') {
    const literAmount = size / 1000;
    return {
      comparableByUnit: true,
      unitFamily: 'volume',
      commonUnit: 'L',
      pricePerCommonUnit: Number((price / literAmount).toFixed(2)),
    };
  }

  return {
    comparableByUnit: true,
    unitFamily: `${product.unit}:${size}`,
    commonUnit: `${size} ${product.unit}`,
    pricePerCommonUnit: Number(price.toFixed(2)),
  };
};

/**
 * Computes real rating statistics from stored product reviews (no fabricated reviews).
 */
const buildReviewSummary = (reviews = []) => {
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  if (!reviews.length) {
    return {
      averageRating: 0,
      totalReviews: 0,
      distribution,
    };
  }

  let sum = 0;
  for (const r of reviews) {
    const score = Math.min(5, Math.max(1, Math.round(Number(r.rating) || 0)));
    sum += Number(r.rating) || 0;
    distribution[score] = (distribution[score] || 0) + 1;
  }

  return {
    averageRating: Number((sum / reviews.length).toFixed(1)),
    totalReviews: reviews.length,
    distribution,
  };
};

/**
 * Builds MongoDB filter query from search/filter parameters with input validation.
 */
const buildProductFilterQuery = (req) => {
  const baseFilter = getRoleVisibilityFilter(req.user);
  const query = { ...baseFilter };
  const {
    category,
    subCategory,
    brand,
    minPrice,
    maxPrice,
    inStock,
    verificationStatus,
    q,
  } = req.query;

  if (category && Object.keys(PRODUCT_CATEGORIES).includes(category)) {
    query.category = category;
  }

  if (subCategory && typeof subCategory === 'string') {
    query.subCategory = subCategory.trim();
  }

  if (brand && typeof brand === 'string' && brand.trim()) {
    const brands = brand
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length === 1) {
      query.brand = new RegExp(`^${escapeRegex(brands[0])}$`, 'i');
    } else if (brands.length > 1) {
      query.brand = {
        $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')),
      };
    }
  }

  if (minPrice !== undefined && minPrice !== '') {
    const parsedMin = Number(minPrice);
    if (Number.isNaN(parsedMin) || parsedMin < 0) {
      return { error: 'Minimum price must be a valid non-negative number.' };
    }
    query.price = { ...(query.price || {}), $gte: parsedMin };
  }

  if (maxPrice !== undefined && maxPrice !== '') {
    const parsedMax = Number(maxPrice);
    if (Number.isNaN(parsedMax) || parsedMax < 0) {
      return { error: 'Maximum price must be a valid non-negative number.' };
    }
    query.price = { ...(query.price || {}), $lte: parsedMax };
  }

  if (
    query.price?.$gte !== undefined &&
    query.price?.$lte !== undefined &&
    query.price.$gte > query.price.$lte
  ) {
    return { error: 'Minimum price cannot be greater than maximum price.' };
  }

  if (inStock === 'true') {
    query.stockQuantity = { $gt: 0 };
  } else if (inStock === 'false') {
    query.stockQuantity = 0;
  }

  // Enforce strict farmer visibility while supporting verificationStatus filter
  if (verificationStatus && typeof verificationStatus === 'string') {
    const normalized = verificationStatus.toLowerCase();
    if (req.user?.role === 'admin') {
      if (['pending', 'approved', 'rejected'].includes(normalized)) {
        query.verificationStatus = normalized;
      }
    } else if (normalized === 'verified' || normalized === 'approved') {
      query.verificationStatus = 'approved';
    } else if (
      normalized === 'pending' ||
      normalized === 'rejected' ||
      normalized === 'unverified'
    ) {
      query.verificationStatus = '__none__';
    }
  }

  if (q && typeof q === 'string' && q.trim()) {
    const regex = new RegExp(escapeRegex(q.trim()), 'i');
    query.$or = [
      { name: regex },
      { brand: regex },
      { category: regex },
      { subCategory: regex },
      { manufacturer: regex },
    ];
  }

  return { query };
};

/**
 * @desc    Get paginated, filtered, and sorted agricultural products
 * @route   GET /api/products
 * @access  Private (Farmer, Admin)
 */
export const getProducts = async (req, res, next) => {
  try {
    const { query, error } = buildProductFilterQuery(req);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const skip = (page - 1) * limit;
    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';
    const sortOrder = SORT_OPTIONS[sortKey];

    let findQuery = Product.find(query)
      .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
      .sort(sortOrder)
      .skip(skip)
      .limit(limit);

    if (sortKey === 'name_asc') {
      findQuery = findQuery.collation({ locale: 'en', strength: 2 });
    }

    const [products, total] = await Promise.all([
      findQuery,
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      products: products.map((p) => sanitizeProductForRole(p, req.user?.role)),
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
 * @desc    Get featured, recent, and verified products + real totals for Farmer Dashboard
 * @route   GET /api/products/featured
 * @access  Private (Farmer, Admin)
 */
export const getFeaturedProducts = async (req, res, next) => {
  try {
    const baseFilter = getRoleVisibilityFilter(req.user);

    const [
      totalProducts,
      inStockProducts,
      featuredSeeds,
      featuredFertilizers,
      recentProducts,
      verifiedProducts,
    ] = await Promise.all([
      Product.countDocuments(baseFilter),
      Product.countDocuments({ ...baseFilter, stockQuantity: { $gt: 0 } }),
      Product.find({ ...baseFilter, category: 'Seeds' })
        .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(4),
      Product.find({ ...baseFilter, category: 'Fertilizers' })
        .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(4),
      Product.find(baseFilter)
        .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
        .sort({ createdAt: -1 })
        .limit(4),
      Product.find({ ...baseFilter, verificationStatus: 'approved' })
        .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
        .sort({ 'approvalInfo.approvedAt': -1, createdAt: -1 })
        .limit(4),
    ]);

    const role = req.user?.role;
    return res.status(200).json({
      success: true,
      summary: {
        totalProducts,
        inStockProducts,
      },
      featuredSeeds: featuredSeeds.map((p) => sanitizeProductForRole(p, role)),
      featuredFertilizers: featuredFertilizers.map((p) =>
        sanitizeProductForRole(p, role)
      ),
      recentProducts: recentProducts.map((p) => sanitizeProductForRole(p, role)),
      verifiedProducts: verifiedProducts.map((p) => sanitizeProductForRole(p, role)),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get product category taxonomy, real category counts, and available brands
 * @route   GET /api/products/categories
 * @access  Private (Farmer, Admin)
 */
export const getProductCategories = async (req, res, next) => {
  try {
    const baseFilter = getRoleVisibilityFilter(req.user);

    const [categoryCounts, subCategoryCounts, brands] = await Promise.all([
      Product.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Product.aggregate([
        { $match: baseFilter },
        { $group: { _id: '$subCategory', count: { $sum: 1 } } },
      ]),
      Product.distinct('brand', baseFilter),
    ]);

    const categoryCountMap = Object.fromEntries(
      categoryCounts.map((c) => [c._id, c.count])
    );
    const subCategoryCountMap = Object.fromEntries(
      subCategoryCounts.map((s) => [s._id, s.count])
    );

    const taxonomy = Object.entries(PRODUCT_CATEGORIES).map(
      ([categoryName, subList]) => ({
        name: categoryName,
        count: categoryCountMap[categoryName] || 0,
        subCategories: subList.map((subName) => ({
          name: subName,
          count: subCategoryCountMap[subName] || 0,
        })),
      })
    );

    return res.status(200).json({
      success: true,
      categories: taxonomy,
      brands: brands.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Search products on backend by name, brand, category, or manufacturer (supports suggestions)
 * @route   GET /api/products/search
 * @access  Private (Farmer, Admin)
 */
export const searchProducts = async (req, res, next) => {
  try {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const suggestionsOnly = req.query.suggestionsOnly === 'true';

    if (!q) {
      return res.status(200).json({
        success: true,
        query: '',
        suggestions: [],
        products: [],
        pagination: { total: 0, page: 1, limit: 9, totalPages: 1 },
      });
    }

    const { query, error } = buildProductFilterQuery(req);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (suggestionsOnly) {
      const suggestions = await Product.find(query)
        .select('name brand category subCategory price packageSize unit')
        .sort({ isFeatured: -1, createdAt: -1 })
        .limit(6);

      return res.status(200).json({
        success: true,
        query: q,
        suggestions,
      });
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const skip = (page - 1) * limit;
    const sortKey = SORT_OPTIONS[req.query.sort] ? req.query.sort : 'newest';

    let searchQuery = Product.find(query)
      .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
      .sort(SORT_OPTIONS[sortKey])
      .skip(skip)
      .limit(limit);

    if (sortKey === 'name_asc') {
      searchQuery = searchQuery.collation({ locale: 'en', strength: 2 });
    }

    const [products, total] = await Promise.all([
      searchQuery,
      Product.countDocuments(query),
    ]);

    return res.status(200).json({
      success: true,
      query: q,
      products: products.map((p) => sanitizeProductForRole(p, req.user?.role)),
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
 * @desc    Compare equivalent products across suppliers with normalized unit pricing
 * @route   GET /api/products/compare
 * @access  Private (Farmer, Admin)
 */
export const compareProducts = async (req, res, next) => {
  try {
    const baseFilter = getRoleVisibilityFilter(req.user);
    const { productId, subCategory, q } = req.query;

    let referenceProduct = null;
    const candidateQuery = { ...baseFilter };

    if (productId) {
      if (!mongoose.Types.ObjectId.isValid(productId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product ID provided for comparison.',
        });
      }

      referenceProduct = await Product.findOne({
        _id: productId,
        ...baseFilter,
      }).populate('supplier', SUPPLIER_PUBLIC_FIELDS);

      if (!referenceProduct) {
        return res.status(404).json({
          success: false,
          message: 'Reference product not found or unavailable.',
        });
      }

      if (referenceProduct.comparableGroup) {
        candidateQuery.comparableGroup = referenceProduct.comparableGroup;
      } else {
        candidateQuery.category = referenceProduct.category;
        candidateQuery.subCategory = referenceProduct.subCategory;
      }
    } else if (subCategory || q) {
      if (subCategory && typeof subCategory === 'string') {
        candidateQuery.subCategory = subCategory.trim();
      }
      if (q && typeof q === 'string' && q.trim()) {
        const regex = new RegExp(escapeRegex(q.trim()), 'i');
        candidateQuery.$or = [
          { name: regex },
          { brand: regex },
          { comparableGroup: regex },
        ];
      }
    } else {
      const groups = await Product.aggregate([
        { $match: baseFilter },
        {
          $group: {
            _id: {
              category: '$category',
              subCategory: '$subCategory',
              comparableGroup: '$comparableGroup',
            },
            count: { $sum: 1 },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
          },
        },
        { $sort: { count: -1, '_id.subCategory': 1 } },
      ]);

      return res.status(200).json({
        success: true,
        referenceProduct: null,
        comparisons: [],
        lowestPriceProductId: null,
        availableGroups: groups,
      });
    }

    const rawCandidates = await Product.find(candidateQuery)
      .populate('supplier', SUPPLIER_PUBLIC_FIELDS)
      .sort({ price: 1 });

    const refUnitInfo = referenceProduct
      ? computeUnitComparison(referenceProduct)
      : null;

    const filteredCandidates = rawCandidates.filter((item) => {
      if (!refUnitInfo) return true;
      const itemUnitInfo = computeUnitComparison(item);
      return itemUnitInfo.unitFamily === refUnitInfo.unitFamily;
    });

    const enrichedComparisons = filteredCandidates.map((item) => {
      const sanitizedItem = sanitizeProductForRole(item, req.user?.role);
      const unitInfo = computeUnitComparison(sanitizedItem);
      return {
        _id: sanitizedItem._id,
        name: sanitizedItem.name,
        brand: sanitizedItem.brand,
        category: sanitizedItem.category,
        subCategory: sanitizedItem.subCategory,
        comparableGroup: sanitizedItem.comparableGroup,
        price: sanitizedItem.price,
        discountPrice: sanitizedItem.discountPrice ?? null,
        effectivePrice: unitInfo.pricePerCommonUnit !== null
          ? getEffectiveUnitPrice(sanitizedItem)
          : sanitizedItem.price,
        packageSize: sanitizedItem.packageSize,
        unit: sanitizedItem.unit,
        stockQuantity: sanitizedItem.stockQuantity,
        verificationStatus: sanitizedItem.verificationStatus,
        approvalInfo: sanitizedItem.approvalInfo,
        images: sanitizedItem.images,
        supplier: sanitizedItem.supplier,
        ...unitInfo,
      };
    });

    const comparableItems = enrichedComparisons.filter(
      (c) => c.comparableByUnit && c.pricePerCommonUnit !== null
    );

    let lowestPriceProductId = null;
    if (comparableItems.length > 0) {
      const firstFamily = comparableItems[0].unitFamily;
      const uniformItems = comparableItems.filter((c) => c.unitFamily === firstFamily);
      if (uniformItems.length === comparableItems.length) {
        const sortedByUnit = [...uniformItems].sort(
          (a, b) => a.pricePerCommonUnit - b.pricePerCommonUnit
        );
        lowestPriceProductId = sortedByUnit[0]._id.toString();
      }
    }

    return res.status(200).json({
      success: true,
      referenceProduct: referenceProduct
        ? sanitizeProductForRole(referenceProduct, req.user?.role)
        : null,
      comparisons: enrichedComparisons,
      lowestPriceProductId,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * @desc    Get full details for a single published & approved product
 * @route   GET /api/products/:id
 * @access  Private (Farmer, Admin)
 */
export const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const baseFilter = getRoleVisibilityFilter(req.user);
    const productQuery = Product.findOne({ _id: id, ...baseFilter }).populate(
      'supplier',
      SUPPLIER_PUBLIC_FIELDS
    );

    if (req.user?.role === 'admin') {
      productQuery.populate('approvalInfo.approvedBy', 'fullName');
    }

    const product = await productQuery;

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found or is not currently published.',
      });
    }

    const productObj = sanitizeProductForRole(product, req.user?.role);
    productObj.reviewSummary = buildReviewSummary(productObj.reviews);
    productObj.unitPricing = computeUnitComparison(productObj);

    return res.status(200).json({
      success: true,
      product: productObj,
    });
  } catch (err) {
    return next(err);
  }
};
