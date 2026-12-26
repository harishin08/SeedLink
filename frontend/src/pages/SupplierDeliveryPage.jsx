import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import DeliveryStatusBadge from '../components/DeliveryStatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import SupplierLayout from '../components/SupplierLayout';
import { getDeliveries } from '../services/api';
import { formatDate } from '../utils/productHelpers';

const SUPPLIER_DELIVERY_TABS = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Waiting Pickup' },
  { key: 'assigned', label: 'Assigned' },
  { key: 'picked_up', label: 'Picked Up' },
  { key: 'in_transit', label: 'In Transit' },
  { key: 'out_for_delivery', label: 'Out for Delivery' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'failed', label: 'Failed' },
];

/**
 * Supplier Delivery Dashboard (/supplier/deliveries) scoped strictly to the supplier's orders.
 */
function SupplierDeliveryPage() {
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
  const [error, setError] = useState('');

  const loadDeliveries = useCallback(async () => {
    setLoading(true);
    setError('');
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
      setError(err.message || 'Unable to load supplier deliveries.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, q, page]);

  useEffect(() => {
    loadDeliveries();
  }, [loadDeliveries]);

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-green-700">
              Supplier Dispatch
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Order Deliveries &amp; Pickup Prep
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Prepare accepted orders for pickup, enter package details, and
              view assigned tracking numbers.
            </p>
          </div>

          <Link
            to="/supplier/orders"
            className="rounded-xl border border-green-700 bg-white px-4 py-2 text-xs font-semibold text-green-700 hover:bg-green-50"
          >
            View All Orders
          </Link>
        </section>

        {error && <Notification type="error" message={error} />}

        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {SUPPLIER_DELIVERY_TABS.map((tab) => {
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
              placeholder="Search by order number, tracking number, or delivery partner..."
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
            <LoadingSpinner label="Loading deliveries..." />
          </div>
        ) : deliveries.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center">
            <h2 className="text-lg font-bold text-slate-900">
              No Deliveries Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Deliveries for your orders will appear here once placed.
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            {deliveries.map((del) => {
              const addr = del.order?.deliveryAddress || {};
              const ready = del.shipmentPreparation?.readyForPickup;
              const orderStatus = del.order?.status;
              const isOrderClosed =
                !del.order?._id || ['cancelled', 'rejected'].includes(orderStatus);
              return (
                <article
                  key={del._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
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
                      {ready && !isOrderClosed && (
                        <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-800">
                          Ready for Pickup
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">
                      Destination: <strong>{addr.district || 'N/A'}</strong>,{' '}
                      {addr.state || ''} &bull; Farmer:{' '}
                      {del.farmer?.fullName || addr.recipientName || 'Farmer'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Tracking:{' '}
                      <strong className="text-slate-700">
                        {del.trackingNumber || 'Not assigned yet'}
                      </strong>
                      {del.partnerName ? ` • Partner: ${del.partnerName}` : ''}
                      {del.estimatedDeliveryDate
                        ? ` • ETA: ${formatDate(del.estimatedDeliveryDate)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap gap-2">
                    {del.order?._id ? (
                      <Link
                        to={`/supplier/orders/${del.order._id}`}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Order Details
                      </Link>
                    ) : (
                      <span className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-xs font-semibold text-slate-500">
                        Order Unavailable
                      </span>
                    )}
                    {!isOrderClosed && (
                      <Link
                        to={`/supplier/deliveries/${del._id}`}
                        className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
                      >
                        {ready ? 'View / Update Shipment' : 'Prepare Shipment'}
                      </Link>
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
    </SupplierLayout>
  );
}

export default SupplierDeliveryPage;
