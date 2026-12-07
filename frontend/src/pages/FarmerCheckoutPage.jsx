import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import InputField from '../components/InputField';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderStatusBadge from '../components/OrderStatusBadge';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { checkoutOrders } from '../services/api';
import { formatPrice, getSupplierName } from '../utils/productHelpers';

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * Farmer Checkout page (/farmer/checkout) with delivery validation, review step,
 * multi-supplier order grouping, and trusted server-side pricing.
 */
function FarmerCheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, summary, loading, refreshCart } = useCart();

  const [step, setStep] = useState('form'); // 'form' | 'review' | 'confirmed'
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [idempotencyKey, setIdempotencyKey] = useState(() => createIdempotencyKey());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [confirmation, setConfirmation] = useState(null);

  const [form, setForm] = useState({
    recipientName: user?.fullName || '',
    phoneNumber: user?.mobileNumber || '',
    addressLine: user?.address || '',
    village: user?.village || '',
    district: user?.district || '',
    state: user?.state || '',
    pincode: '',
    landmark: '',
  });

  useEffect(() => {
    refreshCart();
  }, [refreshCart]);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      recipientName: prev.recipientName || user.fullName || '',
      phoneNumber: prev.phoneNumber || user.mobileNumber || '',
      addressLine: prev.addressLine || user.address || '',
      village: prev.village || user.village || '',
      district: prev.district || user.district || '',
      state: prev.state || user.state || '',
    }));
  }, [user]);

  const supplierGroups = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const supId =
        item.product?.supplier?._id || item.product?.supplier || 'unknown';
      const supName = getSupplierName(item.product?.supplier);
      if (!map.has(supId)) {
        map.set(supId, {
          supplierId: supId,
          supplierName: supName,
          items: [],
          subtotal: 0,
        });
      }
      const group = map.get(supId);
      group.items.push(item);
      group.subtotal += Number(item.subtotal) || 0;
    }
    return Array.from(map.values());
  }, [items]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const next = {};
    if (!form.recipientName.trim() || form.recipientName.trim().length < 2) {
      next.recipientName = 'Recipient name must be at least 2 characters.';
    }
    const cleanPhone = form.phoneNumber.replace(/[\s()-]/g, '').replace(/^\+91/, '');
    if (!/^[6-9]\d{9}$|^\d{10,15}$/.test(cleanPhone)) {
      next.phoneNumber = 'Enter a valid 10-digit mobile number.';
    }
    if (!form.addressLine.trim() || form.addressLine.trim().length < 5) {
      next.addressLine = 'Enter a complete street / farm delivery address.';
    }
    if (!form.district.trim()) {
      next.district = 'District is required.';
    }
    if (!form.state.trim()) {
      next.state = 'State is required.';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = 'Enter a valid 6-digit PIN code.';
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleReviewOrder = (e) => {
    e.preventDefault();
    setError('');
    if (!summary.canCheckout) {
      setError('Please resolve cart availability or stock issues before checkout.');
      return;
    }
    if (!validateForm()) return;
    setStep('review');
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await checkoutOrders({
        deliveryAddress: form,
        paymentMethod,
        idempotencyKey,
      });
      await refreshCart();
      if (paymentMethod === 'razorpay' && res.checkoutGroupId) {
        navigate(`/farmer/payment/${res.checkoutGroupId}`, { replace: true });
        return;
      }
      setConfirmation(res);
      setStep('confirmed');
    } catch (err) {
      setError(err.message || 'Unable to place your order.');
      if (err.status === 409 && !err.message?.includes('Duplicate')) {
        await refreshCart();
        setIdempotencyKey(createIdempotencyKey());
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (step === 'confirmed' && confirmation) {
    const createdOrders = confirmation.orders || [];
    return (
      <FarmerLayout>
        <section className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-green-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700">
              <svg
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2.4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Order Confirmed
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                Thank you! Your order has been placed.
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Checkout Group ID:{' '}
                <strong className="text-slate-900">
                  {confirmation.checkoutGroupId}
                </strong>{' '}
                &bull; Total Amount:{' '}
                <strong className="text-green-800">
                  {formatPrice(confirmation.grandTotal)}
                </strong>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Supplier Order(s) Created ({createdOrders.length})
            </h2>
            {createdOrders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50/40 p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-600">
                    Supplier: {ord.supplierSnapshot?.businessName || 'Supplier'}{' '}
                    &bull; {ord.items?.length || 0} item(s)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <OrderStatusBadge status={ord.status} />
                  <PaymentStatusBadge status={ord.paymentStatus || 'pending'} />
                  <span className="font-bold text-slate-900">
                    {formatPrice(ord.orderTotal)}
                  </span>
                  <Link
                    to={`/farmer/orders/${ord._id}/delivery`}
                    className="rounded-lg border border-green-700 bg-white px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50"
                  >
                    Track Delivery
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <strong>Cash on Delivery Selected:</strong> Please pay{' '}
            <strong>{formatPrice(confirmation.grandTotal)}</strong> in cash when
            your order arrives.
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/farmer/orders"
              className="rounded-xl bg-green-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
            >
              View Order History
            </Link>
            <Link
              to="/farmer/invoices"
              className="rounded-xl border border-green-700 bg-white px-5 py-2.5 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              View Invoices
            </Link>
            <Link
              to="/farmer/products"
              className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Continue Browsing Marketplace
            </Link>
          </div>
        </section>
      </FarmerLayout>
    );
  }

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Checkout
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {step === 'review' ? 'Review & Place Order' : 'Delivery & Checkout'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              All product prices, approval status, and available stock are
              verified directly on the server when placing your order.
            </p>
          </div>

          <Link
            to="/farmer/cart"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            &larr; Back to Cart
          </Link>
        </section>

        {error && (
          <Notification
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Validating cart items..." />
          </div>
        ) : items.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              Your cart is currently empty
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Add approved products to your cart before checking out.
            </p>
            <Link
              to="/farmer/products"
              className="mt-4 inline-block rounded-xl bg-green-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
            >
              Browse Products
            </Link>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Delivery Form or Review */}
            <div className="lg:col-span-7">
              {step === 'form' ? (
                <form
                  onSubmit={handleReviewOrder}
                  className="space-y-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs"
                >
                  <h2 className="text-lg font-bold text-slate-900">
                    Delivery Information
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="Recipient Name"
                      name="recipientName"
                      required
                      value={form.recipientName}
                      onChange={handleChange}
                      error={fieldErrors.recipientName}
                      placeholder="Full name of receiver"
                    />
                    <InputField
                      label="Phone Number"
                      name="phoneNumber"
                      required
                      value={form.phoneNumber}
                      onChange={handleChange}
                      error={fieldErrors.phoneNumber}
                      placeholder="10-digit mobile number"
                    />
                  </div>

                  <InputField
                    label="Delivery Address"
                    name="addressLine"
                    required
                    value={form.addressLine}
                    onChange={handleChange}
                    error={fieldErrors.addressLine}
                    placeholder="House / Farm plot, road, or street"
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="Village / Town (Optional)"
                      name="village"
                      value={form.village}
                      onChange={handleChange}
                      placeholder="Village or locality"
                    />
                    <InputField
                      label="Landmark (Optional)"
                      name="landmark"
                      value={form.landmark}
                      onChange={handleChange}
                      placeholder="Nearby cooperative or crossroads"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <InputField
                      label="District"
                      name="district"
                      required
                      value={form.district}
                      onChange={handleChange}
                      error={fieldErrors.district}
                      placeholder="District"
                    />
                    <InputField
                      label="State"
                      name="state"
                      required
                      value={form.state}
                      onChange={handleChange}
                      error={fieldErrors.state}
                      placeholder="State"
                    />
                    <InputField
                      label="PIN Code"
                      name="pincode"
                      required
                      value={form.pincode}
                      onChange={handleChange}
                      error={fieldErrors.pincode}
                      placeholder="6-digit PIN"
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <p className="text-sm font-bold text-slate-900">
                      Choose Payment Method
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cod')}
                        className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                          paymentMethod === 'cod'
                            ? 'border-green-700 bg-green-50/70'
                            : 'border-slate-200 bg-white hover:border-green-300'
                        }`}
                      >
                        <span className="text-sm font-bold text-slate-900">
                          Cash on Delivery (COD)
                        </span>
                        <span className="mt-1 text-xs text-slate-600">
                          Pay cash safely when seeds or fertilizers reach your farm.
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('razorpay')}
                        className={`flex flex-col items-start rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                          paymentMethod === 'razorpay'
                            ? 'border-green-700 bg-green-50/70'
                            : 'border-slate-200 bg-white hover:border-green-300'
                        }`}
                      >
                        <span className="text-sm font-bold text-slate-900">
                          Pay Online (Razorpay)
                        </span>
                        <span className="mt-1 text-xs text-slate-600">
                          Pay instantly using UPI, Debit/Credit Card, or NetBanking.
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!summary.canCheckout}
                    className="w-full rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    Review Order Before Placing
                  </button>
                </form>
              ) : (
                <div className="space-y-5 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">
                      Review Delivery &amp; Order Details
                    </h2>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep('form')}
                      className="text-xs font-semibold text-green-700 hover:underline cursor-pointer"
                    >
                      Edit Address
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <p className="font-bold text-slate-900">
                      {form.recipientName} &bull; {form.phoneNumber}
                    </p>
                    <p className="mt-1 text-slate-700">
                      {form.addressLine}
                      {form.village ? `, ${form.village}` : ''}
                    </p>
                    <p className="text-slate-700">
                      {form.district}, {form.state} - {form.pincode}
                    </p>
                    {form.landmark && (
                      <p className="mt-1 text-xs text-slate-500">
                        Landmark: {form.landmark}
                      </p>
                    )}
                    <p className="mt-2 border-t border-slate-200 pt-2 text-xs font-semibold text-green-800">
                      Selected Payment Method:{' '}
                      {paymentMethod === 'razorpay'
                        ? 'Pay Online with Razorpay'
                        : 'Cash on Delivery (Pay when order arrives)'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Supplier Orders to Be Created ({supplierGroups.length})
                    </p>
                    {supplierGroups.map((group) => (
                      <div
                        key={group.supplierId}
                        className="rounded-xl border border-green-100 p-4"
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <span className="text-sm font-bold text-slate-900">
                            {group.supplierName}
                          </span>
                          <span className="text-sm font-extrabold text-green-800">
                            {formatPrice(group.subtotal)}
                          </span>
                        </div>
                        <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                          {group.items.map((it) => (
                            <li
                              key={it.productId}
                              className="flex justify-between gap-2"
                            >
                              <span>
                                {it.product?.name} &times; {it.quantity}
                              </span>
                              <span className="font-semibold">
                                {formatPrice(it.subtotal)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep('form')}
                      className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !summary.canCheckout}
                      onClick={handlePlaceOrder}
                      className="flex-1 rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting
                        ? 'Placing Order...'
                        : `Place Order (${formatPrice(summary.total)})`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Live Order Summary */}
            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-bold text-slate-900">
                  Order Summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {supplierGroups.length > 1
                    ? `${supplierGroups.length} supplier orders linked in one checkout`
                    : '1 supplier order'}
                </p>

                <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 text-xs"
                    >
                      <div>
                        <p className="font-bold text-slate-900">
                          {item.product?.name}
                        </p>
                        <p className="text-slate-500">
                          {getSupplierName(item.product?.supplier)} &bull; Qty:{' '}
                          {item.quantity} &times; {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                      <span className="shrink-0 font-bold text-slate-900">
                        {formatPrice(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-bold text-slate-700">
                    Final Order Total
                  </span>
                  <span className="text-2xl font-extrabold text-green-800">
                    {formatPrice(summary.total)}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </div>
    </FarmerLayout>
  );
}

export default FarmerCheckoutPage;
