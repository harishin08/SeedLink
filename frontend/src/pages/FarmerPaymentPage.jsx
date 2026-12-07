import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { useAuth } from '../context/AuthContext';
import {
  createRazorpayOrder,
  getPaymentByCheckoutGroup,
  recordRazorpayFailure,
  selectCodForCheckout,
  verifyRazorpayPayment,
} from '../services/api';
import { formatPrice } from '../utils/productHelpers';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (typeof window !== 'undefined' && window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

/**
 * Simple, farmer-friendly Payment Page (/farmer/payment/:checkoutGroupId).
 */
function FarmerPaymentPage() {
  const { checkoutGroupId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [paymentData, setPaymentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processingOnline, setProcessingOnline] = useState(false);
  const [processingCod, setProcessingCod] = useState(false);
  const [codConfirmOpen, setCodConfirmOpen] = useState(false);
  const [error, setError] = useState('');

  const loadPaymentDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getPaymentByCheckoutGroup(checkoutGroupId);
      setPaymentData(res);
      if (res.payment?.status === 'paid') {
        navigate(`/farmer/payment/success?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}`, {
          replace: true,
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load payment details.');
    } finally {
      setLoading(false);
    }
  }, [checkoutGroupId, navigate]);

  useEffect(() => {
    loadPaymentDetails();
  }, [loadPaymentDetails]);

  const handlePayOnline = async () => {
    setProcessingOnline(true);
    setError('');
    try {
      const orderRes = await createRazorpayOrder(checkoutGroupId);
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded || !window.Razorpay) {
        setError(
          'Could not open Razorpay checkout window. Please check your internet connection or choose Cash on Delivery.'
        );
        setProcessingOnline(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: orderRes.keyId,
        amount: orderRes.amountInPaise,
        currency: orderRes.currency || 'INR',
        name: 'SeedLink',
        description: `Verified Seeds & Fertilizers (${checkoutGroupId})`,
        order_id: orderRes.razorpayOrderId,
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.mobileNumber || '',
        },
        theme: {
          color: '#15803d',
        },
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              checkoutGroupId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            navigate(
              `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}`,
              { replace: true }
            );
          } catch (verifyErr) {
            await recordRazorpayFailure({
              checkoutGroupId,
              errorCode: 'VERIFY_FAILED',
              errorDescription: verifyErr.message || 'Payment verification failed.',
            }).catch(() => {});
            navigate(
              `/farmer/payment/failed?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}`,
              { replace: true }
            );
          } finally {
            setProcessingOnline(false);
          }
        },
        modal: {
          ondismiss: async () => {
            await recordRazorpayFailure({
              checkoutGroupId,
              cancelled: true,
            }).catch(() => {});
            setProcessingOnline(false);
            setError(
              'Payment window was closed before completing payment. You can try again or switch to Cash on Delivery.'
            );
          },
        },
      });

      rzp.on('payment.failed', async (response) => {
        const errInfo = response?.error || {};
        await recordRazorpayFailure({
          checkoutGroupId,
          razorpayOrderId: orderRes.razorpayOrderId,
          errorCode: errInfo.code || 'PAYMENT_FAILED',
          errorDescription: errInfo.description || 'Payment failed at gateway.',
        }).catch(() => {});
        setProcessingOnline(false);
        navigate(
          `/farmer/payment/failed?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}`,
          { replace: true }
        );
      });

      rzp.open();
    } catch (err) {
      setError(err.message || 'Unable to start online payment.');
      setProcessingOnline(false);
    }
  };

  const handleConfirmCod = async () => {
    setProcessingCod(true);
    setError('');
    try {
      await selectCodForCheckout(checkoutGroupId);
      setCodConfirmOpen(false);
      navigate(
        `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(checkoutGroupId)}&method=cod`,
        { replace: true }
      );
    } catch (err) {
      setError(err.message || 'Unable to switch to Cash on Delivery.');
      setCodConfirmOpen(false);
    } finally {
      setProcessingCod(false);
    }
  };

  if (loading) {
    return (
      <FarmerLayout>
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Preparing secure payment page..." size="lg" />
        </div>
      </FarmerLayout>
    );
  }

  const orders = paymentData?.orders || [];
  const payment = paymentData?.payment || {};
  const grandTotal = paymentData?.grandTotal ?? payment.amount ?? 0;

  return (
    <FarmerLayout>
      <div className="mx-auto max-w-4xl space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Safe Payment
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Complete Payment for Your Order
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Checkout Reference: <strong className="text-slate-900">{checkoutGroupId}</strong>
            </p>
          </div>

          <PaymentStatusBadge status={payment.status || 'pending'} />
        </section>

        {error && (
          <Notification
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        {/* Total Amount Banner */}
        <section className="rounded-2xl border-2 border-green-200 bg-green-50/60 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-green-800">
                Total Amount to Pay ({orders.length} Supplier{' '}
                {orders.length === 1 ? 'Order' : 'Orders'})
              </p>
              <p className="mt-1 text-3xl font-extrabold text-green-900">
                {formatPrice(grandTotal)}
              </p>
              <p className="mt-1 text-xs text-green-800">
                One single payment covers all supplier orders in this checkout.
              </p>
            </div>
          </div>

          {/* Orders breakdown */}
          <div className="mt-4 space-y-2">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-100 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-500">
                    {ord.supplier?.supplierDetails?.businessName ||
                      ord.supplierSnapshot?.businessName ||
                      'Verified Supplier'}{' '}
                    &bull; {ord.items?.length || 0} item(s)
                  </p>
                </div>
                <span className="font-extrabold text-slate-900">
                  {formatPrice(ord.orderTotal)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Simple Farmer Payment Choices */}
        <section className="grid gap-5 md:grid-cols-2">
          {/* Razorpay Option */}
          <div className="flex flex-col justify-between rounded-2xl border border-green-200 bg-white p-6 shadow-xs">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-green-100 text-green-700">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                  />
                </svg>
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                Pay Online Now
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Use UPI (PhonePe, Google Pay, Paytm), Debit Card, or NetBanking
                with Razorpay secure checkout.
              </p>
            </div>

            <button
              type="button"
              disabled={processingOnline || processingCod || orders.length === 0}
              onClick={handlePayOnline}
              className="mt-6 w-full rounded-xl bg-green-700 px-5 py-3.5 text-base font-bold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
            >
              {processingOnline
                ? 'Opening Razorpay...'
                : `Pay ${formatPrice(grandTotal)} Online`}
            </button>
          </div>

          {/* COD Option */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div>
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                <svg
                  className="h-6 w-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h2 className="mt-4 text-xl font-bold text-slate-900">
                Cash on Delivery (COD)
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Pay cash directly when your seeds or fertilizers are delivered
                to your doorstep.
              </p>
            </div>

            <button
              type="button"
              disabled={processingOnline || processingCod || orders.length === 0}
              onClick={() => setCodConfirmOpen(true)}
              className="mt-6 w-full rounded-xl border-2 border-green-700 bg-white px-5 py-3.5 text-base font-bold text-green-800 transition hover:bg-green-50 disabled:opacity-60 cursor-pointer"
            >
              {processingCod ? 'Saving...' : 'Pay Cash on Delivery'}
            </button>
          </div>
        </section>

        <div className="text-center">
          <Link
            to="/farmer/orders"
            className="text-sm font-semibold text-slate-600 hover:text-green-700 hover:underline"
          >
            &larr; Go to My Orders
          </Link>
        </div>
      </div>

      <ConfirmModal
        open={codConfirmOpen}
        title="Confirm Cash on Delivery"
        message={`Do you want to pay ${formatPrice(
          grandTotal
        )} in cash when your order is delivered?`}
        confirmLabel="Yes, Use Cash on Delivery"
        cancelLabel="Back"
        loading={processingCod}
        onConfirm={handleConfirmCod}
        onCancel={() => setCodConfirmOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerPaymentPage;
