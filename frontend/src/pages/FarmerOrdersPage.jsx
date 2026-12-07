import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderCancelModal from '../components/OrderCancelModal';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import {
  cancelFarmerOrder,
  getFarmerOrders,
  getInvoiceDownloadUrl,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'processing', label: 'Processing' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
];

/**
 * Farmer Order History page (/farmer/orders) grouping multi-supplier orders
 * placed in the same checkout together.
 */
function FarmerOrdersPage() {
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
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFarmerOrders({
        status: statusFilter === 'all' ? '' : statusFilter,
        q,
        page,
        limit: 20,
      });
      setOrders(res.orders || []);
      setCounts(res.counts || {});
      setPagination(
        res.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 }
      );
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load your orders.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const groupedCheckouts = useMemo(() => {
    const groups = [];
    const groupMap = new Map();

    for (const ord of orders) {
      const gid = ord.checkoutGroupId || ord.orderNumber;
      if (!groupMap.has(gid)) {
        const entry = {
          checkoutGroupId: gid,
          orderDate: ord.orderDate || ord.createdAt,
          orders: [],
          combinedTotal: 0,
        };
        groupMap.set(gid, entry);
        groups.push(entry);
      }
      const entry = groupMap.get(gid);
      entry.orders.push(ord);
      entry.combinedTotal += Number(ord.orderTotal) || 0;
    }

    return groups;
  }, [orders]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  };

  const handleConfirmCancel = async (reason) => {
    if (!cancelTarget) return;
    setCancelLoading(true);
    try {
      const res = await cancelFarmerOrder(cancelTarget._id, reason);
      setNotification({ type: 'success', text: res.message });
      setCancelTarget(null);
      await loadOrders();
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to cancel order.',
      });
    } finally {
      setCancelLoading(false);
    }
  };

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Farmer Orders
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              My Order History
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Track supplier confirmations, view purchased items, and manage
              pending orders grouped by checkout.
            </p>
          </div>

          <Link
            to="/farmer/products"
            className="rounded-xl bg-green-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
          >
            Browse Marketplace
          </Link>
        </section>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Filter & Search Bar */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {STATUS_TABS.map((tab) => {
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
              placeholder="Search by order number, checkout ID, supplier, or product..."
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
            <LoadingSpinner label="Loading your order history..." />
          </div>
        ) : groupedCheckouts.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Orders Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {statusFilter !== 'all' || q
                ? 'Try clearing your filters or searching another term.'
                : 'You have not placed any orders yet.'}
            </p>
            <Link
              to="/farmer/products"
              className="mt-4 inline-block rounded-xl bg-green-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-green-800"
            >
              Start Shopping
            </Link>
          </section>
        ) : (
          <div className="space-y-5">
            {groupedCheckouts.map((group) => (
              <section
                key={group.checkoutGroupId}
                className="overflow-hidden rounded-2xl border border-green-100 bg-white shadow-xs"
              >
                {/* Checkout Group Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-green-100 bg-green-50/60 px-5 py-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-slate-900">
                      Checkout: {group.checkoutGroupId}
                    </span>
                    <span className="text-slate-600">
                      Placed on {formatDate(group.orderDate)}
                    </span>
                    {group.orders.length > 1 && (
                      <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                        {group.orders.length} Supplier Orders Grouped
                      </span>
                    )}
                  </div>
                  <span className="font-extrabold text-green-900">
                    Checkout Total: {formatPrice(group.combinedTotal)}
                  </span>
                </div>

                {/* Supplier Orders inside Checkout Group */}
                <div className="divide-y divide-slate-100">
                  {group.orders.map((order) => {
                    const supplierName =
                      order.supplier?.supplierDetails?.businessName ||
                      order.supplierSnapshot?.businessName ||
                      order.supplierSnapshot?.fullName ||
                      'Verified Supplier';
                    const reasonText =
                      order.status === 'rejected'
                        ? order.rejectionInfo?.reason
                        : order.status === 'cancelled'
                        ? order.cancellationInfo?.reason
                        : '';

                    return (
                      <div key={order._id} className="space-y-3 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2.5">
                              <Link
                                to={`/farmer/orders/${order._id}`}
                                className="text-base font-bold text-slate-900 hover:text-green-700"
                              >
                                {order.orderNumber}
                              </Link>
                              <OrderStatusBadge status={order.status} />
                              <PaymentStatusBadge
                                status={order.paymentStatus || 'pending'}
                              />
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                {order.paymentMethod === 'razorpay'
                                  ? 'Razorpay Online'
                                  : 'Cash on Delivery'}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-600">
                              Supplier:{' '}
                              <strong className="text-slate-800">
                                {supplierName}
                              </strong>
                              {order.supplierSnapshot?.district
                                ? ` (${order.supplierSnapshot.district}, ${order.supplierSnapshot.state})`
                                : ''}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-base font-extrabold text-slate-900">
                              {formatPrice(order.orderTotal)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {order.items?.length || 0} item(s)
                            </p>
                          </div>
                        </div>

                        {/* Items summary */}
                        <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-2">
                          {(order.items || []).map((item, idx) => (
                            <div
                              key={`${order._id}-${item.product}-${idx}`}
                              className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"
                            >
                              <span className="truncate font-semibold text-slate-800">
                                {item.productName} &times; {item.quantity}
                              </span>
                              <span className="shrink-0 font-bold text-slate-900">
                                {formatPrice(item.itemSubtotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {reasonText && (
                          <div
                            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                              order.status === 'rejected'
                                ? 'border-red-200 bg-red-50 text-red-800'
                                : 'border-slate-200 bg-slate-100 text-slate-700'
                            }`}
                          >
                            <strong>
                              {order.status === 'rejected'
                                ? 'Supplier Rejection Reason:'
                                : 'Cancellation Reason:'}
                            </strong>{' '}
                            {reasonText}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2.5">
                          {order.paymentMethod === 'razorpay' &&
                            order.paymentStatus !== 'paid' &&
                            !['cancelled', 'rejected'].includes(order.status) && (
                              <Link
                                to={`/farmer/payment/${encodeURIComponent(
                                  order.checkoutGroupId
                                )}`}
                                className="rounded-xl bg-green-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-green-800"
                              >
                                Pay Now
                              </Link>
                            )}

                          <Link
                            to={`/farmer/orders/${order._id}/delivery`}
                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Track Delivery
                          </Link>

                          <a
                            href={getInvoiceDownloadUrl(order._id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Invoice PDF
                          </a>

                          <Link
                            to={`/farmer/orders/${order._id}`}
                            className="rounded-xl border border-green-700 bg-white px-3.5 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50"
                          >
                            View Order Details
                          </Link>

                          {order.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(order)}
                              className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                            >
                              Cancel Order
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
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

      <OrderCancelModal
        order={cancelTarget}
        loading={cancelLoading}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </FarmerLayout>
  );
}

export default FarmerOrdersPage;
