import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { useCart } from '../context/CartContext';
import { formatPrice, getSupplierName } from '../utils/productHelpers';

/**
 * Persistent Farmer Shopping Cart page (/farmer/cart).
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
        text: `${name || 'Product'} removed from your cart.`,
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
      setNotification({ type: 'success', text: 'Shopping cart cleared.' });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to clear cart.',
      });
    }
  };

  return (
    <FarmerLayout>
      <div className="space-y-6">
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Farmer Marketplace
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Shopping Cart
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Review verified seeds and fertilizers in your cart before placing
              your order.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={refreshCart}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Refresh Stock &amp; Prices
            </button>
            <Link
              to="/farmer/products"
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              Continue Shopping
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
            <LoadingSpinner label="Loading your shopping cart..." />
          </div>
        ) : items.length === 0 ? (
          /* Useful Empty Cart State */
          <section className="rounded-2xl border border-dashed border-green-200 bg-white p-10 text-center shadow-xs">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-50 text-green-700">
              <svg
                className="h-8 w-8"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.8"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-1.5 6h12.8M10 21a1 1 0 100-2 1 1 0 000 2zm8 0a1 1 0 100-2 1 1 0 000 2z"
                />
              </svg>
            </div>
            <h2 className="mt-4 text-xl font-bold text-slate-900">
              Your Shopping Cart is Empty
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Explore verified agricultural seeds and fertilizers from approved
              suppliers. Your cart saves automatically across sessions.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                to="/farmer/products"
                className="rounded-xl bg-green-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
              >
                Browse All Products
              </Link>
              <Link
                to="/farmer/products/seeds"
                className="rounded-xl border border-green-200 bg-green-50 px-5 py-2.5 text-xs font-semibold text-green-800 hover:bg-green-100"
              >
                Explore Seeds
              </Link>
              <Link
                to="/farmer/products/fertilizers"
                className="rounded-xl border border-green-200 bg-green-50 px-5 py-2.5 text-xs font-semibold text-green-800 hover:bg-green-100"
              >
                Explore Fertilizers
              </Link>
              <Link
                to="/farmer/orders"
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                View Order History
              </Link>
            </div>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-4 lg:col-span-8">
              {(summary.hasUnavailableItems || summary.hasStockIssues) && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                  <p className="font-bold">Action Required Before Checkout</p>
                  <p className="mt-1">
                    Some items in your cart are currently unavailable or exceed
                    remaining supplier stock. Please adjust quantities or remove
                    affected items to proceed.
                  </p>
                </div>
              )}

              {uniqueSupplierCount > 1 && (
                <div className="rounded-2xl border border-green-200 bg-green-50/70 p-4 text-xs text-green-900">
                  <p className="font-bold">
                    Multi-Supplier Cart ({uniqueSupplierCount} Suppliers)
                  </p>
                  <p className="mt-0.5">
                    Your cart includes products from {uniqueSupplierCount}{' '}
                    different suppliers. Checkout will automatically create
                    separate supplier orders linked under one checkout group ID.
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

                  return (
                    <article
                      key={pid || `missing-${idx}`}
                      className={`flex flex-col gap-4 rounded-2xl border bg-white p-4 shadow-xs sm:flex-row sm:items-center ${
                        hasIssue ? 'border-amber-300' : 'border-green-100'
                      }`}
                    >
                      {/* Thumbnail */}
                      <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-green-100 bg-green-50">
                        {product?.images?.[0] ? (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs font-semibold text-green-700">
                            {product?.category || 'Product'}
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            {pid ? (
                              <Link
                                to={`/farmer/products/${pid}`}
                                className="text-base font-bold text-slate-900 hover:text-green-700"
                              >
                                {product?.name}
                              </Link>
                            ) : (
                              <p className="text-base font-bold text-slate-900">
                                Unavailable Product
                              </p>
                            )}
                            <p className="text-xs text-slate-500">
                              Supplier:{' '}
                              <span className="font-semibold text-slate-700">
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
                            <p className="text-base font-extrabold text-slate-900">
                              {formatPrice(item.subtotal)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatPrice(item.unitPrice)} each
                            </p>
                          </div>
                        </div>

                        {item.availabilityReason && (
                          <p className="rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">
                            {item.availabilityReason}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          {/* Quantity controls */}
                          <div className="flex items-center gap-2">
                            <div className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-50">
                              <button
                                type="button"
                                disabled={!pid || isMutating || item.quantity <= 1}
                                onClick={() =>
                                  handleQuantityChange(pid, item.quantity - 1)
                                }
                                aria-label="Decrease quantity"
                                className="px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                -
                              </button>
                              <span className="min-w-8 px-2 text-center text-sm font-bold text-slate-900">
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
                                className="px-3 py-1.5 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              >
                                +
                              </button>
                            </div>

                            {item.available && (
                              <span className="text-xs text-slate-500">
                                {item.maxAvailable} in stock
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
                                className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                              >
                                Set to {item.maxAvailable}
                              </button>
                            )}
                            {pid && (
                              <button
                                type="button"
                                disabled={isMutating}
                                onClick={() =>
                                  handleRemove(pid, product?.name)
                                }
                                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                              >
                                Remove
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
              <div className="sticky top-24 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-bold text-slate-900">
                  Cart Summary
                </h2>

                <dl className="mt-4 space-y-2.5 border-b border-slate-100 pb-4 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Distinct Products</dt>
                    <dd className="font-semibold text-slate-900">
                      {summary.itemCount}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Total Units</dt>
                    <dd className="font-semibold text-slate-900">
                      {summary.totalUnits}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Suppliers</dt>
                    <dd className="font-semibold text-slate-900">
                      {uniqueSupplierCount}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="text-sm font-bold text-slate-700">
                    Cart Total
                  </span>
                  <span className="text-2xl font-extrabold text-green-800">
                    {formatPrice(summary.total)}
                  </span>
                </div>

                <div className="mt-6 space-y-2.5">
                  <button
                    type="button"
                    disabled={!summary.canCheckout}
                    onClick={() => navigate('/farmer/checkout')}
                    className="w-full rounded-xl bg-green-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    Proceed to Checkout
                  </button>

                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(true)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Clear Cart
                  </button>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear Shopping Cart"
        message="Are you sure you want to remove all items from your shopping cart?"
        confirmLabel="Clear Cart"
        onConfirm={handleClearCart}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerCartPage;
