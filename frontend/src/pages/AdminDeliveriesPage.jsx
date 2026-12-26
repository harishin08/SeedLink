import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import DeliveryStatusBadge from '../components/DeliveryStatusBadge';
import InputField from '../components/InputField';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import {
  assignDelivery,
  confirmDelivery,
  getDeliveries,
  updateDeliveryStatus,
} from '../services/api';
import { formatDate } from '../utils/productHelpers';

const DELIVERY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'failed', label: 'Failed' },
  { key: 'returned', label: 'Returned' },
];

const NEXT_STATUS_OPTIONS = {
  pending: ['assigned', 'picked_up', 'failed'],
  assigned: ['picked_up', 'in_transit', 'failed'],
  picked_up: ['in_transit', 'out_for_delivery', 'delivered', 'failed'],
  in_transit: ['out_for_delivery', 'delivered', 'failed'],
  out_for_delivery: ['delivered', 'failed'],
  failed: ['assigned', 'out_for_delivery', 'returned'],
};

/**
 * Admin Delivery Management Page (/admin/deliveries).
 */
function AdminDeliveriesPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [deliveries, setDeliveries] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  // Assign Modal State
  const [assignTarget, setAssignTarget] = useState(null);
  const [assignForm, setAssignForm] = useState({
    partnerName: '',
    assignedPerson: '',
    partnerContact: '',
    trackingNumber: '',
    estimatedDeliveryDate: '',
    note: '',
  });
  const [assigning, setAssigning] = useState(false);

  // Status Update Modal State
  const [statusTarget, setStatusTarget] = useState(null);
  const [nextStatus, setNextStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [statusLocation, setStatusLocation] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // History Detail Modal
  const [historyTarget, setHistoryTarget] = useState(null);

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDeliveries({
        status: statusFilter === 'all' ? '' : statusFilter,
        q,
        page,
        limit: 15,
      });
      setDeliveries(res.deliveries || []);
      setCounts(res.counts || {});
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 }
      );
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load deliveries.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, page]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  const openAssignModal = (del) => {
    setAssignTarget(del);
    setAssignForm({
      partnerName: del.partnerName || '',
      assignedPerson: del.assignedPerson || '',
      partnerContact: del.partnerContact || '',
      trackingNumber: del.trackingNumber || '',
      estimatedDeliveryDate: del.estimatedDeliveryDate
        ? String(del.estimatedDeliveryDate).slice(0, 10)
        : '',
      note: '',
    });
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget) return;
    setAssigning(true);
    setNotification(null);
    try {
      const res = await assignDelivery({
        deliveryId: assignTarget._id,
        ...assignForm,
      });
      setNotification({ type: 'success', text: res.message });
      setAssignTarget(null);
      await loadDeliveries();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to assign delivery.',
      });
    } finally {
      setAssigning(false);
    }
  };

  const openStatusModal = (del) => {
    const options = NEXT_STATUS_OPTIONS[del.status] || [];
    setStatusTarget(del);
    setNextStatus(options[0] || '');
    setStatusNote('');
    setStatusLocation('');
  };

  const handleStatusSubmit = async (e) => {
    e.preventDefault();
    if (!statusTarget || !nextStatus) return;
    setUpdatingStatus(true);
    setNotification(null);
    try {
      const res = await updateDeliveryStatus(statusTarget._id, {
        status: nextStatus,
        note: statusNote,
        location: statusLocation,
      });
      setNotification({ type: 'success', text: res.message });
      setStatusTarget(null);
      await loadDeliveries();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to update delivery status.',
      });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleAdminConfirmDelivery = async (del) => {
    setNotification(null);
    try {
      const res = await confirmDelivery(del._id, {
        note: 'Delivery confirmed by administrator.',
      });
      setNotification({ type: 'success', text: res.message });
      await loadDeliveries();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to confirm delivery.',
      });
    }
  };

  return (
    <DashboardLayout roleLabel="Admin Delivery Management">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              Internal Logistics Control
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Delivery Management
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Assign delivery partners, generate tracking numbers, manage failed
              attempts, and confirm deliveries.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Dashboard
            </Link>
            <Link
              to="/admin/payments"
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              Manage Payments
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

        {/* Filters */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {DELIVERY_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-green-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-green-50'
                  }`}
                >
                  {tab.label} ({counts[tab.key] ?? 0})
                </button>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setQ(searchInput.trim());
              setPage(1);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order number, tracking number, partner, or personnel..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Search
            </button>
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading platform deliveries..." />
          </div>
        ) : deliveries.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Deliveries Found
            </h2>
          </section>
        ) : (
          <div className="space-y-4">
            {deliveries.map((del) => {
              const orderStatus = del.order?.status;
              const isOrderMissing = !del.order?._id;
              const isOrderClosed =
                isOrderMissing || ['cancelled', 'rejected'].includes(orderStatus);
              const canAssign =
                !isOrderClosed && !['delivered', 'returned'].includes(del.status);
              const canUpdateStatus =
                !isOrderClosed &&
                (NEXT_STATUS_OPTIONS[del.status] || []).length > 0;
              const canConfirm =
                !isOrderClosed &&
                ['assigned', 'picked_up', 'in_transit', 'out_for_delivery'].includes(
                  del.status
                );
              const addr = del.order?.deliveryAddress || {};

              return (
                <article
                  key={del._id}
                  className="space-y-3 rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-base font-extrabold text-slate-900">
                          {del.orderNumber}
                        </span>
                        {['cancelled', 'rejected'].includes(orderStatus) ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-red-800">
                            Order {orderStatus}
                          </span>
                        ) : (
                          <DeliveryStatusBadge status={del.status} />
                        )}
                        {isOrderMissing && (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-semibold text-red-800">
                            Order Missing
                          </span>
                        )}
                        {del.shipmentPreparation?.readyForPickup && (
                          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-800">
                            Supplier Ready for Pickup
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Supplier:{' '}
                        <strong>
                          {del.supplier?.supplierDetails?.businessName ||
                            del.supplier?.fullName}
                        </strong>{' '}
                        &rarr; Farmer:{' '}
                        <strong>{del.farmer?.fullName || addr.recipientName}</strong>{' '}
                        ({addr.district}, {addr.state})
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Tracking:{' '}
                        <strong className="text-slate-800">
                          {del.trackingNumber || 'Not assigned'}
                        </strong>
                        {del.partnerName
                          ? ` • ${del.partnerName} (${del.assignedPerson}, ${del.partnerContact})`
                          : ''}
                        {del.estimatedDeliveryDate
                          ? ` • ETA: ${formatDate(del.estimatedDeliveryDate)}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setHistoryTarget(del)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        History ({del.history?.length || 0})
                      </button>

                      {canAssign && (
                        <button
                          type="button"
                          onClick={() => openAssignModal(del)}
                          className="rounded-xl border border-green-700 bg-white px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 cursor-pointer"
                        >
                          {del.partnerName ? 'Update Assignment' : 'Assign Delivery'}
                        </button>
                      )}

                      {canUpdateStatus && (
                        <button
                          type="button"
                          onClick={() => openStatusModal(del)}
                          className="rounded-xl border border-indigo-300 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                        >
                          Update Status
                        </button>
                      )}

                      {canConfirm && (
                        <button
                          type="button"
                          onClick={() => handleAdminConfirmDelivery(del)}
                          className="rounded-xl bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
                        >
                          Confirm Delivered
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </div>
        )}
      </div>

      {/* Assign Delivery Modal */}
      {assignTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Assign Delivery — {assignTarget.orderNumber}
            </h3>

            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-3">
              <InputField
                label="Delivery Partner Name"
                name="partnerName"
                required
                value={assignForm.partnerName}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, partnerName: e.target.value }))
                }
                placeholder="e.g., SeedLink Rural Logistics"
              />
              <InputField
                label="Delivery Personnel Name"
                name="assignedPerson"
                required
                value={assignForm.assignedPerson}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, assignedPerson: e.target.value }))
                }
                placeholder="e.g., Suresh Deshmukh"
              />
              <InputField
                label="Contact Mobile Number"
                name="partnerContact"
                required
                value={assignForm.partnerContact}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, partnerContact: e.target.value }))
                }
                placeholder="10-digit mobile number"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <InputField
                  label="Tracking Number (Auto if blank)"
                  name="trackingNumber"
                  value={assignForm.trackingNumber}
                  onChange={(e) =>
                    setAssignForm((p) => ({
                      ...p,
                      trackingNumber: e.target.value,
                    }))
                  }
                  placeholder="Optional custom tracking #"
                />
                <InputField
                  label="Estimated Delivery Date"
                  name="estimatedDeliveryDate"
                  type="date"
                  value={assignForm.estimatedDeliveryDate}
                  onChange={(e) =>
                    setAssignForm((p) => ({
                      ...p,
                      estimatedDeliveryDate: e.target.value,
                    }))
                  }
                />
              </div>
              <InputField
                label="Assignment Note (Optional)"
                name="note"
                value={assignForm.note}
                onChange={(e) =>
                  setAssignForm((p) => ({ ...p, note: e.target.value }))
                }
              />

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={assigning}
                  onClick={() => setAssignTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning}
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  {assigning ? 'Assigning...' : 'Save Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {statusTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Update Delivery Status — {statusTarget.orderNumber}
            </h3>

            <form onSubmit={handleStatusSubmit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Next Status
                </label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
                >
                  {(NEXT_STATUS_OPTIONS[statusTarget.status] || []).map((st) => (
                    <option key={st} value={st}>
                      {st.replace(/_/g, ' ').toUpperCase()}
                    </option>
                  ))}
                </select>
              </div>

              <InputField
                label="Location / Hub (Optional)"
                name="location"
                value={statusLocation}
                onChange={(e) => setStatusLocation(e.target.value)}
                placeholder="e.g., Pune Regional Hub"
              />

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Note {nextStatus === 'failed' ? '(Required)' : '(Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Enter delivery update or failure reason..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={updatingStatus}
                  onClick={() => setStatusTarget(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updatingStatus}
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  {updatingStatus ? 'Updating...' : 'Update Status'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">
                Delivery History — {historyTarget.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setHistoryTarget(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Close
              </button>
            </div>

            <ul className="mt-4 divide-y divide-slate-100 text-xs">
              {(historyTarget.history || []).map((h, i) => (
                <li key={`h-${i}`} className="space-y-1 py-2.5">
                  <div className="flex items-center justify-between">
                    <DeliveryStatusBadge status={h.status} />
                    <span className="text-slate-500">
                      {formatDate(h.timestamp)}
                    </span>
                  </div>
                  <p className="text-slate-700">{h.note}</p>
                  {h.location && (
                    <p className="text-slate-500">Location: {h.location}</p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default AdminDeliveriesPage;
