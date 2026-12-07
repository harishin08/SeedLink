import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { useCart } from '../context/CartContext';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatPrice, getSupplierName } from '../utils/productHelpers';

/**
 * Farmer-friendly Persistent Shopping Cart page (/farmer/cart).
 */
function FarmerCartPage() {
  const navigate = useNavigate();
  const {
    items,
    summary,
    loading,
    mutatingProductId,
    updateQuantity,
    removeItem,
    clearCart,
    refreshCart,
  } = useCart();

  const [notification, setNotification] = useState(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const uniqueSupplierCount = useMemo(() => {
    const ids = new Set(
      items
        .map((item) => item.product?.supplier?._id || item.product?.supplier)
        .filter(Boolean)
    );
    return ids.size;
  }, [items]);

  const handleQuantityChange = async (productId, nextQty) => {
    setNotification(null);
    try {
      await updateQuantity(productId, nextQty);
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to update quantity.',
      });
    }
  };

  const handleRemove = async (productId, name) => {
    setNotification(null);
    try {
      await removeItem(productId);
      setNotification({
        type: 'success',
        text: `${name || 'Product'} సంచి నుండి తీసివేయబడింది • Removed from cart.`,
      });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to remove item.',
      });
    }
  };

  const handleClearCart = async () => {
    setNotification(null);
    try {
      await clearCart();
      setConfirmClearOpen(false);
      setNotification({
        type: 'success',
        text: 'కొనుగోలు సంచి ఖాళీ చేయబడింది • Shopping cart cleared.',
      });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to clear cart.',
      });
    }
  };

  const cartVoiceText =
    items.length === 0
      ? 'మీ కొనుగోలు సంచి ప్రస్తుతం ఖాళీగా ఉంది. విత్తనాలు లేదా ఎరువులు కొనడానికి కింద ఉన్న బటన్ నొక్కండి.'
      : `మీ కొనుగోలు సంచిలో ${summary.totalUnits} సరుకులు ఉన్నాయి. మొత్తం ధర ${summary.total} రూపాయలు. ఆర్డర్ చేయడానికి ముందుకు వెళ్ళండి బటన్ నొక్కండి.`;

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="cart-guide"
          titleTe="మీ కొనుగోలు సంచి గురించి తెలుగులో వినండి"
          titleEn="Listen to Shopping Cart Guide in Telugu"
          voiceText={cartVoiceText}
        />

        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.myCart.src}
              alt={FARMER_VISUALS.myCart.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                కొనుగోలు సంచి • Shopping Cart
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                ఆర్డర్ చేసే ముందు సంఖ్య మరియు ధరను సరిచూసుకోండి.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={refreshCart}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              తాజా ధర చూడండి • Refresh
            </button>
            <Link
              to="/farmer/products"
              className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
            >
              మరిన్ని కొనండి • Continue Shopping
            </Link>
          </div>
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {loading && items.length === 0 ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="మీ సంచి వివరాలు లోడ్ అవుతున్నాయి... Loading cart..." />
          </div>
        ) : items.length === 0 ? (
          /* Friendly Empty Cart State with Large Photographic Action Cards */
          <section className="rounded-2xl border-2 border-dashed border-green-200 bg-white p-8 text-center shadow-xs sm:p-10">
            <img
              src={FARMER_VISUALS.myCart.src}
              alt={FARMER_VISUALS.myCart.alt}
              className="mx-auto h-32 w-48 rounded-2xl border border-green-200 object-cover shadow-xs"
            />
            <h2 className="mt-4 text-xl font-extrabold text-slate-900">
              మీ కొనుగోలు సంచి ఖాళీగా ఉంది • Your Shopping Cart is Empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm font-medium text-slate-600">
              నాణ్యమైన విత్తనాలు మరియు ఎరువులను ఎంచుకొని సంచిలో వేయండి.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3.5 sm:mx-auto sm:max-w-3xl lg:grid-cols-4">
              <Link
                to="/farmer/products"
                className="group flex flex-col overflow-hidden rounded-2xl border-2 border-green-700 bg-green-700 text-white shadow-xs transition hover:bg-green-800"
              >
                <img
                  src={FARMER_VISUALS.buyProducts.src}
                  alt={FARMER_VISUALS.buyProducts.alt}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="p-2.5 text-xs font-extrabold">
                  అన్నీ • Browse All
                </span>
              </Link>
              <Link
                to="/farmer/products/seeds"
                className="group flex flex-col overflow-hidden rounded-2xl border-2 border-green-200 bg-green-50 text-green-950 transition hover:border-green-600"
              >
                <img
                  src={FARMER_VISUALS.buySeeds.src}
                  alt={FARMER_VISUALS.buySeeds.alt}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="p-2.5 text-xs font-extrabold">
                  విత్తనాలు • Seeds
                </span>
              </Link>
              <Link
                to="/farmer/products/fertilizers"
                className="group flex flex-col overflow-hidden rounded-2xl border-2 border-green-200 bg-green-50 text-green-950 transition hover:border-green-600"
              >
                <img
                  src={FARMER_VISUALS.buyFertilizers.src}
                  alt={FARMER_VISUALS.buyFertilizers.alt}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="p-2.5 text-xs font-extrabold">
                  ఎరువులు • Fertilizers
                </span>
              </Link>
              <Link
                to="/farmer/orders"
                className="group flex flex-col overflow-hidden rounded-2xl border-2 border-slate-200 bg-white text-slate-900 transition hover:border-green-600"
              >
                <img
                  src={FARMER_VISUALS.myOrders.src}
                  alt={FARMER_VISUALS.myOrders.alt}
                  className="aspect-[4/3] w-full object-cover"
                />
                <span className="p-2.5 text-xs font-extrabold">
                  నా ఆర్డర్లు • My Orders
                </span>
              </Link>
            </div>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-4 lg:col-span-8">
              {(summary.hasUnavailableItems || summary.hasStockIssues) && (
                <div className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
                  <p className="font-extrabold">
                    దయచేసి గమనించండి • Action Required Before Checkout
                  </p>
                  <p className="mt-1 font-medium">
                    కొన్ని సరుకులు అందుబాటులో లేవు లేదా స్టాక్ కంటే ఎక్కువ ఉన్నాయి. దయచేసి సంఖ్యను మార్చండి లేదా తీసివేయండి.
                  </p>
                </div>
              )}

              {uniqueSupplierCount > 1 && (
                <div className="rounded-2xl border border-green-200 bg-green-50/80 p-4 text-xs text-green-950">
                  <p className="font-extrabold">
                    Multi-Supplier Cart ({uniqueSupplierCount} Suppliers • వేర్వేరు వ్యాపారులు)
                  </p>
                  <p className="mt-0.5 font-medium">
                    మీ సంచిలో {uniqueSupplierCount} వేర్వేరు వ్యాపారుల సరుకులు ఉన్నాయి. మీరు ఒక్కసారి చెల్లిస్తే సరిపోతుంది.
                  </p>
                </div>
              )}

              <div className="space-y-3">
                {items.map((item, idx) => {
                  const product = item.product;
                  const pid = item.productId || product?._id;
                  const isMutating = mutatingProductId === pid;
                  const supplierName = getSupplierName(product?.supplier);
                  const hasIssue = !item.available || item.exceedsStock;
                  const fallbackVisual =
                    product?.category === 'Seeds'
                      ? FARMER_VISUALS.buySeeds
                      : FARMER_VISUALS.buyFertilizers;

                  return (
                    <article
                      key={pid || `missing-${idx}`}
                      className={`flex flex-col gap-4 rounded-2xl border-2 bg-white p-4 shadow-xs sm:flex-row sm:items-center ${
                        hasIssue ? 'border-amber-300' : 'border-green-100'
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-green-100 bg-green-50">
                        {product?.images?.[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={fallbackVisual.src}
                            alt={product?.name || fallbackVisual.alt}
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            {pid ? (
                              <Link
                                to={`/farmer/products/${pid}`}
                                className="text-base font-extrabold text-slate-900 hover:text-green-700"
                              >
                                {product?.name}
                              </Link>
                            ) : (
                              <p className="text-base font-extrabold text-slate-900">
                                Unavailable Product
                              </p>
                            )}
                            <p className="text-xs font-medium text-slate-600">
                              అమ్మేవారు • Supplier:{' '}
                              <span className="font-bold text-slate-900">
                                {supplierName}
                              </span>
                              {product?.packageSize && product?.unit && (
                                <>
                                  {' '}
                                  &bull; {product.packageSize} {product.unit}
                                </>
                              )}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-lg font-extrabold text-green-900">
                              {formatPrice(item.subtotal)}
                            </p>
                            <p className="text-xs font-semibold text-slate-500">
                              {formatPrice(item.unitPrice)} / pack
                            </p>
                          </div>
                        </div>

                        {item.availabilityReason && (
                          <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700">
                            {item.availabilityReason}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          {/* Large Quantity controls */}
                          <div className="flex items-center gap-2.5">
                            <div className="inline-flex items-center rounded-xl border-2 border-green-200 bg-green-50/50">
                              <button
                                type="button"
                                disabled={!pid || isMutating || item.quantity <= 1}
                                onClick={() =>
                                  handleQuantityChange(pid, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-lg font-extrabold text-slate-800 hover:bg-green-100 disabled:opacity-40 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="min-w-10 px-2 text-center text-base font-extrabold text-slate-900">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                disabled={
                                  !pid ||
                                  isMutating ||
                                  !item.available ||
                                  item.quantity >= item.maxAvailable
                                }
                                onClick={() =>
                                  handleQuantityChange(pid, item.quantity + 1)
                                }
                                aria-label="Increase quantity"
                                className="min-h-[44px] min-w-[44px] px-3 py-1.5 text-lg font-extrabold text-slate-800 hover:bg-green-100 disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            {item.available && (
                              <span className="text-xs font-semibold text-slate-600">
                                {item.maxAvailable} స్టాక్ ఉంది • left
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {item.exceedsStock && item.maxAvailable > 0 && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() =>
                                  handleQuantityChange(pid, item.maxAvailable)
                                }
                                className="min-h-[40px] rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                              >
                                గరిష్టం • Set {item.maxAvailable}
                              </button>
                            )}
                            {pid && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() =>
                                  handleRemove(pid, product?.name)
                                }
                                className="min-h-[40px] rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                              >
                                తీసివేయండి • Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-2xl border-2 border-green-200 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-extrabold text-slate-900">
                  మొత్తం వివరాలు • Cart Summary
                </h2>

                <dl className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">సరుకుల రకాలు • Items</dt>
                    <dd className="font-bold text-slate-900">
                      {summary.itemCount}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">మొత్తం ప్యాకెట్లు • Total Units</dt>
                    <dd className="font-bold text-slate-900">
                      {summary.totalUnits}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">వ్యాపారులు • Suppliers</dt>
                    <dd className="font-bold text-slate-900">
                      {uniqueSupplierCount}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-sm font-extrabold text-slate-800">
                    మొత్తం ధర • Cart Total
                  </span>
                  <span className="text-2xl font-extrabold text-green-800">
                    {formatPrice(summary.total)}
                  </span>
                </div>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    disabled={!summary.canCheckout}
                    onClick={() => navigate('/farmer/checkout')}
                    className="min-h-[54px] w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    ముందుకు వెళ్ళండి • Proceed to Checkout
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(true)}
                    className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    సంచి ఖాళీ చేయండి • Clear Cart
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="సంచి ఖాళీ చేయాలా? • Clear Shopping Cart"
        message="మీ సంచిలోని అన్ని సరుకులను తీసివేయాలనుకుంటున్నారా? Are you sure you want to clear your cart?"
        confirmLabel="అవును, ఖాళీ చేయండి • Clear Cart"
        cancelLabel="వద్దు • Keep Items"
        onConfirm={handleClearCart}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerCartPage;
