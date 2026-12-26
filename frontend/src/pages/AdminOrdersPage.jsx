import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Pagination from '../components/Pagination';
import {
  getAdminOrderById,
  getAdminOrders,
  getInvoiceDownloadUrl,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

const ADMIN_STATUS_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'processing', label: 'Processing' },
  { key: 'completed', label: 'Completed' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'cancelled', label: 'Cancelled' },
];

/**
 * Read-only Admin Order Monitoring page (/admin/orders).
 */
function AdminOrdersPage() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [q, setQ] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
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
    totalValue: 0,
  });
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAdminOrders({
        status: statusFilter === 'all' ? '' : statusFilter,
        q,
        startDate,
        endDate,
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
        text: err.message || 'Unable to load platform orders.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, startDate, endDate, page]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleViewOrder = async (orderId) => {
    setDetailLoading(true);
    setSelectedOrder(null);
    try {
      const res = await getAdminOrderById(orderId);
      setSelectedOrder(res.order || null);
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to fetch order details.',
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  };

  const resetFilters = () => {
    setStatusFilter('all');
    setSearchInput('');
    setQ('');
    setStartDate('');
    setEndDate('');
    setPage(1);
  };

  return (
    <DashboardLayout roleLabel="Admin Order Monitoring">
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="inline-flex rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
              Read-Only Order Monitoring
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Platform Orders Overview
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Monitor all farmer and supplier orders, inspect rejected and
              cancelled orders, and audit order snapshots.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to="/admin/dashboard"
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Admin Dashboard
            </Link>
            <Link
              to="/admin/payments"
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              Payments &amp; COD
            </Link>
            <Link
              to="/admin/deliveries"
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              Manage Deliveries
            </Link>
            <Link
              to="/admin/products"
              className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
            >
              Product Moderation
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

        {/* Monitoring Summary Cards */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-slate-500">
              Total Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {counts.all ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-amber-700">
              Pending
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-800">
              {counts.pending ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-green-700">
              Completed
            </p>
            <p className="mt-1 text-2xl font-extrabold text-green-800">
              {counts.completed ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50/40 p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-red-700">
              Rejected Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-red-800">
              {counts.rejected ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-xs">
            <p className="text-[11px] font-semibold uppercase text-slate-600">
              Cancelled Orders
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-800">
              {counts.cancelled ?? 0}
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {ADMIN_STATUS_TABS.map((tab) => {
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
            onSubmit={handleSearchSubmit}
            className="grid gap-3 md:grid-cols-12"
          >
            <div className="md:col-span-5">
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                Order Number / Checkout ID / Party
              </label>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search order number (e.g., SL-...)"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                From Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                To Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end gap-2 md:col-span-3">
              <button
                type="submit"
                className="flex-1 rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 cursor-pointer"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            </div>
          </form>
        </section>

        {/* Orders Table */}
        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="Loading platform orders..." />
          </div>
        ) : orders.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Matching Orders
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Adjust your search, status tab, or date filters.
            </p>
          </section>
        ) : (
          <section className="space-y-4">
            <div className="overflow-x-auto rounded-2xl border border-green-100 bg-white shadow-xs">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-green-50/70 text-xs font-bold uppercase tracking-wider text-slate-700">
                  <tr>
                    <th className="px-4 py-3.5">Order</th>
                    <th className="px-4 py-3.5">Farmer</th>
                    <th className="px-4 py-3.5">Supplier</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Date</th>
                    <th className="px-4 py-3.5 text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((ord) => (
                    <tr key={ord._id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-slate-900">
                          {ord.orderNumber}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {ord.checkoutGroupId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {ord.farmer?.fullName ||
                            ord.farmerSnapshot?.fullName ||
                            'Farmer'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ord.farmer?.mobileNumber ||
                            ord.farmerSnapshot?.mobileNumber}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {ord.supplier?.supplierDetails?.businessName ||
                            ord.supplierSnapshot?.businessName ||
                            'Supplier'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {ord.supplier?.fullName ||
                            ord.supplierSnapshot?.fullName}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-slate-900">
                        {formatPrice(ord.orderTotal)}
                      </td>
                      <td className="px-4 py-3.5">
                        <OrderStatusBadge status={ord.status} />
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600">
                        {formatDate(ord.orderDate || ord.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleViewOrder(ord._id)}
                          className="rounded-lg border border-green-700 bg-white px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50 cursor-pointer"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          </section>
        )}
      </div>

      {/* Read-Only Order Detail Modal */}
      {(detailLoading || selectedOrder) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
            {detailLoading ? (
              <div className="flex justify-center p-8">
                <LoadingSpinner label="Loading order audit details..." />
              </div>
            ) : (
              selectedOrder && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {selectedOrder.orderNumber}
                        </h3>
                        <OrderStatusBadge status={selectedOrder.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        Checkout Group: {selectedOrder.checkoutGroupId} &bull;{' '}
                        {formatDate(
                          selectedOrder.orderDate || selectedOrder.createdAt
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedOrder(null)}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  {selectedOrder.status === 'rejected' &&
                    selectedOrder.rejectionInfo?.reason && (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
                        <strong>Rejection Reason:</strong>{' '}
                        {selectedOrder.rejectionInfo.reason}
                      </div>
                    )}

                  {selectedOrder.status === 'cancelled' &&
                    selectedOrder.cancellationInfo?.reason && (
                      <div className="rounded-xl border border-slate-200 bg-slate-100 p-3 text-xs text-slate-800">
                        <strong>Cancellation Reason:</strong>{' '}
                        {selectedOrder.cancellationInfo.reason}
                      </div>
                    )}

                  <div className="grid gap-4 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="font-bold uppercase text-slate-500">
                        Farmer Details
                      </p>
                      <p className="mt-1 font-bold text-slate-900">
                        {selectedOrder.farmer?.fullName ||
                          selectedOrder.farmerSnapshot?.fullName}
                      </p>
                      <p className="text-slate-600">
                        {selectedOrder.farmer?.email ||
                          selectedOrder.farmerSnapshot?.email}
                      </p>
                      <p className="text-slate-600">
                        {selectedOrder.farmer?.mobileNumber ||
                          selectedOrder.farmerSnapshot?.mobileNumber}
                      </p>
                    </div>

                    <div className="rounded-xl bg-slate-50 p-3.5">
                      <p className="font-bold uppercase text-slate-500">
                        Supplier Details
                      </p>
                      <p className="mt-1 font-bold text-slate-900">
                        {selectedOrder.supplier?.supplierDetails?.businessName ||
                          selectedOrder.supplierSnapshot?.businessName}
                      </p>
                      <p className="text-slate-600">
                        {selectedOrder.supplier?.fullName ||
                          selectedOrder.supplierSnapshot?.fullName}
                      </p>
                      <p className="text-slate-600">
                        {selectedOrder.supplier?.email ||
                          selectedOrder.supplierSnapshot?.email}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
                    <p className="font-bold uppercase text-slate-500">
                      Delivery Address Snapshot
                    </p>
                    <p className="mt-1 font-semibold text-slate-900">
                      {selectedOrder.deliveryAddress?.recipientName} &bull;{' '}
                      {selectedOrder.deliveryAddress?.phoneNumber}
                    </p>
                    <p className="text-slate-600">
                      {selectedOrder.deliveryAddress?.addressLine},{' '}
                      {selectedOrder.deliveryAddress?.district},{' '}
                      {selectedOrder.deliveryAddress?.state} -{' '}
                      {selectedOrder.deliveryAddress?.pincode}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">
                      Items ({selectedOrder.items?.length || 0})
                    </p>
                    <ul className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                      {(selectedOrder.items || []).map((it, idx) => (
                        <li
                          key={`${it.product}-${idx}`}
                          className="flex justify-between gap-2 p-3"
                        >
                          <span>
                            <strong>{it.productName}</strong> &times;{' '}
                            {it.quantity} ({formatPrice(it.unitPrice)} each)
                          </span>
                          <span className="font-bold text-slate-900">
                            {formatPrice(it.itemSubtotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
                      <span>Order Total</span>
                      <div className="flex items-center gap-3">
                        {(!['cancelled', 'rejected'].includes(
                          selectedOrder.status
                        ) ||
                          ['paid', 'refunded', 'partially_refunded'].includes(
                            selectedOrder.paymentStatus
                          )) && (
                          <a
                            href={getInvoiceDownloadUrl(selectedOrder._id)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-green-700 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-50"
                          >
                            Download Invoice PDF
                          </a>
                        )}
                        <span className="text-green-800">
                          {formatPrice(selectedOrder.orderTotal)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default AdminOrdersPage;
