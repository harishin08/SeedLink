import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderRejectModal from '../components/OrderRejectModal';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import SupplierLayout from '../components/SupplierLayout';
import {
  getInvoiceDownloadUrl,
  getSupplierOrders,
  updateSupplierOrderStatus,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const SUPPLIER_STATUS_TABS = [
  { key: 'all', label: 'All Orders' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'processing', label: 'Processing' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
];

/**
 * Supplier Order Management Dashboard (/supplier/orders).
 */
function SupplierOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const [orders, setOrders] = useState([]);
  const [counts, setCounts] = useState({
    all: 0,
    pending: 0,
    accepted: 0,
    processing: 0,
    completed: 0,
    rejected: 0,
    cancelled: 0,
    completedRevenue: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [notification, setNotification] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSupplierOrders({
        status: statusFilter === 'all' ? '' : statusFilter,
        q,
        page,
        limit: 15,
      });
      setOrders(res.orders || []);
      setCounts(res.counts || {});
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 15, totalPages: 1 }
      );
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load supplier orders.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusUpdate = async (orderId, status, reason = '') => {
    setActionLoadingId(orderId);
    setNotification(null);
    try {
      const res = await updateSupplierOrderStatus(orderId, { status, reason });
      setNotification({ type: 'success', text: res.message });
      setRejectTarget(null);
      await loadOrders();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to update order status.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  };

  return (
    <SupplierLayout>
      <div className="space-y-6">
        {/* Header & Summary */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
                Supplier Fulfilment
              </span>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Order Management
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Review incoming farmer orders for your products, verify delivery
                details, and manage fulfilment transitions.
              </p>
            </div>

            <div className="rounded-xl border border-green-100 bg-green-50/70 px-4 py-3 text-right">
              <p className="text-[11px] font-semibold uppercase text-green-800">
                Completed Revenue
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-green-900">
                {formatPrice(counts.completedRevenue || 0)}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">
                Total
              </p>
              <p className="mt-1 text-xl font-extrabold text-slate-900">
                {counts.all ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-amber-700">
                Pending
              </p>
              <p className="mt-1 text-xl font-extrabold text-amber-800">
                {counts.pending ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-sky-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-sky-700">
                Accepted
              </p>
              <p className="mt-1 text-xl font-extrabold text-sky-800">
                {counts.accepted ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-indigo-700">
                Processing
              </p>
              <p className="mt-1 text-xl font-extrabold text-indigo-800">
                {counts.processing ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-green-700">
                Completed
              </p>
              <p className="mt-1 text-xl font-extrabold text-green-800">
                {counts.completed ?? 0}
              </p>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-red-700">
                Rejected / Cancelled
              </p>
              <p className="mt-1 text-xl font-extrabold text-red-800">
                {(counts.rejected ?? 0) + (counts.cancelled ?? 0)}
              </p>
            </div>
          </div>
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Filter & Search */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {SUPPLIER_STATUS_TABS.map((tab) => {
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

          <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by order number, farmer name, phone, or product..."
              className="min-w-[220px] flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
            >
              Search
            </button>
            {q && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setQ('');
                  setPage(1);
                }}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading supplier orders..." />
          </div>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Orders Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {statusFilter !== 'all' || q
                ? 'Try selecting a different status filter or search query.'
                : 'Orders placed by farmers for your verified products will appear here.'}
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const addr = order.deliveryAddress || {};
              const isBusy = actionLoadingId === order._id;

              return (
                <article
                  key={order._id}
                  className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={`/supplier/orders/${order._id}`}
                          className="text-base font-bold text-slate-900 hover:text-green-700"
                        >
                          {order.orderNumber}
                        </Link>
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge
                          status={order.paymentStatus || 'pending'}
                        />
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                          {order.paymentMethod === 'razorpay' ? 'Razorpay' : 'COD'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Farmer:{' '}
                        <strong className="text-slate-900">
                          {order.farmer?.fullName ||
                            order.farmerSnapshot?.fullName ||
                            'Farmer'}
                        </strong>{' '}
                        &bull; Ordered{' '}
                        {formatDate(order.orderDate || order.createdAt)}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-lg font-extrabold text-green-800">
                        {formatPrice(order.orderTotal)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {order.items?.length || 0} item(s)
                      </p>
                    </div>
                  </div>

                  {/* Delivery & Items Preview */}
                  <div className="grid gap-3 rounded-xl bg-slate-50 p-3.5 text-xs md:grid-cols-2">
                    <div>
                      <p className="font-bold uppercase tracking-wider text-slate-500">
                        Delivery Details
                      </p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {addr.recipientName} &bull; {addr.phoneNumber}
                      </p>
                      <p className="text-slate-600">
                        {addr.addressLine}
                        {addr.village ? `, ${addr.village}` : ''},{' '}
                        {addr.district}, {addr.state} - {addr.pincode}
                      </p>
                    </div>

                    <div>
                      <p className="font-bold uppercase tracking-wider text-slate-500">
                        Ordered Products
                      </p>
                      <ul className="mt-1 space-y-1 text-slate-700">
                        {(order.items || []).map((it, idx) => (
                          <li
                            key={`${order._id}-${it.product}-${idx}`}
                            className="flex justify-between gap-2"
                          >
                            <span className="truncate">
                              {it.productName} &times; {it.quantity}
                            </span>
                            <span className="shrink-0 font-semibold">
                              {formatPrice(it.itemSubtotal)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {order.status === 'rejected' &&
                    order.rejectionInfo?.reason && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800">
                        <strong>Rejection Reason:</strong>{' '}
                        {order.rejectionInfo.reason}
                      </div>
                    )}

                  {order.status === 'cancelled' &&
                    order.cancellationInfo?.reason && (
                      <div className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs text-slate-700">
                        <strong>Farmer Cancellation Reason:</strong>{' '}
                        {order.cancellationInfo.reason}
                      </div>
                    )}

                  {/* Validated Fulfilment Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-3">
                    {(!['cancelled', 'rejected'].includes(order.status) ||
                      ['paid', 'refunded', 'partially_refunded'].includes(
                        order.paymentStatus
                      )) && (
                      <a
                        href={getInvoiceDownloadUrl(order._id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Invoice PDF
                      </a>
                    )}
                    <Link
                      to="/supplier/deliveries"
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Delivery Prep
                    </Link>
                    <Link
                      to={`/supplier/orders/${order._id}`}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View Full Details
                    </Link>

                    {order.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusUpdate(order._id, 'accepted')
                          }
                          className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                        >
                          {isBusy ? 'Updating...' : 'Accept Order'}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setRejectTarget(order)}
                          className="rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                        >
                          Reject Order
                        </button>
                      </>
                    )}

                    {order.status === 'accepted' && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusUpdate(order._id, 'processing')
                          }
                          className="rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
                        >
                          Mark Processing
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleStatusUpdate(order._id, 'completed')
                          }
                          className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                        >
                          Mark Completed
                        </button>
                      </>
                    )}

                    {order.status === 'processing' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleStatusUpdate(order._id, 'completed')
                        }
                        className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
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

      <OrderRejectModal
        order={rejectTarget}
        loading={Boolean(rejectTarget && actionLoadingId === rejectTarget._id)}
        onClose={() => setRejectTarget(null)}
        onConfirm={(reason) =>
          handleStatusUpdate(rejectTarget._id, 'rejected', reason)
        }
      />
    </SupplierLayout>
  );
}

export default SupplierOrdersPage;
