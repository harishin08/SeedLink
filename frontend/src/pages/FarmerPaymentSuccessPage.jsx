import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { getPaymentByCheckoutGroup } from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Payment Confirmation & Order Success Page (/farmer/payment/success).
 * Always verifies payment state from the backend database rather than trusting query parameters.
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
  const isCod = payment?.paymentMethod === 'cod';

  return (
    <FarmerLayout>
      {loading ? (
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Verifying your payment record..." size="lg" />
        </div>
      ) : error || !payment ? (
        <div className="mx-auto max-w-2xl space-y-4">
          <Notification
            type="error"
            message={error || 'Payment record could not be loaded.'}
          />
          <Link
            to="/farmer/orders"
            className="inline-block rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
          >
            Go to My Orders
          </Link>
        </div>
      ) : (
        <section className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-green-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-100 text-green-700">
              <svg
                className="h-8 w-8"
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
              <span className="text-xs font-bold uppercase tracking-wider text-green-700">
                {isPaid
                  ? 'Payment Confirmed'
                  : isCod
                  ? 'Cash on Delivery Confirmed'
                  : 'Payment Status Update'}
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                {isPaid
                  ? 'Thank You! Your Payment Was Received'
                  : isCod
                  ? 'Your Cash on Delivery Order Is Confirmed'
                  : 'Your Payment Is Being Checked'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Checkout ID: <strong>{payment.checkoutGroupId}</strong> &bull;
                Amount: <strong>{formatPrice(payment.amount)}</strong>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <PaymentStatusBadge status={payment.status} />
                {payment.razorpayPaymentId && (
                  <span className="text-xs text-slate-500">
                    Transaction Ref: {payment.razorpayPaymentId}
                  </span>
                )}
                {payment.paidAt && (
                  <span className="text-xs text-slate-500">
                    Paid on {formatDate(payment.paidAt)}
                  </span>
                )}
              </div>
            </div>
          </div>

          {!isPaid && !isCod && (
            <Notification
              type="warning"
              message="Your online payment is not yet marked as paid. If money was deducted, please refresh shortly or retry payment."
            />
          )}

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
              Your Supplier Orders ({orders.length})
            </h2>
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50/40 p-4"
              >
                <div>
                  <p className="font-bold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-600">
                    {ord.supplier?.supplierDetails?.businessName ||
                      ord.supplierSnapshot?.businessName}{' '}
                    &bull; {formatPrice(ord.orderTotal)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    to={`/farmer/orders/${ord._id}/delivery`}
                    className="rounded-xl bg-green-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-green-800"
                  >
                    Track Delivery
                  </Link>
                  <Link
                    to={`/farmer/orders/${ord._id}`}
                    className="rounded-xl border border-green-700 bg-white px-3.5 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
                  >
                    View Order
                  </Link>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <Link
              to="/farmer/deliveries"
              className="rounded-xl bg-green-700 px-5 py-3 text-sm font-semibold text-white hover:bg-green-800"
            >
              Track All Deliveries
            </Link>
            <Link
              to="/farmer/invoices"
              className="rounded-xl border border-green-700 bg-white px-5 py-3 text-sm font-semibold text-green-700 hover:bg-green-50"
            >
              Download Invoices
            </Link>
            <Link
              to="/farmer/orders"
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              My Orders
            </Link>
          </div>
        </section>
      )}
    </FarmerLayout>
  );
}

export default FarmerPaymentSuccessPage;
