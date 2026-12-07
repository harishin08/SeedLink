import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  formatDate,
  formatPrice,
  getEffectivePrice,
  getSupplierName,
  isProductVerified,
} from '../utils/productHelpers';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import RatingDisplay from './RatingDisplay';
import { PageVoiceBanner } from './TeluguVoiceButton';

/**
 * Full product details view displaying images, metadata, supplier info,
 * strict verification/certification status, specifications, and reviews.
 */
function ProductDetails({ product }) {
  const { user } = useAuth();
  const { addItem, getProductCartQuantity, mutatingProductId } = useCart();

  const images = product.images?.length ? product.images : [];
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [cartFeedback, setCartFeedback] = useState(null);

  const verified = isProductVerified(product);
  const stockQty = Number(product.stockQuantity) || 0;
  const inStock = stockQty > 0;
  const supplier = product.supplier || {};
  const approval = product.approvalInfo || {};
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < Number(product.price);
  const inCartQty = getProductCartQuantity(product._id);
  const remainingAddable = Math.max(0, stockQty - inCartQty);
  const isSeed = product.category === 'Seeds';
  const fallbackVisual = isSeed
    ? FARMER_VISUALS.buySeeds
    : FARMER_VISUALS.buyFertilizers;
  const canPurchase =
    user?.role === 'farmer' &&
    verified &&
    product.isPublished !== false &&
    inStock;
  const isAdding = mutatingProductId === product._id;

  const productVoiceText = `${product.name}. ధర ${effectivePrice} రూపాయలు. ప్యాక్ పరిమాణం ${product.packageSize} ${product.unit}. అమ్మేవారు ${getSupplierName(
    supplier
  )}. ${
    inStock
      ? `${stockQty} యూనిట్లు అందుబాటులో ఉన్నాయి. కొనడానికి సంచిలో వేయండి బటన్ నొక్కండి.`
      : 'ప్రస్తుతం ఈ సరుకు స్టాక్ లో లేదు.'
  }`;

  const handleAddToCart = async () => {
    setCartFeedback(null);
    const safeQty = Math.min(Math.max(1, Number(qty) || 1), remainingAddable || 1);
    try {
      await addItem(product._id, safeQty);
      setCartFeedback({
        type: 'success',
        text: `Added ${safeQty} unit(s) to your cart.`,
      });
      setQty(1);
    } catch (err) {
      setCartFeedback({
        type: 'error',
        text: err.message || 'Could not add product to cart.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageVoiceBanner
        speechId={`prod-detail-${product._id}`}
        titleTe="ఈ సరుకు పూర్తి వివరాలు తెలుగులో వినండి"
        titleEn="Listen to Product Details in Telugu"
        voiceText={productVoiceText}
      />

      {/* Back navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/farmer/products"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-green-200 bg-white px-4 py-2 text-sm font-bold text-green-800 hover:bg-green-50"
        >
          &larr; సరుకుల జాబితాకు • Back to Products
        </Link>

        <Link
          to={`/farmer/compare?productId=${product._id}`}
          className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-bold text-green-800 transition hover:bg-green-50"
        >
          ధరలు పోల్చండి • Compare Similar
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
              <img
                src={fallbackVisual.src}
                alt={product.name || fallbackVisual.alt}
                className="h-full w-full object-cover"
              />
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
                {formatPrice(effectivePrice)}{' '}
                {hasDiscount && (
                  <span className="ml-1 text-base font-medium text-slate-400 line-through">
                    {formatPrice(product.price)}
                  </span>
                )}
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

          {user?.role === 'farmer' && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    disabled={!canPurchase || remainingAddable <= 0 || qty <= 1}
                    onClick={() => setQty((prev) => Math.max(1, prev - 1))}
                    aria-label="Decrease quantity"
                    className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={Math.max(1, remainingAddable)}
                    value={qty}
                    disabled={!canPurchase || remainingAddable <= 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      if (Number.isNaN(val)) {
                        setQty(1);
                      } else {
                        setQty(Math.min(Math.max(1, val), Math.max(1, remainingAddable)));
                      }
                    }}
                    aria-label="Purchase quantity"
                    className="w-14 bg-transparent py-2 text-center text-sm font-bold text-slate-900 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={
                      !canPurchase || remainingAddable <= 0 || qty >= remainingAddable
                    }
                    onClick={() =>
                      setQty((prev) => Math.min(remainingAddable, prev + 1))
                    }
                    aria-label="Increase quantity"
                    className="px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!canPurchase || remainingAddable <= 0 || isAdding}
                  onClick={handleAddToCart}
                  className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 cursor-pointer"
                >
                  <img
                    src={FARMER_VISUALS.myCart.src}
                    alt={FARMER_VISUALS.myCart.alt}
                    className="h-6 w-8 rounded object-cover border border-white/60"
                  />
                  <span>
                    {!inStock
                      ? 'సరుకు అయిపోయింది • Out of Stock'
                      : !verified || product.isPublished === false
                      ? 'అందుబాటులో లేదు • Not Available'
                      : remainingAddable <= 0
                      ? `సంచిలో గరిష్టంగా ఉంది (${inCartQty})`
                      : isAdding
                      ? 'సంచిలో వేస్తున్నాము... Adding...'
                      : 'సంచిలో వేయండి • Add to Cart'}
                  </span>
                </button>

                {inCartQty > 0 && (
                  <Link
                    to="/farmer/cart"
                    className="inline-flex min-h-[48px] items-center rounded-xl border-2 border-green-700 bg-green-50 px-4 py-2.5 text-xs font-extrabold text-green-900 hover:bg-green-100"
                  >
                    సంచి చూడండి • View Cart ({inCartQty})
                  </Link>
                )}
              </div>

              {cartFeedback && (
                <p
                  className={`mt-2 text-xs font-semibold ${
                    cartFeedback.type === 'error'
                      ? 'text-red-600'
                      : 'text-green-700'
                  }`}
                >
                  {cartFeedback.text}
                </p>
              )}
            </div>
          )}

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
