import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import DeliveryStatusBadge from '../components/DeliveryStatusBadge';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import {
  confirmDelivery,
  getDeliveries,
  getDeliveryByOrderId,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const TIMELINE_STEPS = [
  { key: 'pending', label: 'Order Placed' },
  { key: 'assigned', label: 'Partner Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'On the Way' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
];

const getStepIndex = (status) => {
  const idx = TIMELINE_STEPS.findIndex((s) => s.key === status);
  return idx;
};

/**
 * Farmer Delivery Tracking Page (/farmer/deliveries and /farmer/orders/:orderId/delivery).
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
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Delivery Tracking
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              {orderId ? 'Track Your Order Delivery' : 'My Deliveries'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Check delivery progress, tracking numbers, and delivery partner
              contact details for your orders.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {orderId && (
              <Link
                to="/farmer/deliveries"
                className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
              >
                All Deliveries
              </Link>
            )}
            <Link
              to="/farmer/orders"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              My Orders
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
            <LoadingSpinner label="Loading delivery status..." />
          </div>
        ) : deliveries.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Deliveries Yet
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Once you place an order, its delivery updates and tracking number
              will appear here.
            </p>
            <Link
              to="/farmer/products"
              className="mt-4 inline-block rounded-xl bg-green-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
            >
              Browse Marketplace
            </Link>
          </section>
        ) : (
          <div className="space-y-6">
            {deliveries.map((del) => {
              const currentIdx = getStepIndex(del.status);
              const canConfirmReceipt =
                ['out_for_delivery', 'delivered'].includes(del.status) &&
                !del.farmerReceiptConfirmation?.confirmed &&
                !['cancelled', 'rejected'].includes(del.order?.status);

              return (
                <article
                  key={del._id}
                  className="space-y-5 rounded-2xl border border-green-100 bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-extrabold text-slate-900">
                          Order {del.orderNumber}
                        </h2>
                        <DeliveryStatusBadge status={del.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Supplier:{' '}
                        <strong>
                          {del.supplier?.supplierDetails?.businessName ||
                            del.supplier?.fullName ||
                            'Verified Supplier'}
                        </strong>
                        {del.order?.orderTotal !== undefined && (
                          <> &bull; Total: {formatPrice(del.order.orderTotal)}</>
                        )}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {canConfirmReceipt && (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(del)}
                          className="rounded-xl bg-green-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-green-800 cursor-pointer"
                        >
                          Confirm Order Received
                        </button>
                      )}
                      {del.farmerReceiptConfirmation?.confirmed && (
                        <span className="rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-bold text-green-800">
                          Receipt Confirmed
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Visual Timeline */}
                  {!['failed', 'returned'].includes(del.status) ? (
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
                      {TIMELINE_STEPS.map((step, idx) => {
                        const completed = currentIdx >= idx;
                        return (
                          <div
                            key={step.key}
                            className={`rounded-xl border p-3 text-center text-xs ${
                              completed
                                ? 'border-green-300 bg-green-50 text-green-900'
                                : 'border-slate-200 bg-slate-50 text-slate-400'
                            }`}
                          >
                            <div
                              className={`mx-auto mb-1.5 flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                                completed
                                  ? 'bg-green-700 text-white'
                                  : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              {completed ? '✓' : idx + 1}
                            </div>
                            <p className="font-semibold">{step.label}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
                      <strong>Delivery Update:</strong> Delivery status is{' '}
                      <strong className="capitalize">{del.status}</strong>. Check
                      the activity log below for details.
                    </div>
                  )}

                  {/* Tracking & Partner Info */}
                  <dl className="grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <dt className="font-semibold text-slate-500">
                        Tracking Number
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-900">
                        {del.trackingNumber || 'Not assigned yet'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">
                        Delivery Partner
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-900">
                        {del.partnerName || 'Pending assignment'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">
                        Delivery Person &amp; Phone
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-900">
                        {del.assignedPerson
                          ? `${del.assignedPerson} (${del.partnerContact || 'N/A'})`
                          : 'Pending assignment'}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-slate-500">
                        Estimated Delivery Date
                      </dt>
                      <dd className="mt-0.5 font-bold text-slate-900">
                        {del.estimatedDeliveryDate
                          ? formatDate(del.estimatedDeliveryDate)
                          : 'Will be updated soon'}
                      </dd>
                    </div>
                  </dl>

                  {/* Timeline History */}
                  {del.history?.length > 0 && (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Delivery Updates
                      </p>
                      <ul className="mt-2 divide-y divide-slate-100 text-xs">
                        {del.history.map((h, i) => (
                          <li
                            key={`${del._id}-hist-${i}`}
                            className="flex flex-wrap items-center justify-between gap-2 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <DeliveryStatusBadge status={h.status} />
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
        title="Confirm Order Received"
        message={`Did you receive all items for order ${confirmTarget?.orderNumber}?`}
        confirmLabel="Yes, I Received My Order"
        loading={confirming}
        onConfirm={handleConfirmReceipt}
        onCancel={() => setConfirmTarget(null)}
      />
    </FarmerLayout>
  );
}

export default FarmerDeliveryTrackingPage;
