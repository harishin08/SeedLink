export const CATEGORY_TAXONOMY = {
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

/**
 * Formats INR currency cleanly without unnecessary decimal clutter on whole numbers.
 */
export function formatPrice(amount) {
  const num = Number(amount);
  if (Number.isNaN(num)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num);
}

/**
 * Formats ISO dates safely for agricultural batch manufacturing and expiry fields.
 */
export function formatDate(dateString) {
  if (!dateString) return 'Not specified';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return 'Not specified';
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Returns true strictly when the database contains an approved verification status.
 */
export function isProductVerified(product) {
  return product?.verificationStatus === 'approved';
}

/**
 * Extracts public supplier display name safely.
 */
export function getSupplierName(supplier) {
  if (!supplier) return 'Verified Supplier';
  return (
    supplier.supplierDetails?.businessName ||
    supplier.fullName ||
    'SeedLink Supplier'
  );
}

/**
 * Returns the effective selling price (discountPrice when valid and lower than price).
 */
export function getEffectivePrice(product) {
  const price = Number(product?.price || 0);
  const discount =
    product?.discountPrice !== null && product?.discountPrice !== undefined
      ? Number(product.discountPrice)
      : null;

  if (discount !== null && !Number.isNaN(discount) && discount >= 0 && discount < price) {
    return discount;
  }
  return price;
}
