import { Link } from 'react-router-dom';
import {
  formatPrice,
  getSupplierName,
  isProductVerified,
} from '../utils/productHelpers';

/**
 * Marketplace product card showing image, verification badge, price, unit, supplier, and actions.
 */
function ProductCard({ product }) {
  const verified = isProductVerified(product);
  const inStock = Number(product.stockQuantity) > 0;
  const primaryImage = product.images?.[0];
  const supplierName = getSupplierName(product.supplier);

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-green-100 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-green-300 hover:shadow-md">
      {/* Product image or clean agricultural placeholder */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-green-50 to-emerald-100">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center text-green-700/70">
            <svg
              className="h-12 w-12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="1.6"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21V11m0 0c0-4 3.2-6.8 7-6.3 0 4-3 6.8-7 6.3Zm0 3c0-3.3-2.8-5.7-6-5.2 0 3.4 2.7 5.7 6 5.2Z"
              />
            </svg>
            <span className="mt-1 text-xs font-medium text-green-800/70">
              {product.subCategory}
            </span>
          </div>
        )}

        {/* Category pill */}
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-xs">
          {product.subCategory || product.category}
        </span>

        {/* Verification badge strictly when approved */}
        {verified && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-green-700 px-2.5 py-1 text-[11px] font-semibold text-white shadow-xs">
            <svg
              className="h-3.5 w-3.5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth="2.4"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
            Verified
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-green-700">
            {product.brand}
          </p>
          <h3 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">
            {product.name}
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Supplier: <span className="font-medium text-slate-700">{supplierName}</span>
          </p>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-lg font-extrabold text-slate-900">
                {formatPrice(product.price)}
              </span>
              <span className="ml-1 text-xs font-medium text-slate-500">
                / {product.packageSize} {product.unit}
              </span>
            </div>

            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                inStock
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {inStock ? `In Stock (${product.stockQuantity})` : 'Out of Stock'}
            </span>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <Link
              to={`/farmer/products/${product._id}`}
              className="flex-1 rounded-xl bg-green-700 px-3 py-2 text-center text-xs font-semibold text-white transition hover:bg-green-800"
            >
              View Details
            </Link>
            <Link
              to={`/farmer/compare?productId=${product._id}`}
              className="rounded-xl border border-green-200 bg-green-50/70 px-3 py-2 text-xs font-semibold text-green-800 transition hover:bg-green-100"
            >
              Compare
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
