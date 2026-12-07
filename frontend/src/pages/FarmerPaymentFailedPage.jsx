import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { getPaymentByCheckoutGroup, selectCodForCheckout } from '../services/api';
import { formatPrice } from '../utils/productHelpers';

/**
 * Clear, reassuring Payment Failed Page (/farmer/payment/failed).
 */
function FarmerPaymentFailedPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const checkoutGroupId = searchParams.get('checkoutGroupId') || '';

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [codOpen, setCodOpen] = useState(false);
  const [switchingCod, setSwitchingCod] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!checkoutGroupId) {
      setLoading(false);
      return;
    }
    let active = true;
    const load = async () => {
      try {
        const res = await getPaymentByCheckoutGroup(checkoutGroupId);
        if (active) setData(res);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [checkoutGroupId]);

  const handleSwitchToCod = async () => {
    setSwitchingCod(true);
    try {
      await selectCodForCheckout(checkoutGroupId);
      setCodOpen(false);
      navigate(
        `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}&method=cod`,
        { replace: true }
      );
    } catch (err) {
      setError(err.message || 'Unable to switch to Cash on Delivery.');
      setCodOpen(false);
    } finally {
      setSwitchingCod(false);
    }
  };

  return (
    <FarmerLayout>
      {loading ? (
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Checking payment status..." />
        </div>
      ) : (
        <section className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-red-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-red-100 text-red-700">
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
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-red-700">
                Payment Not Completed
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                Your Payment Could Not Be Completed
              </h1>
              <p className="mt-1.5 text-sm text-slate-600">
                Don&apos;t worry — your order items are still saved. You can try
                paying online again or choose Cash on Delivery instead.
              </p>
            </div>
          </div>

          {error && <Notification type="error" message={error} />}

          {data?.payment && (
            <div className="rounded-xl border border-red-100 bg-red-50/60 p-4 text-sm text-red-900">
              <p>
                <strong>Checkout ID:</strong> {data.payment.checkoutGroupId}
              </p>
              <p>
                <strong>Order Amount:</strong> {formatPrice(data.payment.amount)}
              </p>
              {data.payment.failureReason && (
                <p className="mt-1 text-xs">
                  <strong>Reason:</strong> {data.payment.failureReason}
                </p>
              )}
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row">
            {checkoutGroupId && (
              <>
                <Link
                  to={`/farmer/payment/${encodeURIComponent(checkoutGroupId)}`}
                  className="flex-1 rounded-xl bg-green-700 px-5 py-3.5 text-center text-sm font-bold text-white hover:bg-green-800"
                >
                  Try Online Payment Again
                </Link>
                <button
                  type="button"
                  onClick={() => setCodOpen(true)}
                  className="flex-1 rounded-xl border-2 border-green-700 bg-white px-5 py-3.5 text-sm font-bold text-green-800 hover:bg-green-50 cursor-pointer"
                >
                  Switch to Cash on Delivery
                </button>
              </>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4 text-center">
            <Link
              to="/farmer/orders"
              className="text-sm font-semibold text-slate-600 hover:text-green-700 hover:underline"
            >
              View My Orders
            </Link>
          </div>
        </section>
      )}

      <ConfirmModal
        open={codOpen}
        title="Switch to Cash on Delivery"
        message="Would you like to pay in cash when your order is delivered?"
        confirmLabel="Confirm Cash on Delivery"
        loading={switchingCod}
        onConfirm={handleSwitchToCod}
        onCancel={() => setCodOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerPaymentFailedPage;
