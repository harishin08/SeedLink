import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import FarmerLayout from '../components/FarmerLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderCancelModal from '../components/OrderCancelModal';
import OrderStatusBadge from '../components/OrderStatusBadge';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { PageVoiceBanner } from '../components/TeluguVoiceButton';
import {
  cancelFarmerOrder,
  getFarmerOrderById,
  getInvoiceDownloadUrl,
} from '../services/api';
import { FARMER_VISUALS } from '../utils/farmerVisuals';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Bilingual Detailed View for a single Farmer Order (/farmer/orders/:id).
 */
function FarmerOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [relatedOrders, setRelatedOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getFarmerOrderById(id);
      setOrder(res.order || null);
      setRelatedOrders(res.relatedOrders || []);
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to load order details.',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleConfirmCancel = async (reason) => {
    if (!order) return;
    setCancelLoading(true);
    try {
      const res = await cancelFarmerOrder(order._id, reason);
      setOrder(res.order);
      setCancelOpen(false);
      setNotification({ type: 'success', text: res.message });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Could not cancel order.',
      });
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <FarmerLayout>
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="ఆర్డర్ వివరాలు లోడ్ అవుతున్నాయి... Loading order..." size="lg" />
        </div>
      </FarmerLayout>
    );
  }

  if (!order) {
    return (
      <FarmerLayout>
        <div className="space-y-4">
          <Notification
            type="error"
            message={notification?.text || 'Order not found.'}
          />
          <Link
            to="/farmer/orders"
            className="inline-flex min-h-[44px] items-center rounded-xl bg-green-700 px-4 py-2 text-xs font-bold text-white hover:bg-green-800"
          >
            &larr; నా ఆర్డర్లకు వెళ్ళండి • Back to Orders
          </Link>
        </div>
      </FarmerLayout>
    );
  }

  const supplierName =
    order.supplier?.supplierDetails?.businessName ||
    order.supplierSnapshot?.businessName ||
    order.supplierSnapshot?.fullName ||
    'Verified Supplier';
  const addr = order.deliveryAddress || {};

  return (
    <FarmerLayout>
      <div className="space-y-6">
        <PageVoiceBanner
          speechId={`order-detail-voice-${order._id}`}
          titleTe="ఈ ఆర్డర్ పూర్తి వివరాలు తెలుగులో వినండి"
          titleEn="Listen to Order Summary in Telugu"
          voiceText={`ఆర్డర్ నంబర్ ${order.orderNumber}. వ్యాపారి ${supplierName}. మొత్తం విలువ ${order.orderTotal} రూపాయలు. డెలివరీ చిరునామా ${addr.district}, ${addr.state}.`}
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/farmer/orders"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-green-200 bg-white px-4 py-2 text-sm font-bold text-green-800 hover:bg-green-50"
          >
            &larr; నా ఆర్డర్లు • Back to My Orders
          </Link>

          <div className="flex flex-wrap gap-2">
            {order.paymentMethod === 'razorpay' &&
              !['paid', 'refunded', 'partially_refunded'].includes(
                order.paymentStatus
              ) &&
              !['cancelled', 'rejected'].includes(order.status) && (
                <Link
                  to={`/farmer/payment/${encodeURIComponent(
                    order.checkoutGroupId
                  )}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-green-700 px-4 py-2 text-xs font-extrabold text-white hover:bg-green-800"
                >
                  <img
                    src={FARMER_VISUALS.payments.src}
                    alt={FARMER_VISUALS.payments.alt}
                    className="h-5 w-7 rounded object-cover border border-white/60"
                  />
                  <span>డబ్బు చెల్లించండి • Complete Payment</span>
                </Link>
              )}

            <Link
              to={`/farmer/orders/${order._id}/delivery`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-green-700 bg-white px-4 py-2 text-xs font-extrabold text-green-800 hover:bg-green-50"
            >
              <img
                src={FARMER_VISUALS.deliveryTracking.src}
                alt={FARMER_VISUALS.deliveryTracking.alt}
                className="h-5 w-7 rounded object-cover"
              />
              <span>డెలివరీ ట్రాకింగ్ • Track Delivery</span>
            </Link>

            {(!['cancelled', 'rejected'].includes(order.status) ||
              ['paid', 'refunded', 'partially_refunded'].includes(
                order.paymentStatus
              )) && (
              <a
                href={getInvoiceDownloadUrl(order._id)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                <img
                  src={FARMER_VISUALS.invoices.src}
                  alt={FARMER_VISUALS.invoices.alt}
                  className="h-5 w-7 rounded object-cover"
                />
                <span>బిల్లు PDF • Download Invoice</span>
              </a>
            )}

            {order.status === 'pending' && (
              <button
                type="button"
                onClick={() => setCancelOpen(true)}
                className="min-h-[44px] rounded-xl border-2 border-red-300 bg-red-50 px-4 py-2 text-xs font-extrabold text-red-800 hover:bg-red-100 cursor-pointer"
              >
                ఆర్డర్ రద్దు చేయండి • Cancel Order
              </button>
            )}
          </div>
        </div>

        {notification && (
          <Notification
            type={notification.type}
            message={notification.text}
            onClose={() => setNotification(null)}
          />
        )}

        {/* Header Summary */}
        <section className="rounded-2xl border-2 border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Order {order.orderNumber}
                </h1>
                <OrderStatusBadge status={order.status} bilingual />
                <PaymentStatusBadge
                  status={order.paymentStatus || 'pending'}
                  bilingual
                />
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                Checkout Group: <strong>{order.checkoutGroupId}</strong> &bull;
                Payment:{' '}
                <strong>
                  {order.paymentMethod === 'razorpay'
                    ? 'ఆన్‌లైన్ • Razorpay Online'
                    : 'వచ్చిన తర్వాత నగదు • Cash on Delivery'}
                </strong>{' '}
                &bull; {formatDate(order.orderDate || order.createdAt)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-extrabold uppercase text-slate-500">
                మొత్తం • Order Total
              </p>
              <p className="text-2xl font-extrabold text-green-800">
                {formatPrice(order.orderTotal)}
              </p>
            </div>
          </div>

          {order.status === 'rejected' && order.rejectionInfo?.reason && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-extrabold">
                వ్యాపారి ఆర్డర్ ను తిరస్కరించారు • Rejected by Supplier
              </p>
              <p className="mt-0.5 text-xs">{order.rejectionInfo.reason}</p>
            </div>
          )}

          {order.status === 'cancelled' && order.cancellationInfo?.reason && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-100 p-4 text-sm text-slate-800">
              <p className="font-extrabold">
                ఆర్డర్ రద్దు చేయబడింది • Order Cancelled
              </p>
              <p className="mt-0.5 text-xs">{order.cancellationInfo.reason}</p>
            </div>
          )}

          {['refunded', 'partially_refunded'].includes(order.paymentStatus) && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-purple-200 bg-purple-50 p-4 text-xs text-purple-950">
              <div>
                <p className="font-extrabold">
                  {order.paymentStatus === 'refunded'
                    ? 'వాపసు పూర్తయింది • Payment Refunded'
                    : 'కొంత వాపసు జరిగింది • Payment Partially Refunded'}
                </p>
                <p className="mt-0.5">
                  చెల్లింపు చరిత్రలో మీ రిఫండ్ ఐడి మరియు పూర్తి వివరాలు చూడవచ్చు.
                </p>
              </div>
              <Link
                to="/farmer/payments"
                className="rounded-lg border border-purple-300 bg-white px-3 py-1.5 font-bold text-purple-900 hover:bg-purple-100"
              >
                చెల్లింపు వివరాలు • Payment History
              </Link>
            </div>
          )}

          {relatedOrders.length > 0 && (
            <div className="mt-4 rounded-xl border border-green-100 bg-green-50/50 p-4 text-xs">
              <p className="font-extrabold text-green-900">
                ఇదే చెకౌట్ లోని ఇతర ఆర్డర్లు • Other Orders in {order.checkoutGroupId}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {relatedOrders.map((rel) => (
                  <Link
                    key={rel._id}
                    to={`/farmer/orders/${rel._id}`}
                    className="inline-flex items-center gap-2 rounded-lg border border-green-200 bg-white px-3 py-1.5 font-bold text-slate-800 hover:bg-green-50"
                  >
                    <span>{rel.orderNumber}</span>
                    <OrderStatusBadge status={rel.status} bilingual />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Supplier & Delivery Information */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">
              వ్యాపారి వివరాలు • Supplier Information
            </h2>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-slate-500">వ్యాపారం • Business</dt>
                <dd className="font-bold text-slate-900">{supplierName}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-slate-500">పేరు • Contact</dt>
                <dd className="font-bold text-slate-900">
                  {order.supplierSnapshot?.fullName || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-slate-500">ఫోన్ • Phone</dt>
                <dd className="font-bold text-slate-900">
                  {order.supplierSnapshot?.mobileNumber || 'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2.5">
                <dt className="text-slate-500">ప్రాంతం • Location</dt>
                <dd className="font-bold text-slate-900">
                  {[
                    order.supplierSnapshot?.district,
                    order.supplierSnapshot?.state,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Not specified'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">
              డెలివరీ చిరునామా • Delivery Address
            </h2>
            <div className="mt-3 space-y-1 text-sm text-slate-700">
              <p className="font-extrabold text-slate-900">
                {addr.recipientName} &bull; {addr.phoneNumber}
              </p>
              <p>
                {addr.addressLine}
                {addr.village ? `, ${addr.village}` : ''}
              </p>
              <p>
                {addr.district}, {addr.state} - {addr.pincode}
              </p>
              {addr.landmark && (
                <p className="text-xs text-slate-500">
                  Landmark: {addr.landmark}
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Purchased Products */}
        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900">
            కొన్న సరుకులు • Purchased Products
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="text-xs font-bold uppercase text-slate-600">
                <tr>
                  <th className="py-2.5 pr-3">సరుకు • Product</th>
                  <th className="py-2.5 px-3">ధర • Price</th>
                  <th className="py-2.5 px-3">సంఖ్య • Qty</th>
                  <th className="py-2.5 pl-3 text-right">మొత్తం • Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(order.items || []).map((item, idx) => (
                  <tr key={`${item.product}-${idx}`}>
                    <td className="py-3 pr-3">
                      <p className="font-extrabold text-slate-900">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.brand} &bull; {item.packageSize} {item.unit}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {formatPrice(item.unitPrice)}
                    </td>
                    <td className="py-3 px-3 font-bold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="py-3 pl-3 text-right font-extrabold text-slate-900">
                      {formatPrice(item.itemSubtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Status History */}
        {order.statusHistory?.length > 0 && (
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-extrabold text-slate-900">
              ఆర్డర్ చరిత్ర • Order Timeline
            </h2>
            <ul className="mt-3 divide-y divide-slate-100 text-xs">
              {order.statusHistory.map((entry, idx) => (
                <li
                  key={`${entry.status}-${entry.timestamp}-${idx}`}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <OrderStatusBadge status={entry.status} bilingual />
                    <span className="text-slate-700">{entry.note}</span>
                  </div>
                  <span className="text-slate-500">
                    {formatDate(entry.timestamp)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      <OrderCancelModal
        order={cancelOpen ? order : null}
        loading={cancelLoading}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
      />
    </FarmerLayout>
  );
}

export default FarmerOrderDetailPage;
