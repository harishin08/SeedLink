import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { getPaymentByCheckoutGroup } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Bilingual Payment Confirmation & Success Page (/farmer/payment/success).
 */
function FarmerPaymentSuccessPage() {
  const [searchParams] = useSearchParams();
  const checkoutGroupId = searchParams.get('checkoutGroupId') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!checkoutGroupId) {
      setLoading(false);
      setError('Missing checkout reference.');
      return;
    }

    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const res = await getPaymentByCheckoutGroup(checkoutGroupId);
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message || 'Unable to confirm payment status.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [checkoutGroupId]);

  const payment = data?.payment;
  const orders = data?.orders || [];
  const isPaid = payment?.status === 'paid';
  const isRefunded = ['refunded', 'partially_refunded'].includes(payment?.status);
  const isCod = payment?.paymentMethod === 'cod';

  const voiceMsg = isPaid
    ? `ధన్యవాదాలు! మీ ${payment?.amount || ''} రూపాయల చెల్లింపు పూర్తయింది. ఇప్పుడు మీరు డెలివరీ ట్రాకింగ్ మరియు బిల్లు చూడవచ్చు.`
    : isCod
    ? `మీ క్యాష్ ఆన్ డెలివరీ ఆర్డర్ నమోదు అయింది. సరుకు వచ్చిన తర్వాత ${
        payment?.amount || ''
      } రూపాయలు ఇవ్వండి.`
    : 'మీ చెల్లింపు వివరాలు తనిఖీ చేస్తున్నాము.';

  return (
    <FarmerLayout>
      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="చెల్లింపు వివరాలు చూస్తున్నాము... Verifying payment..." size="lg" />
        </div>
      ) : error || !payment ? (
        <div className="mx-auto max-w-2xl space-y-4">
          <Notification
            type="error"
            message={error || 'Payment record could not be loaded.'}
          />
          <Link
            to="/farmer/orders"
            className="inline-flex min-h-[48px] items-center rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800"
          >
            నా ఆర్డర్లు • Go to My Orders
          </Link>
        </div>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          <PageVoiceBanner
            speechId="pay-success-guide"
            titleTe="మీ ఆర్డర్ మరియు చెల్లింపు నిర్ధారణ వినండి"
            titleEn="Listen to Confirmation in Telugu"
            voiceText={voiceMsg}
          />

          <section className="space-y-6 rounded-2xl border-2 border-green-300 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-4">
              <img
                src={isPaid ? FARMER_VISUALS.payments.src : FARMER_VISUALS.myOrders.src}
                alt={isPaid ? FARMER_VISUALS.payments.alt : FARMER_VISUALS.myOrders.alt}
                className="h-16 w-24 shrink-0 rounded-2xl border-2 border-green-300 object-cover"
              />
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-green-700">
                  {isPaid
                    ? 'చెల్లింపు పూర్తయింది • Payment Confirmed'
                    : isCod
                    ? 'క్యాష్ ఆన్ డెలివరీ నిర్ధారణ • Cash on Delivery Confirmed'
                    : 'Payment Status Update'}
                </span>
                <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                  {isPaid
                    ? 'ధన్యవాదాలు! మీ డబ్బు అందింది • Payment Received'
                    : isCod
                    ? 'మీ ఆర్డర్ నిర్ధారించబడింది • Order Confirmed (COD)'
                    : 'Your Payment Is Being Checked'}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Checkout ID: <strong>{payment.checkoutGroupId}</strong> &bull;
                  మొత్తం: <strong>{formatPrice(payment.amount)}</strong>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <PaymentStatusBadge status={payment.status} bilingual />
                  {payment.razorpayPaymentId && (
                    <span className="text-xs text-slate-500">
                      Ref: {payment.razorpayPaymentId}
                    </span>
                  )}
                  {payment.paidAt && (
                    <span className="text-xs text-slate-500">
                      {formatDate(payment.paidAt)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {!isPaid && !isRefunded && !isCod && (
              <Notification
                type="warning"
                message="Your online payment is not yet marked as paid. Please refresh shortly or retry."
              />
            )}

            {isRefunded && (
              <div className="rounded-xl border border-purple-200 bg-purple-50 p-4 text-xs text-purple-950">
                <p className="font-extrabold">
                  వాపసు సమాచారం • Refund Recorded ({formatPrice(payment.refundedAmount || 0)})
                </p>
                {(payment.refunds || []).map((rf, i) => (
                  <p key={`${rf.refundId}-${i}`} className="mt-1">
                    {rf.refundId} &bull; {formatPrice(rf.amount)} ({rf.status})
                    {rf.reason ? ` — ${rf.reason}` : ''}
                  </p>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-slate-600">
                మీ ఆర్డర్లు ({orders.length})
              </h2>
              {orders.map((ord) => (
                <div
                  key={ord._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50/40 p-4"
                >
                  <div>
                    <p className="font-extrabold text-slate-900">
                      {ord.orderNumber}
                    </p>
                    <p className="text-xs text-slate-600">
                      {ord.supplier?.supplierDetails?.businessName ||
                        ord.supplierSnapshot?.businessName}{' '}
                      &bull; {formatPrice(ord.orderTotal)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/farmer/orders/${ord._id}/delivery`}
                      className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-green-800"
                    >
                      <img
                        src={FARMER_VISUALS.deliveryTracking.src}
                        alt={FARMER_VISUALS.deliveryTracking.alt}
                        className="h-5 w-7 rounded object-cover border border-white/60"
                      />
                      <span>ట్రాక్ చేయండి • Track Delivery</span>
                    </Link>
                    <Link
                      to={`/farmer/orders/${ord._id}`}
                      className="inline-flex min-h-[42px] items-center rounded-xl border-2 border-green-700 bg-white px-3.5 py-2 text-xs font-bold text-green-800 hover:bg-green-50"
                    >
                      వివరాలు • View Order
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
              <Link
                to="/farmer/deliveries"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-green-700 px-5 py-3 text-sm font-extrabold text-white hover:bg-green-800"
              >
                <img
                  src={FARMER_VISUALS.deliveryTracking.src}
                  alt={FARMER_VISUALS.deliveryTracking.alt}
                  className="h-6 w-8 rounded object-cover border border-white/60"
                />
                <span>డెలివరీ చూడండి • Track Deliveries</span>
              </Link>
              <Link
                to="/farmer/invoices"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border-2 border-green-700 bg-white px-5 py-3 text-sm font-extrabold text-green-800 hover:bg-green-50"
              >
                <img
                  src={FARMER_VISUALS.invoices.src}
                  alt={FARMER_VISUALS.invoices.alt}
                  className="h-6 w-8 rounded object-cover"
                />
                <span>బిల్లులు • Download Invoices</span>
              </Link>
              <Link
                to="/farmer/payments"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-extrabold text-slate-800 hover:bg-slate-50"
              >
                <img
                  src={FARMER_VISUALS.payments.src}
                  alt={FARMER_VISUALS.payments.alt}
                  className="h-6 w-8 rounded object-cover"
                />
                <span>నా చెల్లింపులు • Payment History</span>
              </Link>
              <Link
                to="/farmer/orders"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-extrabold text-slate-800 hover:bg-slate-50"
              >
                <img
                  src={FARMER_VISUALS.myOrders.src}
                  alt={FARMER_VISUALS.myOrders.alt}
                  className="h-6 w-8 rounded object-cover"
                />
                <span>నా ఆర్డర్లు • My Orders</span>
              </Link>
            </div>
          </section>
        </div>
      )}
    </FarmerLayout>
  );
}

export default FarmerPaymentSuccessPage;
