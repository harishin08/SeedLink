import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderCancelModal from '../components/OrderCancelModal';
import OrderStatusBadge from '../components/OrderStatusBadge';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import TeluguVoiceButton, {
  PageVoiceBanner,
} from '../components/TeluguVoiceButton';
import {
  cancelFarmerOrder,
  getFarmerOrders,
  getInvoiceDownloadUrl,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

const STATUS_TABS = [
  { key: 'all', labelTe: 'అన్నీ', labelEn: 'All' },
  { key: 'pending', labelTe: 'వేచి ఉన్నాయి', labelEn: 'Pending' },
  { key: 'accepted', labelTe: 'అంగీకరించినవి', labelEn: 'Accepted' },
  { key: 'processing', labelTe: 'సిద్ధమవుతున్నాయి', labelEn: 'Preparing' },
  { key: 'completed', labelTe: 'పూర్తయినవి', labelEn: 'Completed' },
  { key: 'rejected', labelTe: 'తిరస్కరించినవి', labelEn: 'Rejected' },
  { key: 'cancelled', labelTe: 'రద్దు అయినవి', labelEn: 'Cancelled' },
];

/**
 * Bilingual Farmer Order History page (/farmer/orders) with large tap controls
 * and Telugu voice explanations.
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
        <PageVoiceBanner
          speechId="orders-guide"
          titleTe="మీ ఆర్డర్లను ఎలా చూడాలో తెలుగులో వినండి"
          titleEn="Listen to Order History Guide in Telugu"
          voiceText={`మీరు మొత్తం ${counts.all ?? 0} ఆర్డర్లు చేశారు. ప్రతి ఆర్డర్ కింద డెలివరీ ట్రాక్ చేయండి బటన్, బిల్లు పిడిఎఫ్ బటన్ ఉంటాయి. వ్యాపారి ఇంకా అంగీకరించని పెండింగ్ ఆర్డర్ ను మీరు రద్దు చేసుకోవచ్చు.`}
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.myOrders.src}
              alt={FARMER_VISUALS.myOrders.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                నా ఆర్డర్లు • My Order History
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                మీ ఆర్డర్ స్థితి, డెలివరీ మరియు బిల్లులను ఇక్కడ చూడండి.
              </p>
            </div>
          </div>

          <Link
            to="/farmer/products"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-green-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-green-800"
          >
            <img
              src={FARMER_VISUALS.buyProducts.src}
              alt={FARMER_VISUALS.buyProducts.alt}
              className="h-6 w-8 rounded object-cover border border-white/60"
            />
            <span>మరిన్ని కొనండి • Browse Products</span>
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
                  className={`min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                    active
                      ? 'bg-green-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800 hover:bg-green-50'
                  }`}
                >
                  {tab.labelTe} • {tab.labelEn} ({counts[tab.key] ?? 0})
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="ఆర్డర్ నంబర్, వ్యాపారి లేదా సరుకు పేరు వెతకండి • Search order..."
              className="min-h-[46px] min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-green-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-green-800 cursor-pointer"
            >
              వెతకండి • Search
            </button>
            {q && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('');
                  setQ('');
                  setPage(1);
                }}
                className="min-h-[46px] rounded-xl border border-slate-300 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Clear
              </button>
            )}
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="మీ ఆర్డర్లు లోడ్ అవుతున్నాయి... Loading orders..." />
          </div>
        ) : groupedCheckouts.length === 0 ? (
          <section className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <img
              src={FARMER_VISUALS.myOrders.src}
              alt={FARMER_VISUALS.myOrders.alt}
              className="mx-auto h-28 w-40 rounded-2xl border border-green-200 object-cover"
            />
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              ఆర్డర్లు లేవు • No Orders Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {statusFilter !== 'all' || q
                ? 'మరో ఫిల్టర్ ఎంచుకోండి లేదా క్లియర్ చేయండి • Try clearing your filters.'
                : 'మీరు ఇంకా ఏ ఆర్డర్ చేయలేదు • You have not placed any orders yet.'}
            </p>
            <Link
              to="/farmer/products"
              className="mt-4 inline-flex min-h-[48px] items-center rounded-xl bg-green-700 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-green-800"
            >
              సరుకులు కొనండి • Start Shopping
            </Link>
          </section>
        ) : (
          <div className="space-y-5">
            {groupedCheckouts.map((group) => (
              <section
                key={group.checkoutGroupId}
                className="overflow-hidden rounded-2xl border-2 border-green-100 bg-white shadow-xs"
              >
                {/* Checkout Group Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-green-100 bg-green-50/70 px-5 py-3.5 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-extrabold text-slate-900">
                      Checkout: {group.checkoutGroupId}
                    </span>
                    <span className="font-semibold text-slate-600">
                      తేదీ • {formatDate(group.orderDate)}
                    </span>
                    {group.orders.length > 1 && (
                      <span className="rounded-full bg-green-700 px-2.5 py-0.5 text-[11px] font-bold text-white">
                        {group.orders.length} Supplier Orders
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-extrabold text-green-900">
                    మొత్తం • Total: {formatPrice(group.combinedTotal)}
                  </span>
                </div>

                {/* Supplier Orders */}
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
                    const orderVoice = `ఆర్డర్ నంబర్ ${order.orderNumber}. వ్యాపారి ${supplierName}. మొత్తం ధర ${order.orderTotal} రూపాయలు. ఆర్డర్ స్థితి ${order.status}.`;

                    return (
                      <div key={order._id} className="space-y-3.5 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/farmer/orders/${order._id}`}
                                className="text-base font-extrabold text-slate-900 hover:text-green-700"
                              >
                                {order.orderNumber}
                              </Link>
                              <OrderStatusBadge status={order.status} bilingual />
                              <PaymentStatusBadge
                                status={order.paymentStatus || 'pending'}
                                bilingual
                              />
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800">
                                {order.paymentMethod === 'razorpay'
                                  ? 'ఆన్‌లైన్ • Razorpay'
                                  : 'నగదు • COD'}
                              </span>
                            </div>
                            <p className="mt-1.5 text-xs font-medium text-slate-600">
                              వ్యాపారి • Supplier:{' '}
                              <strong className="text-slate-900">
                                {supplierName}
                              </strong>
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <TeluguVoiceButton
                              speechId={`order-voice-${order._id}`}
                              text={orderVoice}
                              compact
                              label="వినండి"
                              stopLabel="ఆపండి"
                            />
                            <div className="text-right">
                              <p className="text-lg font-extrabold text-green-900">
                                {formatPrice(order.orderTotal)}
                              </p>
                              <p className="text-xs text-slate-500">
                                {order.items?.length || 0} item(s)
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Items summary */}
                        <div className="grid gap-2 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-2">
                          {(order.items || []).map((item, idx) => (
                            <div
                              key={`${order._id}-${item.product}-${idx}`}
                              className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"
                            >
                              <span className="truncate font-bold text-slate-800">
                                {item.productName} &times; {item.quantity}
                              </span>
                              <span className="shrink-0 font-extrabold text-slate-900">
                                {formatPrice(item.itemSubtotal)}
                              </span>
                            </div>
                          ))}
                        </div>

                        {reasonText && (
                          <div
                            className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                              order.status === 'rejected'
                                ? 'border-red-200 bg-red-50 text-red-900'
                                : 'border-slate-200 bg-slate-100 text-slate-800'
                            }`}
                          >
                            <strong>
                              {order.status === 'rejected'
                                ? 'తిరస్కరించిన కారణం • Rejection Reason:'
                                : 'రద్దు కారణం • Cancellation Reason:'}
                            </strong>{' '}
                            {reasonText}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-end gap-2.5">
                          {order.paymentMethod === 'razorpay' &&
                            !['paid', 'refunded', 'partially_refunded'].includes(
                              order.paymentStatus
                            ) &&
                            !['cancelled', 'rejected'].includes(order.status) && (
                              <Link
                                to={`/farmer/payment/${encodeURIComponent(
                                  order.checkoutGroupId
                                )}`}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-green-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-green-800"
                              >
                                <img
                                  src={FARMER_VISUALS.payments.src}
                                  alt={FARMER_VISUALS.payments.alt}
                                  className="h-5 w-7 rounded object-cover border border-white/60"
                                />
                                <span>డబ్బు చెల్లించండి • Pay Now</span>
                              </Link>
                            )}

                          <Link
                            to={`/farmer/orders/${order._id}/delivery`}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-green-50"
                          >
                            <img
                              src={FARMER_VISUALS.deliveryTracking.src}
                              alt={FARMER_VISUALS.deliveryTracking.alt}
                              className="h-5 w-7 rounded object-cover"
                            />
                            <span>డెలివరీ • Track Delivery</span>
                          </Link>

                          {(!['cancelled', 'rejected'].includes(order.status) ||
                            ['paid', 'refunded', 'partially_refunded'].includes(
                              order.paymentStatus
                            )) && (
                            <a
                              href={getInvoiceDownloadUrl(order._id)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-green-50"
                            >
                              <img
                                src={FARMER_VISUALS.invoices.src}
                                alt={FARMER_VISUALS.invoices.alt}
                                className="h-5 w-7 rounded object-cover"
                              />
                              <span>బిల్లు • Invoice PDF</span>
                            </a>
                          )}

                          <Link
                            to={`/farmer/orders/${order._id}`}
                            className="inline-flex min-h-[44px] items-center rounded-xl border-2 border-green-700 bg-white px-3.5 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
                          >
                            పూర్తి వివరాలు • View Details
                          </Link>

                          {order.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(order)}
                              className="min-h-[44px] rounded-xl border-2 border-red-300 bg-red-50 px-3.5 py-2 text-xs font-extrabold text-red-800 hover:bg-red-100 cursor-pointer"
                            >
                              రద్దు చేయండి • Cancel Order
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
