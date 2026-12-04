import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  formatDate,
  formatPrice,
  getSupplierName,
  isProductVerified,
} from '../utils/productHelpers';
import RatingDisplay from './RatingDisplay';

/**
 * Full product details view displaying images, metadata, supplier info,
 * strict verification/certification status, specifications, and reviews.
 */
function ProductDetails({ product }) {
  const images = product.images?.length ? product.images : [];
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const verified = isProductVerified(product);
  const inStock = Number(product.stockQuantity) > 0;
  const supplier = product.supplier || {};
  const approval = product.approvalInfo || {};

  return (
    <div className="space-y-6">
      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/farmer/products"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-green-700 hover:underline"
        >
          &larr; Back to Product Listings
        </Link>

        <Link
          to={`/farmer/compare?productId=${product._id}`}
          className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-50"
        >
          Compare Similar Products
        </Link>
      </div>

      {/* Main Product Card */}
      <section className="grid gap-8 rounded-2xl border border-green-100 bg-white p-6 shadow-xs lg:grid-cols-12">
        {/* Product Image Gallery */}
        <div className="space-y-3 lg:col-span-5">
          <div className="aspect-square w-full overflow-hidden rounded-2xl border border-green-100 bg-gradient-to-br from-green-50 to-emerald-100">
            {images[activeImageIndex] ? (
              <img
                src={images[activeImageIndex]}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-green-700/70">
                <svg
                  className="h-16 w-16"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 21V11m0 0c0-4 3.2-6.8 7-6.3 0 4-3 6.8-7 6.3Zm0 3c0-3.3-2.8-5.7-6-5.2 0 3.4 2.7 5.7 6 5.2Z"
                  />
                </svg>
                <span className="mt-2 text-sm font-medium">
                  {product.subCategory}
                </span>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`aspect-square overflow-hidden rounded-xl border-2 cursor-pointer ${
                    idx === activeImageIndex
                      ? 'border-green-700'
                      : 'border-transparent opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} view ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Core Product Details */}
        <div className="space-y-5 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-800">
                {product.category} &bull; {product.subCategory}
              </span>

              {verified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-green-700 px-3 py-1 text-xs font-semibold text-white">
                  Verified &amp; Approved
                </span>
              ) : (
                <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                  Verification Status: {product.verificationStatus || 'pending'}
                </span>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {product.name}
            </h1>

            <p className="mt-1.5 text-sm text-slate-600">
              Brand: <strong className="text-slate-900">{product.brand}</strong>{' '}
              &bull; Manufacturer:{' '}
              <strong className="text-slate-900">{product.manufacturer}</strong>
            </p>
          </div>

          {/* Price & Stock */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-green-100 bg-green-50/50 p-4">
            <div>
              <p className="text-2xl font-extrabold text-slate-900">
                {formatPrice(product.price)}{' '}
                <span className="text-sm font-medium text-slate-600">
                  / {product.packageSize} {product.unit}
                </span>
              </p>
              {product.unitPricing?.comparableByUnit &&
                product.unitPricing?.pricePerCommonUnit && (
                  <p className="mt-0.5 text-xs font-medium text-green-800">
                    Unit Rate: {formatPrice(product.unitPricing.pricePerCommonUnit)}{' '}
                    per {product.unitPricing.commonUnit}
                  </p>
                )}
            </div>

            <span
              className={`rounded-full px-3 py-1 text-xs font-bold ${
                inStock
                  ? 'bg-green-100 text-green-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {inStock
                ? `In Stock (${product.stockQuantity} available)`
                : 'Currently Out of Stock'}
            </span>
          </div>

          {/* Description & Usage */}
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-700">
              Product Description
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {product.description}
            </p>
          </div>

          {(product.usageInstructions ||
            product.suitableCrops?.length > 0 ||
            product.availableLocation) && (
            <div className="grid gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-xs">
              {product.suitableCrops?.length > 0 && (
                <p>
                  <strong className="text-slate-800">Suitable Crops:</strong>{' '}
                  <span className="text-slate-600">
                    {product.suitableCrops.join(', ')}
                  </span>
                </p>
              )}
              {product.availableLocation && (
                <p>
                  <strong className="text-slate-800">Available Location:</strong>{' '}
                  <span className="text-slate-600">
                    {product.availableLocation}
                  </span>
                </p>
              )}
              {product.usageInstructions && (
                <p>
                  <strong className="text-slate-800">Usage Instructions:</strong>{' '}
                  <span className="text-slate-600">
                    {product.usageInstructions}
                  </span>
                </p>
              )}
            </div>
          )}

          {/* Dates & Batch Info */}
          <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">
                Package Size
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {product.packageSize} {product.unit}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">
                Manufacturing Date
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {formatDate(product.manufacturingDate)}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">
                Expiry Date
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {product.expiryDate
                  ? formatDate(product.expiryDate)
                  : 'Not applicable'}
              </dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-xs font-medium text-slate-500">
                Stock Availability
              </dt>
              <dd className="mt-0.5 font-semibold text-slate-900">
                {inStock ? `${product.stockQuantity} units` : 'Out of Stock'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Supplier Info, Verification & Specifications */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Supplier Details */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Supplier &amp; Verification Information
          </h2>

          <dl className="mt-4 divide-y divide-slate-100 text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="font-medium text-slate-500">Supplier Name</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {getSupplierName(supplier)}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="font-medium text-slate-500">Location</dt>
              <dd className="font-semibold text-slate-900 text-right">
                {[supplier.district, supplier.state].filter(Boolean).join(', ') ||
                  'Not specified'}
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="font-medium text-slate-500">Verification Status</dt>
              <dd className="font-semibold text-right">
                {verified ? (
                  <span className="text-green-700">Approved &amp; Verified</span>
                ) : (
                  <span className="text-amber-700">
                    {product.verificationStatus || 'Pending'}
                  </span>
                )}
              </dd>
            </div>

            {verified && (
              <>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">
                    Certification Number
                  </dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {approval.certificationNumber || 'Recorded on approval'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">
                    Certification Authority
                  </dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {approval.certificationBody || 'SeedLink Verification Team'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">Approved Date</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {formatDate(approval.approvedAt)}
                  </dd>
                </div>
              </>
            )}
          </dl>
        </section>

        {/* Product Specifications */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Product Specifications
          </h2>

          {product.specifications?.length ? (
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {product.specifications.map((spec, idx) => (
                <div
                  key={`${spec.label}-${idx}`}
                  className="flex justify-between gap-4 py-2.5"
                >
                  <dt className="font-medium text-slate-500">{spec.label}</dt>
                  <dd className="font-semibold text-slate-900 text-right">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">
              No additional technical specifications listed for this item.
            </p>
          )}
        </section>
      </div>

      {/* Reviews Display */}
      <RatingDisplay
        reviewSummary={product.reviewSummary}
        reviews={product.reviews}
      />
    </div>
  );
}

export default ProductDetails;
