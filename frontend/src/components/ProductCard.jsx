import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import {
  formatPrice,
  getEffectivePrice,
  getSupplierName,
  isProductVerified,
} from '../utils/productHelpers';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import TeluguVoiceButton from './TeluguVoiceButton';

/**
 * Farmer-friendly marketplace product card with large tap targets, Telugu + English
 * labels, photographic category fallbacks, and Telugu voice summary.
 */
function ProductCard({ product }) {
  const { user } = useAuth();
  const { addItem, getProductCartQuantity, mutatingProductId } = useCart();
  const [feedback, setFeedback] = useState(null);

  const verified = isProductVerified(product);
  const stockQty = Number(product.stockQuantity) || 0;
  const inStock = stockQty > 0;
  const primaryImage = product.images?.[0];
  const supplierName = getSupplierName(product.supplier);
  const effectivePrice = getEffectivePrice(product);
  const hasDiscount = effectivePrice < Number(product.price);
  const inCartQty = getProductCartQuantity(product._id);
  const maxReached = inCartQty >= stockQty;
  const isAdding = mutatingProductId === product._id;

  const isSeed = product.category === 'Seeds';
  const fallbackVisual = isSeed
    ? FARMER_VISUALS.buySeeds
    : FARMER_VISUALS.buyFertilizers;

  const canPurchase =
    user?.role === 'farmer' &&
    verified &&
    product.isPublished !== false &&
    inStock;

  const voiceText = `${product.name}. ధర ${effectivePrice} రూపాయలు, ${product.packageSize} ${product.unit}. అమ్మేవారు ${supplierName}. ${
    inStock ? `సరుకు ఉంది, ${stockQty} ప్యాకెట్లు అందుబాటులో ఉన్నాయి.` : 'ప్రస్తుతం సరుకు అయిపోయింది.'
  }`;

  const handleAddToCart = async () => {
    setFeedback(null);
    try {
      await addItem(product._id, 1);
      setFeedback({
        type: 'success',
        text: 'సంచిలో వేయబడింది • Added to Cart',
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to add item.' });
    }
  };

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border-2 border-green-100 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-green-400 hover:shadow-md">
      {/* Product image or realistic agricultural category photograph */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
        {primaryImage ? (
          <img
            src={primaryImage}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <img
            src={fallbackVisual.src}
            alt={product.name || fallbackVisual.alt}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        )}

        {/* Category pill */}
        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-xs">
          <span>{product.subCategory || product.category}</span>
        </span>

        {/* Verification badge strictly when approved */}
        {verified && (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-green-700 px-2.5 py-1 text-[11px] font-extrabold text-white shadow-xs">
            <span>ఆమోదించినది • Verified</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-green-700">
              {product.brand}
            </p>
            <TeluguVoiceButton
              speechId={`prod-card-${product._id}`}
              text={voiceText}
              compact
              label="వినండి"
              stopLabel="ఆపండి"
              className="min-h-[34px] px-2.5 py-1 text-[11px]"
            />
          </div>

          <h3 className="mt-1 line-clamp-2 text-base font-extrabold text-slate-900">
            {product.name}
          </h3>
          <p className="mt-1 text-xs font-medium text-slate-600">
            అమ్మేవారు • Supplier:{' '}
            <span className="font-bold text-slate-900">{supplierName}</span>
          </p>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <span className="text-xl font-extrabold text-slate-900">
                {formatPrice(effectivePrice)}
              </span>
              {hasDiscount && (
                <span className="ml-1.5 text-xs text-slate-400 line-through">
                  {formatPrice(product.price)}
                </span>
              )}
              <span className="ml-1 text-xs font-semibold text-slate-600">
                / {product.packageSize} {product.unit}
              </span>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${
                inStock
                  ? 'bg-green-100 text-green-900'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {inStock
                ? `సరుకు ఉంది (${product.stockQuantity})`
                : 'సరుకు లేదు • Out'}
            </span>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-2">
            <Link
              to={`/farmer/products/${product._id}`}
              className="flex min-h-[44px] items-center justify-center rounded-xl border-2 border-green-700 bg-white px-3 py-2 text-center text-xs font-bold text-green-800 transition hover:bg-green-50"
            >
              వివరాలు • Details
            </Link>
            <Link
              to={`/farmer/compare?productId=${product._id}`}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-900 transition hover:bg-green-100"
            >
              <img
                src={FARMER_VISUALS.comparePrices.src}
                alt={FARMER_VISUALS.comparePrices.alt}
                className="h-5 w-7 rounded object-cover"
              />
              <span>పోల్చండి • Compare</span>
            </Link>
          </div>

          {user?.role === 'farmer' && (
            <div className="mt-2.5">
              <button
                type="button"
                disabled={!canPurchase || maxReached || isAdding}
                onClick={handleAddToCart}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-green-700 px-3 py-2.5 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600 cursor-pointer"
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
                    ? 'అందుబాటులో లేదు • Unavailable'
                    : maxReached
                    ? `సంచిలో గరిష్టంగా ఉంది (${inCartQty})`
                    : isAdding
                    ? 'వేస్తున్నాము... Adding...'
                    : inCartQty > 0
                    ? `మరిన్ని వేయండి • Add More (${inCartQty})`
                    : 'సంచిలో వేయండి • Add to Cart'}
                </span>
              </button>
              {feedback && (
                <p
                  className={`mt-1.5 text-center text-xs font-bold ${
                    feedback.type === 'error' ? 'text-red-700' : 'text-green-800'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
