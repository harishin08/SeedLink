import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import Pagination from '../components/Pagination';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import { getPaymentHistory } from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

const PAYMENT_STATUS_TABS = [
  { key: 'all', labelTe: 'అన్నీ', labelEn: 'All' },
  { key: 'paid', labelTe: 'చెల్లించినవి', labelEn: 'Paid' },
  { key: 'pending', labelTe: 'బాకీ ఉన్నవి', labelEn: 'Pending' },
  { key: 'processing', labelTe: 'ప్రాసెస్', labelEn: 'Processing' },
  { key: 'failed', labelTe: 'విఫలమైనవి', labelEn: 'Failed' },
  { key: 'partially_refunded', labelTe: 'కొంత వాపసు', labelEn: 'Partial Refund' },
  { key: 'refunded', labelTe: 'వాపసు', labelEn: 'Refunded' },
];

const REFUND_BADGE_STYLES = {
  created: 'bg-sky-100 text-sky-900 border-sky-200',
  processed: 'bg-purple-100 text-purple-900 border-purple-200',
  failed: 'bg-red-100 text-red-900 border-red-200',
};

/**
 * Bilingual Farmer Payment History & Refund Status Page (/farmer/payments).
 */
function FarmerPaymentsPage() {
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
  const [error, setError] = useState('');

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');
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
      setError(err.message || 'Unable to load your payment history.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, methodFilter, q, page]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setQ(searchInput.trim());
    setPage(1);
  };

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId="farmer-payments-guide"
          titleTe="మీ చెల్లింపులు మరియు వాపసు వివరాలు తెలుగులో వినండి"
          titleEn="Listen to Payment History Guide in Telugu"
          voiceText={`ఇక్కడ మీ అన్ని ఆన్‌లైన్ మరియు క్యాష్ ఆన్ డెలివరీ చెల్లింపుల వివరాలు ఉంటాయి. మీరు మొత్తం ${
            counts.all ?? 0
          } చెల్లింపులు చేశారు. వాపసు లేదా రిఫండ్ వివరాలు కూడా ఇక్కడే కనిపిస్తాయి.`}
        />

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-3.5">
            <img
              src={FARMER_VISUALS.payments.src}
              alt={FARMER_VISUALS.payments.alt}
              className="h-14 w-20 shrink-0 rounded-2xl border border-green-200 object-cover"
            />
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                నా చెల్లింపులు • Payment History
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                లావాదేవీ నంబర్లు, ఆర్డర్ చెల్లింపు స్థితి మరియు వాపసు (Refund) వివరాలు చూడండి.
              </p>
            </div>
          </div>

          <Link
            to="/farmer/orders"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
          >
            <img
              src={FARMER_VISUALS.myOrders.src}
              alt={FARMER_VISUALS.myOrders.alt}
              className="h-5 w-7 rounded border border-white/60 object-cover"
            />
            <span>నా ఆర్డర్లు • My Orders</span>
          </Link>
        </section>

        {error && (
          <Notification
            type="error"
            message={error}
            onClose={() => setError('')}
          />
        )}

        {/* Summary Cards */}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase text-slate-500">
              మొత్తం • Total Transactions
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {counts.all ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-green-100 bg-white p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase text-green-700">
              చెల్లించినవి • Paid
            </p>
            <p className="mt-1 text-2xl font-extrabold text-green-800">
              {counts.paid ?? 0}
            </p>
          </div>
          <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase text-amber-800">
              బాకీ / ప్రాసెస్ • Pending
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-900">
              {(counts.pending ?? 0) + (counts.processing ?? 0)}
            </p>
          </div>
          <div className="rounded-2xl border border-purple-100 bg-purple-50/40 p-4 shadow-xs">
            <p className="text-[11px] font-bold uppercase text-purple-800">
              వాపసు • Refunded
            </p>
            <p className="mt-1 text-2xl font-extrabold text-purple-900">
              {(counts.refunded ?? 0) + (counts.partially_refunded ?? 0)}
            </p>
          </div>
        </section>

        {/* Filters */}
        <section className="space-y-4 rounded-2xl border border-green-100 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap gap-2">
            {PAYMENT_STATUS_TABS.map((tab) => {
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
              placeholder="Checkout ID, Payment ID, లేదా Refund ID తో వెతకండి..."
              className="min-h-[46px] min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
            <select
              value={methodFilter}
              onChange={(e) => {
                setMethodFilter(e.target.value);
                setPage(1);
              }}
              className="min-h-[46px] rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-800 focus:border-green-600 focus:outline-none"
            >
              <option value="">All Methods</option>
              <option value="razorpay">Razorpay Online</option>
              <option value="cod">Cash on Delivery</option>
            </select>
            <button
              type="submit"
              className="min-h-[46px] rounded-xl bg-green-700 px-5 py-2 text-xs font-extrabold text-white hover:bg-green-800 cursor-pointer"
            >
              వెతకండి • Filter
            </button>
          </form>
        </section>

        {loading ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-green-100 bg-white">
            <LoadingSpinner label="చెల్లింపు వివరాలు లోడ్ అవుతున్నాయి... Loading payments..." />
          </div>
        ) : payments.length === 0 ? (
          <section className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-10 text-center">
            <img
              src={FARMER_VISUALS.payments.src}
              alt={FARMER_VISUALS.payments.alt}
              className="mx-auto h-28 w-40 rounded-2xl border border-green-200 object-cover"
            />
            <h2 className="mt-3 text-lg font-extrabold text-slate-900">
              చెల్లింపులు లేవు • No Payments Found
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              మీరు ఆర్డర్ చేసిన తర్వాత చెల్లింపు వివరాలు ఇక్కడ కనిపిస్తాయి.
            </p>
          </section>
        ) : (
          <div className="space-y-4">
            {payments.map((pay) => {
              const hasRefunds =
                (pay.refunds && pay.refunds.length > 0) ||
                Number(pay.refundedAmount || 0) > 0;
              const canRetryOnline =
                pay.paymentMethod === 'razorpay' &&
                ['pending', 'processing', 'failed'].includes(pay.status) &&
                (pay.orders || []).some(
                  (o) => !['cancelled', 'rejected'].includes(o.status)
                );

              return (
                <article
                  key={pay._id}
                  className="space-y-4 rounded-2xl border-2 border-green-100 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-base font-extrabold text-slate-900">
                          {pay.checkoutGroupId}
                        </span>
                        <PaymentStatusBadge status={pay.status} bilingual />
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-800">
                          {pay.paymentMethod === 'razorpay'
                            ? 'ఆన్‌లైన్ • Razorpay'
                            : 'నగదు • COD'}
                        </span>
                      </div>

                      <p className="mt-1.5 text-xs text-slate-600">
                        తేదీ • Created: {formatDate(pay.createdAt)}
                        {pay.paidAt && (
                          <> &bull; చెల్లించిన తేదీ • Paid: {formatDate(pay.paidAt)}</>
                        )}
                      </p>

                      {(pay.razorpayOrderId || pay.razorpayPaymentId) && (
                        <p className="mt-1 text-xs text-slate-600">
                          {pay.razorpayOrderId && (
                            <>Gateway Order: <strong>{pay.razorpayOrderId}</strong></>
                          )}
                          {pay.razorpayPaymentId && (
                            <>
                              {' '}
                              &bull; Transaction ID:{' '}
                              <strong className="text-slate-900">
                                {pay.razorpayPaymentId}
                              </strong>
                            </>
                          )}
                        </p>
                      )}

                      {pay.failureReason && pay.status === 'failed' && (
                        <p className="mt-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-800">
                          {pay.failureReason}
                        </p>
                      )}
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-green-900">
                        {formatPrice(pay.amount)}{' '}
                        <span className="text-xs font-bold text-slate-500">
                          {pay.currency || 'INR'}
                        </span>
                      </p>
                      {Number(pay.refundedAmount || 0) > 0 && (
                        <p className="mt-0.5 text-xs font-bold text-purple-800">
                          వాపసు • Refunded: {formatPrice(pay.refundedAmount)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Linked Orders */}
                  {pay.orders?.length > 0 && (
                    <div className="flex flex-wrap gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                      {pay.orders.map((ord) => (
                        <Link
                          key={ord._id}
                          to={`/farmer/orders/${ord._id}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-slate-800 hover:border-green-600 hover:text-green-800"
                        >
                          <span>{ord.orderNumber}</span>
                          <span className="text-slate-500">
                            ({formatPrice(ord.orderTotal)})
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {/* Refund Details */}
                  {hasRefunds && (
                    <div className="space-y-2 rounded-xl border border-purple-200 bg-purple-50/50 p-4 text-xs">
                      <p className="font-extrabold text-purple-950">
                        వాపసు వివరాలు • Refund Details (Total Refunded:{' '}
                        {formatPrice(pay.refundedAmount || 0)})
                      </p>
                      {(pay.refunds || []).map((rf, idx) => (
                        <div
                          key={`${rf.refundId}-${idx}`}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-purple-100 bg-white px-3 py-2"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              Refund ID: {rf.refundId}
                            </p>
                            {rf.reason && (
                              <p className="text-slate-600">Reason: {rf.reason}</p>
                            )}
                            <p className="text-[11px] text-slate-500">
                              Initiated: {formatDate(rf.createdAt)}
                              {rf.processedAt &&
                                ` • Processed: ${formatDate(rf.processedAt)}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${
                                REFUND_BADGE_STYLES[rf.status] ||
                                REFUND_BADGE_STYLES.created
                              }`}
                            >
                              {rf.status}
                            </span>
                            <span className="font-extrabold text-purple-900">
                              {formatPrice(rf.amount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {canRetryOnline && (
                    <div className="flex justify-end">
                      <Link
                        to={`/farmer/payment/${encodeURIComponent(
                          pay.checkoutGroupId
                        )}`}
                        className="inline-flex min-h-[44px] items-center rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
                      >
                        చెల్లింపు పూర్తి చేయండి • Complete / Retry Payment
                      </Link>
                    </div>
                  )}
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
    </FarmerLayout>
  );
}

export default FarmerPaymentsPage;
