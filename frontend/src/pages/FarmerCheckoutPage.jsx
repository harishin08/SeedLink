import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import InputField from '../components/InputField';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderStatusBadge from '../components/OrderStatusBadge';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { checkoutOrders } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatPrice, getSupplierName } from '../utils/productHelpers';

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * Farmer-friendly Checkout page (/farmer/checkout) with simple Telugu + English labels.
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
      next.recipientName = 'పేరు కనీసం 2 అక్షరాలు ఉండాలి • Enter full name.';
    }
    const cleanPhone = form.phoneNumber
      .replace(/[\s()-]/g, '')
      .replace(/^\+91/, '');
    if (!/^[6-9]\d{9}$|^\d{10,15}$/.test(cleanPhone)) {
      next.phoneNumber = '10 అంకెల ఫోన్ నంబర్ ఇవ్వండి • Enter valid mobile number.';
    }
    if (!form.addressLine.trim() || form.addressLine.trim().length < 5) {
      next.addressLine = 'పూర్తి చిరునామా ఇవ్వండి • Enter complete delivery address.';
    }
    if (!form.district.trim()) {
      next.district = 'జిల్లా పేరు ఇవ్వండి • District is required.';
    }
    if (!form.state.trim()) {
      next.state = 'రాష్ట్రం పేరు ఇవ్వండి • State is required.';
    }
    if (!/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = '6 అంకెల పిన్ కోడ్ ఇవ్వండి • Enter 6-digit PIN code.';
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
        <section className="mx-auto max-w-3xl space-y-6 rounded-2xl border-2 border-green-300 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <img
              src={FARMER_VISUALS.myOrders.src}
              alt={FARMER_VISUALS.myOrders.alt}
              className="h-16 w-24 shrink-0 rounded-2xl border-2 border-green-300 object-cover"
            />
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-green-700">
                ఆర్డర్ పూర్తయింది • Order Confirmed
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                ధన్యవాదాలు! మీ ఆర్డర్ విజయవంతంగా నమోదు అయింది.
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Checkout ID:{' '}
                <strong className="text-slate-900">
                  {confirmation.checkoutGroupId}
                </strong>{' '}
                &bull; మొత్తం ధర:{' '}
                <strong className="text-green-800">
                  {formatPrice(confirmation.grandTotal)}
                </strong>
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-700">
              మీ ఆర్డర్ నంబర్లు • Orders Created ({createdOrders.length})
            </h2>
            {createdOrders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50/40 p-4"
              >
                <div>
                  <p className="font-extrabold text-slate-900">
                    {ord.orderNumber}
                  </p>
                  <p className="text-xs text-slate-600">
                    {ord.supplierSnapshot?.businessName || 'Supplier'} &bull;{' '}
                    {ord.items?.length || 0} item(s)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <OrderStatusBadge status={ord.status} bilingual />
                  <PaymentStatusBadge
                    status={ord.paymentStatus || 'pending'}
                    bilingual
                  />
                  <span className="font-extrabold text-slate-900">
                    {formatPrice(ord.orderTotal)}
                  </span>
                  <Link
                    to={`/farmer/orders/${ord._id}/delivery`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-green-700 bg-white px-3 py-1.5 text-xs font-bold text-green-800 hover:bg-green-50"
                  >
                    <img
                      src={FARMER_VISUALS.deliveryTracking.src}
                      alt={FARMER_VISUALS.deliveryTracking.alt}
                      className="h-5 w-7 rounded object-cover"
                    />
                    <span>ట్రాక్ చేయండి • Track Delivery</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs font-medium text-amber-950">
            <strong>డెలివరీ తర్వాత నగదు (Cash on Delivery):</strong> సరుకు మీ ఇంటికి వచ్చిన తర్వాత{' '}
            <strong>{formatPrice(confirmation.grandTotal)}</strong> చెల్లించండి.
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/farmer/orders"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-xs font-extrabold text-white hover:bg-green-800"
            >
              <img
                src={FARMER_VISUALS.myOrders.src}
                alt={FARMER_VISUALS.myOrders.alt}
                className="h-6 w-8 rounded object-cover border border-white/60"
              />
              <span>నా ఆర్డర్లు • View Order History</span>
            </Link>
            <Link
              to="/farmer/invoices"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-green-700 bg-white px-5 py-3 text-xs font-extrabold text-green-800 hover:bg-green-50"
            >
              <img
                src={FARMER_VISUALS.invoices.src}
                alt={FARMER_VISUALS.invoices.alt}
                className="h-6 w-8 rounded object-cover"
              />
              <span>బిల్లులు • View Invoices</span>
            </Link>
          </div>
        </section>
      </FarmerLayout>
    );
  }

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="checkout-guide"
          titleTe="చిరునామా మరియు చెల్లింపు విధానం ఎలా ఎంచుకోవాలో వినండి"
          titleEn="Listen to Checkout Instructions in Telugu"
          voiceText="ఇక్కడ మీ ఇంటి లేదా పొలం చిరునామా మరియు 6 అంకెల పిన్ కోడ్ ఇవ్వండి. ఆ తర్వాత సరుకు వచ్చిన తర్వాత నగదు లేదా ఆన్‌లైన్ చెల్లింపు ఎంచుకొని ఆర్డర్ నిర్ధారించండి."
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-green-700">
              ఆర్డర్ నిర్ధారణ • Checkout
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {step === 'review'
                ? 'వివరాలు సరిచూసి ఆర్డర్ చేయండి • Review & Place Order'
                : 'డెలివరీ చిరునామా & చెల్లింపు • Delivery & Payment'}
            </h1>
          </div>

          <Link
            to="/farmer/cart"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            &larr; సంచికి వెళ్ళండి • Back to Cart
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
            <LoadingSpinner label="సరుకులు సరిచూస్తున్నాము... Validating cart..." />
          </div>
        ) : items.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-extrabold text-slate-900">
              మీ సంచి ఖాళీగా ఉంది • Your cart is currently empty
            </h2>
            <Link
              to="/farmer/products"
              className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-green-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-green-800"
            >
              సరుకులు కొనండి • Browse Products
            </Link>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {step === 'form' ? (
                <form
                  onSubmit={handleReviewOrder}
                  className="space-y-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs"
                >
                  <h2 className="text-lg font-extrabold text-slate-900">
                    1. డెలివరీ చిరునామా • Delivery Address
                  </h2>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="తీసుకునేవారి పేరు • Recipient Name"
                      name="recipientName"
                      required
                      value={form.recipientName}
                      onChange={handleChange}
                      error={fieldErrors.recipientName}
                      placeholder="Full name"
                    />
                    <InputField
                      label="ఫోన్ నంబర్ • Phone Number"
                      name="phoneNumber"
                      required
                      value={form.phoneNumber}
                      onChange={handleChange}
                      error={fieldErrors.phoneNumber}
                      placeholder="10-digit mobile number"
                    />
                  </div>

                  <InputField
                    label="ఇంటి నంబర్ / వీధి / పొలం చిరునామా • Delivery Address"
                    name="addressLine"
                    required
                    value={form.addressLine}
                    onChange={handleChange}
                    error={fieldErrors.addressLine}
                    placeholder="House / Farm plot, road, or street"
                  />

                  <div className="grid gap-4 sm:grid-cols-2">
                    <InputField
                      label="గ్రామం • Village / Town (Optional)"
                      name="village"
                      value={form.village}
                      onChange={handleChange}
                      placeholder="Village or locality"
                    />
                    <InputField
                      label="గుర్తు • Landmark (Optional)"
                      name="landmark"
                      value={form.landmark}
                      onChange={handleChange}
                      placeholder="Near temple, school, or crossroads"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <InputField
                      label="జిల్లా • District"
                      name="district"
                      required
                      value={form.district}
                      onChange={handleChange}
                      error={fieldErrors.district}
                      placeholder="District"
                    />
                    <InputField
                      label="రాష్ట్రం • State"
                      name="state"
                      required
                      value={form.state}
                      onChange={handleChange}
                      error={fieldErrors.state}
                      placeholder="State"
                    />
                    <InputField
                      label="పిన్ కోడ్ • PIN Code"
                      name="pincode"
                      required
                      value={form.pincode}
                      onChange={handleChange}
                      error={fieldErrors.pincode}
                      placeholder="6-digit PIN"
                    />
                  </div>

                  <div className="space-y-3 pt-2">
                    <p className="text-base font-extrabold text-slate-900">
                      2. చెల్లింపు విధానం ఎంచుకోండి • Choose Payment Method
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() => setPaymentMethod('cod')}
                        className={`flex min-h-[100px] flex-col items-start rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                          paymentMethod === 'cod'
                            ? 'border-green-700 bg-green-50'
                            : 'border-slate-200 bg-white hover:border-green-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={FARMER_VISUALS.deliveryTracking.src}
                            alt={FARMER_VISUALS.deliveryTracking.alt}
                            className="h-9 w-12 rounded-lg object-cover border border-green-200"
                          />
                          <span className="text-sm font-extrabold text-slate-900">
                            Cash on Delivery (COD)
                          </span>
                        </div>
                        <span className="mt-1.5 text-xs font-bold text-green-900">
                          సరుకు వచ్చిన తర్వాత డబ్బు ఇవ్వండి
                        </span>
                        <span className="mt-0.5 text-[11px] text-slate-600">
                          Pay cash when items reach your home/farm.
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setPaymentMethod('razorpay')}
                        className={`flex min-h-[100px] flex-col items-start rounded-2xl border-2 p-4 text-left transition cursor-pointer ${
                          paymentMethod === 'razorpay'
                            ? 'border-green-700 bg-green-50'
                            : 'border-slate-200 bg-white hover:border-green-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <img
                            src={FARMER_VISUALS.payments.src}
                            alt={FARMER_VISUALS.payments.alt}
                            className="h-9 w-12 rounded-lg object-cover border border-green-200"
                          />
                          <span className="text-sm font-extrabold text-slate-900">
                            Pay Online (Razorpay)
                          </span>
                        </div>
                        <span className="mt-1 text-xs font-bold text-green-900">
                          ఆన్‌లైన్ లో ఇప్పుడే చెల్లించండి
                        </span>
                        <span className="mt-0.5 text-[11px] text-slate-600">
                          PhonePe, Google Pay, UPI, Card, or NetBanking.
                        </span>
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!summary.canCheckout}
                    className="min-h-[54px] w-full rounded-xl bg-green-700 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer"
                  >
                    వివరాలు సరిచూడండి • Review Order Before Placing
                  </button>
                </form>
              ) : (
                <div className="space-y-5 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-extrabold text-slate-900">
                      ఆర్డర్ వివరాలు సరిచూడండి • Review Order
                    </h2>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setStep('form')}
                      className="min-h-[38px] rounded-lg border border-green-200 px-3 text-xs font-bold text-green-800 hover:bg-green-50 cursor-pointer"
                    >
                      మార్చండి • Edit Address
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <p className="font-extrabold text-slate-900">
                      {form.recipientName} &bull; {form.phoneNumber}
                    </p>
                    <p className="mt-1 text-slate-700">
                      {form.addressLine}
                      {form.village ? `, ${form.village}` : ''}
                    </p>
                    <p className="text-slate-700">
                      {form.district}, {form.state} - {form.pincode}
                    </p>
                    <p className="mt-2 border-t border-slate-200 pt-2 text-xs font-extrabold text-green-900">
                      చెల్లింపు • Payment:{' '}
                      {paymentMethod === 'razorpay'
                        ? 'ఆన్‌లైన్ • Pay Online with Razorpay'
                        : 'వచ్చిన తర్వాత నగదు • Cash on Delivery'}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
                      వ్యాపారుల వారీగా ఆర్డర్లు ({supplierGroups.length})
                    </p>
                    {supplierGroups.map((group) => (
                      <div
                        key={group.supplierId}
                        className="rounded-xl border border-green-100 p-4"
                      >
                        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                          <span className="text-sm font-extrabold text-slate-900">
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
                              <span className="font-bold">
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
                      className="min-h-[52px] rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      వెనక్కి • Back
                    </button>
                    <button
                      type="button"
                      disabled={submitting || !summary.canCheckout}
                      onClick={handlePlaceOrder}
                      className="min-h-[52px] flex-1 rounded-xl bg-green-700 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting
                        ? 'నమోదు అవుతోంది... Placing Order...'
                        : `ఆర్డర్ చేయండి • Place Order (${formatPrice(summary.total)})`}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <aside className="lg:col-span-5">
              <div className="sticky top-24 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
                <h2 className="text-lg font-extrabold text-slate-900">
                  ఆర్డర్ సారాంశం • Order Summary
                </h2>

                <div className="mt-4 max-h-80 space-y-3 overflow-y-auto pr-1">
                  {items.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 text-xs"
                    >
                      <div>
                        <p className="font-extrabold text-slate-900">
                          {item.product?.name}
                        </p>
                        <p className="text-slate-500">
                          {getSupplierName(item.product?.supplier)} &bull;{' '}
                          {item.quantity} &times; {formatPrice(item.unitPrice)}
                        </p>
                      </div>
                      <span className="shrink-0 font-extrabold text-slate-900">
                        {formatPrice(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex items-baseline justify-between border-t border-slate-200 pt-4">
                  <span className="text-sm font-extrabold text-slate-800">
                    మొత్తం • Final Total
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
