import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { getPaymentByCheckoutGroup, selectCodForCheckout } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatPrice } from '../utils/productHelpers';

/**
 * Reassuring bilingual Payment Failed Page (/farmer/payment/failed).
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
        if (!active) return;
        if (['paid', 'refunded', 'partially_refunded'].includes(res.payment?.status)) {
          navigate(
            `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(
              checkoutGroupId
            )}`,
            { replace: true }
          );
          return;
        }
        setData(res);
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
  }, [checkoutGroupId, navigate]);

  const handleSwitchToCod = async () => {
    setSwitchingCod(true);
    try {
      await selectCodForCheckout(checkoutGroupId);
      setCodOpen(false);
      navigate(
        `/farmer/payment/success?checkoutGroupId=${encodeURIComponent(
          checkoutGroupId
        )}&method=cod`,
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
          <LoadingSpinner label="వివరాలు చూస్తున్నాము... Checking payment status..." />
        </div>
      ) : (
        <div className="mx-auto max-w-2xl space-y-6">
          <PageVoiceBanner
            speechId="pay-failed-guide"
            titleTe="చెల్లింపు పూర్తి కాలేదు — కంగారు పడకండి, వినండి"
            titleEn="Payment Not Completed — Listen in Telugu"
            voiceText="కంగారు పడకండి. మీ సరుకులు సురక్షితంగా ఉన్నాయి. మీరు మళ్ళీ ఆన్‌లైన్ లో ప్రయత్నించవచ్చు లేదా సరుకు ఇంటికి వచ్చిన తర్వాత నగదు ఇవ్వడానికి క్యాష్ ఆన్ డెలివరీ ఎంచుకోవచ్చు."
          />

          <section className="space-y-6 rounded-2xl border-2 border-red-200 bg-white p-6 shadow-xs sm:p-8">
            <div className="flex items-start gap-4">
              <img
                src={FARMER_VISUALS.payments.src}
                alt={FARMER_VISUALS.payments.alt}
                className="h-16 w-24 shrink-0 rounded-2xl border-2 border-red-200 object-cover"
              />
              <div>
                <span className="text-xs font-extrabold uppercase tracking-wider text-red-700">
                  చెల్లింపు విఫలమైంది • Payment Not Completed
                </span>
                <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
                  మీ చెల్లింపు పూర్తి కాలేదు • Payment Could Not Be Completed
                </h1>
                <p className="mt-1.5 text-sm font-medium text-slate-700">
                  మీ సరుకులు భద్రంగా ఉన్నాయి. దయచేసి మళ్ళీ ప్రయత్నించండి లేదా డెలివరీ తర్వాత నగదు ఎంచుకోండి.
                </p>
              </div>
            </div>

            {error && <Notification type="error" message={error} />}

            {data?.payment && (
              <div className="rounded-xl border border-red-100 bg-red-50/60 p-4 text-sm text-red-950">
                <p>
                  <strong>Checkout ID:</strong> {data.payment.checkoutGroupId}
                </p>
                <p>
                  <strong>మొత్తం • Amount:</strong> {formatPrice(data.payment.amount)}
                </p>
                {data.payment.failureReason && (
                  <p className="mt-1 text-xs">
                    <strong>కారణం • Reason:</strong> {data.payment.failureReason}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              {checkoutGroupId && (
                <>
                  <Link
                    to={`/farmer/payment/${encodeURIComponent(checkoutGroupId)}`}
                    className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-xl bg-green-700 px-5 py-3.5 text-center text-sm font-extrabold text-white hover:bg-green-800"
                  >
                    <img
                      src={FARMER_VISUALS.payments.src}
                      alt={FARMER_VISUALS.payments.alt}
                      className="h-6 w-8 rounded object-cover border border-white/60"
                    />
                    <span>మళ్ళీ ప్రయత్నించండి • Try Online Again</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setCodOpen(true)}
                    className="min-h-[54px] flex-1 rounded-xl border-2 border-green-700 bg-white px-5 py-3.5 text-sm font-extrabold text-green-900 hover:bg-green-50 cursor-pointer"
                  >
                    డెలివరీ తర్వాత నగదు • Switch to COD
                  </button>
                </>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 text-center">
              <Link
                to="/farmer/orders"
                className="text-sm font-bold text-slate-700 hover:text-green-800 hover:underline"
              >
                నా ఆర్డర్లు చూడండి • View My Orders
              </Link>
            </div>
          </section>
        </div>
      )}

      <ConfirmModal
        open={codOpen}
        title="క్యాష్ ఆన్ డెలివరీ ఎంచుకోవాలా? • Switch to Cash on Delivery"
        message="సరుకు మీ ఇంటికి వచ్చిన తర్వాత నగదు రూపంలో చెల్లించాలనుకుంటున్నారా?"
        confirmLabel="అవును • Confirm Cash on Delivery"
        cancelLabel="వద్దు • Cancel"
        loading={switchingCod}
        onConfirm={handleSwitchToCod}
        onCancel={() => setCodOpen(false)}
      />
    </FarmerLayout>
  );
}

export default FarmerPaymentFailedPage;
