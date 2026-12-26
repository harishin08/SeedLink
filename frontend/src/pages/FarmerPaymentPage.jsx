import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { useAuth } from '../context/AuthContext';
import {
  createRazorpayOrder,
  getPaymentByCheckoutGroup,
  recordRazorpayFailure,
  selectCodForCheckout,
  verifyRazorpayPayment,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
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
 * Bilingual Farmer Payment Page (/farmer/payment/:checkoutGroupId).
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
      if (['paid', 'refunded', 'partially_refunded'].includes(res.payment?.status)) {
        navigate(
          `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(
            checkoutGroupId
          )}`,
          { replace: true }
        );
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
          'ఆన్‌లైన్ పేమెంట్ విండో తెరవలేకపోయాము. దయచేసి సరుకు వచ్చిన తర్వాత నగదు ఎంచుకోండి • Could not open Razorpay window. You can choose Cash on Delivery.'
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
        theme: { color: '#15803d' },
        handler: async (response) => {
          try {
            await verifyRazorpayPayment({
              checkoutGroupId,
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
            });
            navigate(
              `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(
                checkoutGroupId
              )}`,
              { replace: true }
            );
          } catch (verifyErr) {
            await recordRazorpayFailure({
              checkoutGroupId,
              errorCode: 'VERIFY_FAILED',
              errorDescription: verifyErr.message || 'Payment verification failed.',
            }).catch(() => {});
            navigate(
              `/farmer/payment/failed?checkoutGroupId=${encodeURIComponent(
                checkoutGroupId
              )}`,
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
              'పేమెంట్ పూర్తి కాకముందే మూసివేశారు. మళ్ళీ ప్రయత్నించండి లేదా నగదు ఎంచుకోండి.'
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
          `/farmer/payment/failed?checkoutGroupId=${encodeURIComponent(
            checkoutGroupId
          )}`,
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
        `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(
          checkoutGroupId
        )}&method=cod`,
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
          <LoadingSpinner label="పేమెంట్ పేజీ లోడ్ అవుతోంది... Loading payment..." size="lg" />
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
        <PageVoiceBanner
          speechId="payment-page-guide"
          titleTe="డబ్బు ఎలా చెల్లించాలో తెలుగులో వినండి"
          titleEn="Listen to Payment Instructions in Telugu"
          voiceText={`మీరు మొత్తం ${grandTotal} రూపాయలు చెల్లించాలి. ఇప్పుడే ఫోన్ పే, గూగుల్ పే లేదా కార్డు ద్వారా చెల్లించడానికి ఆకుపచ్చ బటన్ నొక్కండి. లేదా సరుకు ఇంటికి వచ్చిన తర్వాత నగదు ఇవ్వడానికి క్యాష్ ఆన్ డెలివరీ బటన్ నొక్కండి.`}
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.payments.src}
              alt={FARMER_VISUALS.payments.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                చెల్లింపు పూర్తి చేయండి • Complete Payment
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Checkout ID: <strong className="text-slate-900">{checkoutGroupId}</strong>
              </p>
            </div>
          </div>

          <PaymentStatusBadge status={payment.status || 'pending'} bilingual />
        </section>

        {error && (
          <Notification
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        <section className="rounded-2xl border-2 border-green-200 bg-green-50/70 p-6">
          <p className="text-xs font-extrabold uppercase tracking-wider text-green-900">
            చెల్లించాల్సిన మొత్తం • Total Amount ({orders.length} Orders)
          </p>
          <p className="mt-1 text-3xl font-extrabold text-green-950">
            {formatPrice(grandTotal)}
          </p>

          <div className="mt-4 space-y-2">
            {orders.map((ord) => (
              <div
                key={ord._id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-extrabold text-slate-900">{ord.orderNumber}</p>
                  <p className="text-xs text-slate-600">
                    {ord.supplier?.supplierDetails?.businessName ||
                      ord.supplierSnapshot?.businessName}{' '}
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

        <section className="grid gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-green-300 bg-white p-6 shadow-xs">
            <div>
              <img
                src={FARMER_VISUALS.payments.src}
                alt={FARMER_VISUALS.payments.alt}
                className="aspect-[16/9] w-full rounded-xl border border-green-100 object-cover"
              />
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                ఆన్‌లైన్ లో చెల్లించండి • Pay Online Now
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                PhonePe, Google Pay, Paytm, Card, లేదా NetBanking ద్వారా సురక్షితంగా చెల్లించండి.
              </p>
            </div>

            <button
              type="button"
              disabled={processingOnline || processingCod || orders.length === 0}
              onClick={handlePayOnline}
              className="mt-6 min-h-[54px] w-full rounded-xl bg-green-700 px-5 py-3.5 text-base font-extrabold text-white shadow-xs transition hover:bg-green-800 disabled:opacity-60 cursor-pointer"
            >
              {processingOnline
                ? 'తెరుస్తున్నాము... Opening Razorpay...'
                : `Pay ${formatPrice(grandTotal)} Online`}
            </button>
          </div>

          <div className="flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-amber-200 bg-white p-6 shadow-xs">
            <div>
              <img
                src={FARMER_VISUALS.deliveryTracking.src}
                alt={FARMER_VISUALS.deliveryTracking.alt}
                className="aspect-[16/9] w-full rounded-xl border border-amber-100 object-cover"
              />
              <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                సరుకు వచ్చిన తర్వాత నగదు • Cash on Delivery
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                సరుకు మీ ఇంటికి వచ్చిన తర్వాత నేరుగా డబ్బు చెల్లించండి.
              </p>
            </div>

            <button
              type="button"
              disabled={processingOnline || processingCod || orders.length === 0}
              onClick={() => setCodConfirmOpen(true)}
              className="mt-6 min-h-[54px] w-full rounded-xl border-2 border-green-700 bg-white px-5 py-3.5 text-base font-extrabold text-green-900 transition hover:bg-green-50 disabled:opacity-60 cursor-pointer"
            >
              {processingCod ? 'సేవ్ అవుతోంది...' : 'Pay Cash on Delivery'}
            </button>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-center gap-5">
          <Link
            to="/farmer/payments"
            className="text-sm font-bold text-green-800 hover:underline"
          >
            చెల్లింపు చరిత్ర • Payment History
          </Link>
          <Link
            to="/farmer/orders"
            className="text-sm font-bold text-slate-700 hover:text-green-800 hover:underline"
          >
            &larr; నా ఆర్డర్లు చూడండి • Go to My Orders
          </Link>
        </div>
      </div>

      <ConfirmModal
        open={codConfirmOpen}
        title="డెలివరీ తర్వాత నగదు చెల్లిస్తారా? • Confirm Cash on Delivery"
        message={`సరుకు మీ ఇంటికి వచ్చిన తర్వాత ${formatPrice(
          grandTotal
        )} నగదు చెల్లించాలి. కొనసాగాలా?`}
        confirmLabel="Yes, Use Cash on Delivery"
        cancelLabel="వద్దు • Back"
        loading={processingCod}
        onConfirm={handleConfirmCod}
        onCancel={() => setCodConfirmOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerPaymentPage;
