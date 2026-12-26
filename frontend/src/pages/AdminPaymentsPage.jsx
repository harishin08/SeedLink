import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import {
  collectCodPayment,
  getPaymentHistory,
  initiatePaymentRefund,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const PAYMENT_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'paid', label: 'Paid' },
  { key: 'failed', label: 'Failed' },
  { key: 'partially_refunded', label: 'Partially Refunded' },
  { key: 'refunded', label: 'Refunded' },
];

const REFUND_STATUS_STYLES = {
  created: 'bg-sky-100 text-sky-900 border-sky-200',
  processed: 'bg-purple-100 text-purple-900 border-purple-200',
  failed: 'bg-red-100 text-red-900 border-red-200',
};

const createRefundIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `rfnd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

/**
 * Admin Payments & COD Collection Management Page (/admin/payments).
 */
function AdminPaymentsPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [payments, setPayments] = useState([]);
  const [counts, setCounts] = useState({});
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const [codTargetOrder, setCodTargetOrder] = useState(null);
  const [codNotes, setCodNotes] = useState('');
  const [collecting, setCollecting] = useState(false);

  const [refundTargetPayment, setRefundTargetPayment] = useState(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundIdempotencyKey, setRefundIdempotencyKey] = useState('');
  const [refundError, setRefundError] = useState('');
  const [refunding, setRefunding] = useState(false);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPaymentHistory({
        status: statusFilter === 'all' ? '' : statusFilter,
        method: methodFilter,
        q,
        page,
        limit: 15,
      });
      setPayments(res.payments || []);
      setCounts(res.counts || {});
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 }
      );
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load payment records.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, q, page]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleCollectCod = async (e) => {
    e.preventDefault();
    if (!codTargetOrder) return;
    setCollecting(true);
    setNotification(null);
    try {
      const res = await collectCodPayment({
        orderId: codTargetOrder._id,
        collectedAmount:
          Number(codTargetOrder.orderTotal || 0) +
          Number(codTargetOrder.deliveryCharges || 0),
        notes: codNotes.trim(),
      });
      setNotification({ type: 'success', text: res.message });
      setCodTargetOrder(null);
      setCodNotes('');
      await loadPayments();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to record COD collection.',
      });
    } finally {
      setCollecting(false);
    }
  };

  const openRefundModal = (pay) => {
    const remaining = Math.max(
      0,
      Number(((pay.amount || 0) - (pay.refundedAmount || 0)).toFixed(2))
    );
    setRefundTargetPayment(pay);
    setRefundAmount(String(remaining));
    setRefundReason('');
    setRefundError('');
    setRefundIdempotencyKey(createRefundIdempotencyKey());
  };

  const handleSubmitRefund = async (e) => {
    e.preventDefault();
    if (!refundTargetPayment || refunding) return;
    setRefundError('');

    const trimmedReason = refundReason.trim();
    if (trimmedReason.length < 3) {
      setRefundError('Please provide a refund reason (at least 3 characters).');
      return;
    }

    const parsedAmount = Number(refundAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setRefundError('Please enter a valid positive refund amount.');
      return;
    }

    setRefunding(true);
    setNotification(null);
    try {
      const res = await initiatePaymentRefund(refundTargetPayment._id, {
        amount: parsedAmount,
        reason: trimmedReason,
        idempotencyKey: refundIdempotencyKey,
      });
      setNotification({ type: 'success', text: res.message });
      setRefundTargetPayment(null);
      setRefundAmount('');
      setRefundReason('');
      setRefundError('');
      await loadPayments();
    } catch (err) {
      setRefundError(err.message || 'Unable to initiate refund.');
    } finally {
      setRefunding(false);
    }
  };

  return (
    <DashboardLayout roleLabel="Admin Payments">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              Payment &amp; COD Control
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Platform Payments
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor Razorpay transactions, track multi-supplier checkouts, and
              record Cash on Delivery collections.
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
              to="/admin/deliveries"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
            >
              Manage Deliveries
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

        {/* Stats */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              Total Checkout Payments
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {counts.all ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-green-700">
              Paid Checkouts
            </p>
            <p className="mt-1 text-2xl font-extrabold text-green-800">
              {counts.paid ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-amber-800">
              Pending / Processing
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {(counts.pending ?? 0) + (counts.processing ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-green-50/60 p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-green-800">
              Total Verified Paid Value
            </p>
            <p className="mt-1 text-2xl font-extrabold text-green-900">
              {formatPrice(counts.paidTotalAmount || 0)}
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {PAYMENT_TABS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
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
              placeholder="Search checkout ID, Razorpay order ID, or payment ID..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-green-600 focus:outline-none"
            >
              <option value="">All Methods</option>
              <option value="razorpay">Razorpay Online</option>
              <option value="cod">Cash on Delivery</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Filter
            </button>
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading payment transactions..." />
          </div>
        ) : payments.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Payments Found
            </h2>
          </section>
        ) : (
          <div className="space-y-4">
            {payments.map((pay) => (
              <article
                key={pay._id}
                className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-base font-extrabold text-slate-900">
                        {pay.checkoutGroupId}
                      </span>
                      <PaymentStatusBadge status={pay.status} />
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                        {pay.paymentMethod === 'razorpay'
                          ? 'Razorpay'
                          : 'Cash on Delivery'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Farmer: <strong>{pay.farmer?.fullName || 'Farmer'}</strong>{' '}
                      ({pay.farmer?.email}) &bull; Created{' '}
                      {formatDate(pay.createdAt)}
                    </p>
                    {pay.razorpayPaymentId && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Razorpay Order: {pay.razorpayOrderId} &bull; Payment ID:{' '}
                        <strong>{pay.razorpayPaymentId}</strong>
                      </p>
                    )}
                  </div>

                  <div className="text-right">
                    <p className="text-xl font-extrabold text-green-800">
                      {formatPrice(pay.amount)}
                    </p>
                    {pay.paidAt && (
                      <p className="text-xs text-slate-500">
                        Paid {formatDate(pay.paidAt)}
                      </p>
                    )}
                    {Number(pay.refundedAmount || 0) > 0 && (
                      <p className="mt-0.5 text-xs font-bold text-purple-800">
                        Refunded: {formatPrice(pay.refundedAmount)}
                      </p>
                    )}
                    {pay.paymentMethod === 'razorpay' &&
                      ['paid', 'partially_refunded'].includes(pay.status) &&
                      Number(((pay.amount || 0) - (pay.refundedAmount || 0)).toFixed(2)) > 0 && (
                        <button
                          type="button"
                          onClick={() => openRefundModal(pay)}
                          className="mt-2 rounded-lg border border-purple-300 bg-purple-50 px-3 py-1.5 text-xs font-semibold text-purple-800 hover:bg-purple-100 cursor-pointer"
                        >
                          Issue Refund
                        </button>
                      )}
                  </div>
                </div>

                {/* Refund History */}
                {pay.refunds?.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-purple-200 bg-purple-50/40 p-3.5 text-xs">
                    <p className="font-bold uppercase tracking-wider text-purple-900">
                      Refund History ({pay.refunds.length})
                    </p>
                    <div className="space-y-1.5">
                      {pay.refunds.map((rf, idx) => (
                        <div
                          key={`${rf.refundId}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-100 bg-white px-3 py-2"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {rf.refundId} &bull; {formatPrice(rf.amount)}
                            </p>
                            {rf.reason && (
                              <p className="text-slate-600">Reason: {rf.reason}</p>
                            )}
                            <p className="text-[11px] text-slate-500">
                              Initiated {formatDate(rf.createdAt)}
                              {rf.initiatedBy?.fullName &&
                                ` by ${rf.initiatedBy.fullName}`}
                              {rf.processedAt &&
                                ` • Processed ${formatDate(rf.processedAt)}`}
                            </p>
                          </div>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                              REFUND_STATUS_STYLES[rf.status] ||
                              REFUND_STATUS_STYLES.created
                            }`}
                          >
                            {rf.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Linked Supplier Orders */}
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-slate-50/70">
                  {(pay.orders || []).map((ord) => {
                    const canCollectCod =
                      ord.paymentMethod === 'cod' &&
                      ord.paymentStatus !== 'paid' &&
                      !ord.codCollection?.collected &&
                      !['cancelled', 'rejected'].includes(ord.status);

                    return (
                      <div
                        key={ord._id}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div>
                          <span className="font-bold text-slate-900">
                            {ord.orderNumber}
                          </span>{' '}
                          &bull;{' '}
                          <span className="text-slate-600">
                            {ord.supplierSnapshot?.businessName || 'Supplier'}
                          </span>{' '}
                          &bull; Order Status:{' '}
                          <strong className="capitalize">{ord.status}</strong>
                        </div>

                        <div className="flex items-center gap-3">
                          <PaymentStatusBadge
                            status={ord.paymentStatus || 'pending'}
                          />
                          <span className="font-bold text-slate-900">
                            {formatPrice(ord.orderTotal)}
                          </span>
                          {canCollectCod && (
                            <button
                              type="button"
                              onClick={() => setCodTargetOrder(ord)}
                              className="rounded-lg bg-green-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
                            >
                              Record COD Collection
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            ))}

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

      {/* COD Collection Modal */}
      {codTargetOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Record COD Collection — {codTargetOrder.orderNumber}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Confirm exact cash received from farmer:{' '}
              <strong className="text-green-800">
                {formatPrice(
                  Number(codTargetOrder.orderTotal || 0) +
                    Number(codTargetOrder.deliveryCharges || 0)
                )}
              </strong>
            </p>

            <form onSubmit={handleCollectCod} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Collection Notes (Optional)
                </label>
                <textarea
                  rows={3}
                  value={codNotes}
                  onChange={(e) => setCodNotes(e.target.value)}
                  placeholder="e.g., Cash collected by delivery partner Rajesh on delivery."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={collecting}
                  onClick={() => {
                    setCodTargetOrder(null);
                    setCodNotes('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={collecting}
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  {collecting ? 'Saving...' : 'Confirm Cash Collected'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Refund Modal */}
      {refundTargetPayment && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">
              Issue Refund — {refundTargetPayment.checkoutGroupId}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Paid: <strong>{formatPrice(refundTargetPayment.amount)}</strong> &bull;
              Already Refunded:{' '}
              <strong>{formatPrice(refundTargetPayment.refundedAmount || 0)}</strong>{' '}
              &bull; Remaining:{' '}
              <strong className="text-purple-800">
                {formatPrice(
                  Math.max(
                    0,
                    (refundTargetPayment.amount || 0) -
                      (refundTargetPayment.refundedAmount || 0)
                  )
                )}
              </strong>
            </p>

            <form onSubmit={handleSubmitRefund} className="mt-4 space-y-3">
              {refundError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
                  {refundError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Refund Amount (INR) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max={Math.max(
                    0.01,
                    Number(
                      (
                        (refundTargetPayment.amount || 0) -
                        (refundTargetPayment.refundedAmount || 0)
                      ).toFixed(2)
                    )
                  )}
                  required
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Refund Reason <span className="text-red-600">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Farmer cancelled pending order after online payment."
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-purple-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={refunding}
                  onClick={() => {
                    setRefundTargetPayment(null);
                    setRefundAmount('');
                    setRefundReason('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={refunding}
                  className="rounded-xl bg-purple-700 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-800 disabled:opacity-60 cursor-pointer"
                >
                  {refunding ? 'Processing Refund...' : 'Confirm Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default AdminPaymentsPage;
