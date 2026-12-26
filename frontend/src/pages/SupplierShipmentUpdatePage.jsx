import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import DeliveryStatusBadge from '../components/DeliveryStatusBadge';
import InputField from '../components/InputField';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import SupplierLayout from '../components/SupplierLayout';
import { getDeliveryById, updateSupplierShipment } from '../services/api';
import { formatDate } from '../utils/productHelpers';

/**
 * Supplier Shipment Preparation & Tracking View (/supplier/deliveries/:id).
 */
function SupplierShipmentUpdatePage() {
  const { id } = useParams();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState(null);

  const [readyForPickup, setReadyForPickup] = useState(true);
  const [packageCount, setPackageCount] = useState(1);
  const [weightNote, setWeightNote] = useState('');
  const [dispatchNotes, setDispatchNotes] = useState('');

  const loadDelivery = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDeliveryById(id);
      const del = res.delivery;
      setDelivery(del);
      if (del?.shipmentPreparation) {
        setReadyForPickup(Boolean(del.shipmentPreparation.readyForPickup ?? true));
        setPackageCount(del.shipmentPreparation.packageCount || 1);
        setWeightNote(del.shipmentPreparation.weightNote || '');
        setDispatchNotes(del.shipmentPreparation.dispatchNotes || '');
      }
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load shipment details.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDelivery();
  }, [loadDelivery]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotification(null);
    try {
      const res = await updateSupplierShipment(id, {
        readyForPickup,
        packageCount: Number(packageCount),
        weightNote,
        dispatchNotes,
      });
      setDelivery(res.delivery);
      setNotification({ type: 'success', text: res.message });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to update shipment preparation.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SupplierLayout>
        <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Loading shipment details..." size="lg" />
        </div>
      </SupplierLayout>
    );
  }

  if (!delivery) {
    return (
      <SupplierLayout>
        <div className="space-y-4">
          <Notification
            type="error"
            message={notification?.text || 'Delivery record not found.'}
          />
          <Link
            to="/supplier/deliveries"
            className="inline-block rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white"
          >
            &larr; Back to Deliveries
          </Link>
        </div>
      </SupplierLayout>
    );
  }

  const addr = delivery.order?.deliveryAddress || {};
  const isOrderMissing = !delivery.order?._id;
  const canPrep =
    !isOrderMissing &&
    !['cancelled', 'rejected', 'pending'].includes(delivery.order?.status) &&
    !['delivered', 'returned'].includes(delivery.status);

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/supplier/deliveries"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            &larr; Back to Supplier Deliveries
          </Link>
          <DeliveryStatusBadge status={delivery.status} />
        </div>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h1 className="text-2xl font-extrabold text-slate-900">
            Shipment Preparation — Order {delivery.orderNumber}
          </h1>
          <p className="mt-1 text-xs text-slate-600">
            Order Status: <strong className="capitalize">{delivery.order?.status}</strong>{' '}
            &bull; Tracking Number:{' '}
            <strong>{delivery.trackingNumber || 'Pending Admin Assignment'}</strong>
          </p>

          <dl className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-3">
            <div>
              <dt className="font-semibold text-slate-500">Recipient</dt>
              <dd className="mt-0.5 font-bold text-slate-900">
                {addr.recipientName} ({addr.phoneNumber})
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Delivery Address</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">
                {addr.addressLine}, {addr.district}, {addr.state} - {addr.pincode}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-slate-500">Assigned Partner</dt>
              <dd className="mt-0.5 font-bold text-slate-900">
                {delivery.partnerName
                  ? `${delivery.partnerName} (${delivery.assignedPerson})`
                  : 'Awaiting Admin Assignment'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900">
            Mark Ready for Pickup &amp; Packaging Details
          </h2>

          {!canPrep ? (
            <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
              {isOrderMissing
                ? 'Shipment preparation is locked because the associated order record is no longer available.'
                : delivery.order?.status === 'pending'
                ? 'Please accept the order on the Orders page before marking it ready for pickup.'
                : `Shipment preparation is locked because order status is '${delivery.order?.status}' and delivery status is '${delivery.status}'.`}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-green-100 bg-green-50/50 p-3.5">
                <input
                  id="readyForPickup"
                  type="checkbox"
                  checked={readyForPickup}
                  onChange={(e) => setReadyForPickup(e.target.checked)}
                  className="h-4 w-4 accent-green-700"
                />
                <label
                  htmlFor="readyForPickup"
                  className="text-sm font-semibold text-slate-900"
                >
                  Mark shipment as Ready for Pickup
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <InputField
                  label="Number of Packages"
                  name="packageCount"
                  type="number"
                  required
                  value={packageCount}
                  onChange={(e) => setPackageCount(e.target.value)}
                />
                <InputField
                  label="Total Weight / Packaging Note"
                  name="weightNote"
                  value={weightNote}
                  onChange={(e) => setWeightNote(e.target.value)}
                  placeholder="e.g., 2 sealed sacks, 25 kg total"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Pickup / Dispatch Instructions (Optional)
                </label>
                <textarea
                  rows={3}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="e.g., Pickup gate open 9 AM - 5 PM, keep seeds dry."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-green-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Shipment Details'}
              </button>
            </form>
          )}
        </section>

        {delivery.history?.length > 0 && (
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Delivery &amp; Dispatch History
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {delivery.history.map((h, i) => (
                <li
                  key={`hist-${i}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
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
          </section>
        )}
      </div>
    </SupplierLayout>
  );
}

export default SupplierShipmentUpdatePage;
