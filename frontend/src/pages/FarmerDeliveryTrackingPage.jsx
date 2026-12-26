import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import DeliveryStatusBadge from '../components/DeliveryStatusBadge';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import TeluguVoiceButton, {
  PageVoiceBanner,
} from '../components/TeluguVoiceButton';
import {
  confirmDelivery,
  getDeliveries,
  getDeliveryByOrderId,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

const TIMELINE_STEPS = [
  { key: 'pending', labelTe: 'ఆర్డర్ నమోదైంది', labelEn: 'Order Placed' },
  { key: 'assigned', labelTe: 'వ్యక్తి నియామకం', labelEn: 'Assigned' },
  { key: 'picked_up', labelTe: 'తీసుకున్నారు', labelEn: 'Picked Up' },
  { key: 'in_transit', labelTe: 'దారిలో ఉంది', labelEn: 'On the Way' },
  { key: 'out_for_delivery', labelTe: 'ఇంటికి వస్తోంది', labelEn: 'Out for Delivery' },
  { key: 'delivered', labelTe: 'అందింది', labelEn: 'Delivered' },
];

const getStepIndex = (status) => TIMELINE_STEPS.findIndex((s) => s.key === status);

/**
 * Bilingual Farmer Delivery Tracking Page (/farmer/deliveries and /farmer/orders/:orderId/delivery).
 */
function FarmerDeliveryTrackingPage() {
  const { orderId } = useParams();
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      if (orderId) {
        const res = await getDeliveryByOrderId(orderId);
        setDeliveries(res.delivery ? [res.delivery] : []);
      } else {
        const res = await getDeliveries({ limit: 25 });
        setDeliveries(res.deliveries || []);
      }
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load delivery tracking information.',
      });
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const handleConfirmReceipt = async () => {
    if (!confirmTarget) return;
    setConfirming(true);
    try {
      const res = await confirmDelivery(confirmTarget._id, {
        note: 'Order received and confirmed by farmer.',
      });
      setNotification({ type: 'success', text: res.message });
      setConfirmTarget(null);
      await loadDeliveries();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to confirm delivery receipt.',
      });
      setConfirmTarget(null);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="delivery-guide"
          titleTe="మీ సరుకు డెలివరీ ఎక్కడికి వచ్చిందో తెలుగులో వినండి"
          titleEn="Listen to Delivery Tracking Guide in Telugu"
          voiceText="ఈ పేజీలో మీ ఆర్డర్ ఎక్కడికి వచ్చిందో 6 దశలలో చూడవచ్చు. డెలివరీ వ్యక్తి పేరు, ఫోన్ నంబర్ మరియు ట్రాకింగ్ నంబర్ కూడా ఇక్కడే కనిపిస్తాయి. సరుకు మీ చేతికి అందిన తర్వాత సరుకు అందింది బటన్ నొక్కండి."
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.deliveryTracking.src}
              alt={FARMER_VISUALS.deliveryTracking.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                {orderId
                  ? 'ఆర్డర్ డెలివరీ ట్రాకింగ్ • Track Order Delivery'
                  : 'డెలివరీ ట్రాకింగ్ • My Deliveries'}
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                సరుకు వచ్చే సమయం, ట్రాకింగ్ నంబర్ మరియు డెలివరీ ఫోన్ వివరాలు.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {orderId && (
              <Link
                to="/farmer/deliveries"
                className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
              >
                అన్ని డెలివరీలు • All Deliveries
              </Link>
            )}
            <Link
              to="/farmer/orders"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
            >
              <img
                src={FARMER_VISUALS.myOrders.src}
                alt={FARMER_VISUALS.myOrders.alt}
                className="h-5 w-7 rounded object-cover border border-white/60"
              />
              <span>నా ఆర్డర్లు • My Orders</span>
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

        {loading ? (
          <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="డెలివరీ వివరాలు లోడ్ అవుతున్నాయి... Loading delivery..." />
          </div>
        ) : deliveries.length === 0 ? (
          <section className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <img
              src={FARMER_VISUALS.deliveryTracking.src}
              alt={FARMER_VISUALS.deliveryTracking.alt}
              className="mx-auto h-28 w-40 rounded-2xl border border-green-200 object-cover"
            />
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              డెలివరీలు లేవు • No Deliveries Yet
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              మీరు ఆర్డర్ చేసిన తర్వాత డెలివరీ వివరాలు ఇక్కడ కనిపిస్తాయి.
            </p>
            <Link
              to="/farmer/products"
              className="mt-4 inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-green-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-green-800"
            >
              <img
                src={FARMER_VISUALS.buyProducts.src}
                alt={FARMER_VISUALS.buyProducts.alt}
                className="h-6 w-8 rounded object-cover border border-white/60"
              />
              <span>సరుకులు కొనండి • Browse Marketplace</span>
            </Link>
          </section>
        ) : (
          <div className="space-y-6">
            {deliveries.map((del) => {
              const orderStatus = del.order?.status;
              const isOrderClosed = ['cancelled', 'rejected'].includes(orderStatus);
              const currentIdx = getStepIndex(del.status);
              const canConfirmReceipt =
                ['out_for_delivery', 'delivered'].includes(del.status) &&
                !del.farmerReceiptConfirmation?.confirmed &&
                !isOrderClosed;
              const delVoice = `ఆర్డర్ నంబర్ ${del.orderNumber}. డెలివరీ స్థితి ${del.status.replace(
                /_/g,
                ' '
              )}. ${
                del.partnerName
                  ? `డెలివరీ సంస్థ ${del.partnerName}. వ్యక్తి ${del.assignedPerson}. ఫోన్ నంబర్ ${del.partnerContact}.`
                  : 'డెలివరీ వ్యక్తి ఇంకా నియమించబడలేదు.'
              }`;

              return (
                <article
                  key={del._id}
                  className="space-y-5 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          Order {del.orderNumber}
                        </h2>
                        {isOrderClosed ? (
                          <span className="inline-flex items-center rounded-full border border-red-300 bg-red-100 px-3 py-1 text-xs font-bold capitalize text-red-900">
                            {orderStatus === 'rejected'
                              ? 'తిరస్కరించబడింది • Order Rejected'
                              : 'రద్దు చేయబడింది • Order Cancelled'}
                          </span>
                        ) : (
                          <DeliveryStatusBadge status={del.status} bilingual />
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        వ్యాపారి • Supplier:{' '}
                        <strong className="text-slate-900">
                          {del.supplier?.supplierDetails?.businessName ||
                            del.supplier?.fullName ||
                            'Verified Supplier'}
                        </strong>
                        {del.order?.orderTotal !== undefined && (
                          <> &bull; {formatPrice(del.order.orderTotal)}</>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <TeluguVoiceButton
                        speechId={`del-voice-${del._id}`}
                        text={delVoice}
                        compact
                        label="వినండి"
                        stopLabel="ఆపండి"
                      />

                      {canConfirmReceipt && (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(del)}
                          className="min-h-[46px] rounded-xl bg-green-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-green-800 cursor-pointer"
                        >
                          సరుకు అందింది • Confirm Order Received
                        </button>
                      )}
                      {del.farmerReceiptConfirmation?.confirmed && (
                        <span className="rounded-xl border border-green-300 bg-green-50 px-3.5 py-2 text-xs font-extrabold text-green-900">
                          ✓ సరుకు అందింది • Receipt Confirmed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Visual 6-step Timeline */}
                  {isOrderClosed ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-semibold text-red-900">
                      {orderStatus === 'rejected'
                        ? 'వ్యాపారి ఈ ఆర్డర్‌ను తిరస్కరించారు కాబట్టి డెలివరీ లేదు • Delivery closed because the supplier rejected this order.'
                        : 'ఈ ఆర్డర్ రద్దు చేయబడింది కాబట్టి డెలివరీ లేదు • Delivery closed because this order was cancelled.'}
                    </div>
                  ) : !['failed', 'returned'].includes(del.status) ? (
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const completed = currentIdx >= idx;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-xl border-2 p-3 text-center text-xs ${
                              completed
                                ? 'border-green-400 bg-green-50 text-green-950'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                            }`}
                          >
                            <div
                              className={`mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                                completed
                                  ? 'bg-green-700 text-white'
                                  : 'bg-slate-200 text-slate-600'
                              }`}
                            >
                              {completed ? '✓' : idx + 1}
                            </div>
                            <p className="font-extrabold">{step.labelTe}</p>
                            <p className="text-[10px] font-semibold">
                              {step.labelEn}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
                      <strong>డెలివరీ సమాచారం • Delivery Update:</strong>{' '}
                      <DeliveryStatusBadge status={del.status} bilingual />
                    </div>
                  )}

                  {/* Tracking & Partner Info */}
                  <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="font-bold text-slate-500">
                        ట్రాకింగ్ నంబర్ • Tracking #
                      </dt>
                      <dd className="mt-0.5 font-extrabold text-slate-900">
                        {del.trackingNumber || 'త్వరలో వస్తుంది • Pending'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold text-slate-500">
                        డెలివరీ సంస్థ • Partner
                      </dt>
                      <dd className="mt-0.5 font-extrabold text-slate-900">
                        {del.partnerName || 'త్వరలో నియమిస్తారు • Pending'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold text-slate-500">
                        డెలివరీ వ్యక్తి • Person &amp; Phone
                      </dt>
                      <dd className="mt-0.5 font-extrabold text-slate-900">
                        {del.assignedPerson
                          ? `${del.assignedPerson} (${del.partnerContact || 'N/A'})`
                          : 'Pending'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-bold text-slate-500">
                        వచ్చే తేదీ • Estimated Date
                      </dt>
                      <dd className="mt-0.5 font-extrabold text-slate-900">
                        {del.estimatedDeliveryDate
                          ? formatDate(del.estimatedDeliveryDate)
                          : 'త్వరలో తెలుస్తుంది • Soon'}
                      </dd>
                    </div>
                  </dl>

                  {del.history?.length > 0 && (
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        ప్రతి దశ వివరాలు • Delivery Updates
                      </p>
                      <ul className="mt-2 divide-y divide-slate-100 text-xs">
                        {del.history.map((h, i) => (
                          <li
                            key={`${del._id}-hist-${i}`}
                            className="flex flex-wrap items-center justify-between gap-2 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <DeliveryStatusBadge status={h.status} bilingual />
                              <span className="text-slate-700">{h.note}</span>
                            </div>
                            <span className="text-slate-500">
                              {formatDate(h.timestamp)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(confirmTarget)}
        title="సరుకు అందిందా? • Confirm Order Received"
        message={`ఆర్డర్ ${confirmTarget?.orderNumber} లోని సరుకులన్నీ మీకు సురక్షితంగా అందాయా? Did you receive all items?`}
        confirmLabel="Yes, I Received My Order"
        cancelLabel="ఇంకా లేదు • Not Yet"
        confirmTone="success"
        loading={confirming}
        onConfirm={handleConfirmReceipt}
        onCancel={() => setConfirmTarget(null)}
      />
    </FarmerLayout>
  );
}

export default FarmerDeliveryTrackingPage;
