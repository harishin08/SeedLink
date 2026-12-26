import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import Notification from '../components/Notification';
import OrderRejectModal from '../components/OrderRejectModal';
import OrderStatusBadge from '../components/OrderStatusBadge';
import SupplierLayout from '../components/SupplierLayout';
import {
  getInvoiceDownloadUrl,
  getSupplierOrderById,
  updateSupplierOrderStatus,
} from '../services/api';
import { formatDate, formatPrice } from '../utils/productHelpers';

/**
 * Detailed Supplier Order page (/supplier/orders/:id).
 */
function SupplierOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [notification, setNotification] = useState(null);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSupplierOrderById(id);
      setOrder(res.order || null);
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

  const handleStatusChange = async (status, reason = '') => {
    if (!order) return;
    setUpdating(true);
    setNotification(null);
    try {
      const res = await updateSupplierOrderStatus(order._id, { status, reason });
      setOrder(res.order);
      setRejectOpen(false);
      setNotification({ type: 'success', text: res.message });
    } catch (err) {
      setNotification({
        type: 'error',
        text: err.message || 'Unable to update order.',
      });
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <SupplierLayout>
        <div className="flex min-h-[280px] items-center justify-center rounded-2xl border border-green-100 bg-white">
          <LoadingSpinner label="Loading order details..." size="lg" />
        </div>
      </SupplierLayout>
    );
  }

  if (!order) {
    return (
      <SupplierLayout>
        <div className="space-y-4">
          <Notification
            type="error"
            message={notification?.text || 'Order not found.'}
          />
          <Link
            to="/supplier/orders"
            className="inline-block rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800"
          >
            &larr; Back to Orders
          </Link>
        </div>
      </SupplierLayout>
    );
  }

  const addr = order.deliveryAddress || {};

  return (
    <SupplierLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/supplier/orders"
            className="text-sm font-semibold text-green-700 hover:underline"
          >
            &larr; Back to Supplier Orders
          </Link>

          <div className="flex flex-wrap gap-2">
            {(!['cancelled', 'rejected'].includes(order.status) ||
              ['paid', 'refunded', 'partially_refunded'].includes(
                order.paymentStatus
              )) && (
              <a
                href={getInvoiceDownloadUrl(order._id)}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Download Invoice PDF
              </a>
            )}
            {order.status === 'pending' && (
              <>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('accepted')}
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  Accept Order
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => setRejectOpen(true)}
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
                  disabled={updating}
                  onClick={() => handleStatusChange('processing')}
                  className="rounded-xl border border-indigo-300 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 disabled:opacity-60 cursor-pointer"
                >
                  Mark Processing
                </button>
                <button
                  type="button"
                  disabled={updating}
                  onClick={() => handleStatusChange('completed')}
                  className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
                >
                  Mark Completed
                </button>
              </>
            )}

            {order.status === 'processing' && (
              <button
                type="button"
                disabled={updating}
                onClick={() => handleStatusChange('completed')}
                className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
              >
                Mark Completed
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

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-extrabold text-slate-900">
                  Order {order.orderNumber}
                </h1>
                <OrderStatusBadge status={order.status} />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Placed on {formatDate(order.orderDate || order.createdAt)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-xs font-semibold uppercase text-slate-500">
                Order Total
              </p>
              <p className="text-2xl font-extrabold text-green-800">
                {formatPrice(order.orderTotal)}
              </p>
            </div>
          </div>

          {order.status === 'rejected' && order.rejectionInfo?.reason && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-xs text-red-900">
              <strong>Rejection Reason:</strong> {order.rejectionInfo.reason}
            </div>
          )}

          {order.status === 'cancelled' && order.cancellationInfo?.reason && (
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-100 p-4 text-xs text-slate-800">
              <strong>Farmer Cancellation Reason:</strong>{' '}
              {order.cancellationInfo.reason}
            </div>
          )}
        </section>

        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Farmer Account Details
            </h2>
            <dl className="mt-3 divide-y divide-slate-100 text-sm">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-slate-500">Farmer Name</dt>
                <dd className="font-semibold text-slate-900">
                  {order.farmer?.fullName ||
                    order.farmerSnapshot?.fullName ||
                    'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-slate-500">Mobile</dt>
                <dd className="font-semibold text-slate-900">
                  {order.farmer?.mobileNumber ||
                    order.farmerSnapshot?.mobileNumber ||
                    'N/A'}
                </dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-slate-500">Email</dt>
                <dd className="font-semibold text-slate-900">
                  {order.farmer?.email || order.farmerSnapshot?.email || 'N/A'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Fulfilment Delivery Information
            </h2>
            <div className="mt-3 space-y-1 text-sm text-slate-700">
              <p className="font-bold text-slate-900">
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

        <section className="rounded-2xl border border-green-100 bg-white p-6 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">
            Ordered Products
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="py-2.5 pr-3">Product</th>
                  <th className="py-2.5 px-3">Unit Price</th>
                  <th className="py-2.5 px-3">Quantity</th>
                  <th className="py-2.5 pl-3 text-right">Subtotal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(order.items || []).map((item, idx) => (
                  <tr key={`${item.product}-${idx}`}>
                    <td className="py-3 pr-3">
                      <p className="font-bold text-slate-900">
                        {item.productName}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.brand} &bull; {item.packageSize} {item.unit}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-slate-700">
                      {formatPrice(item.unitPrice)}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900">
                      {item.quantity}
                    </td>
                    <td className="py-3 pl-3 text-right font-bold text-slate-900">
                      {formatPrice(item.itemSubtotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <OrderRejectModal
        order={rejectOpen ? order : null}
        loading={updating}
        onClose={() => setRejectOpen(false)}
        onConfirm={(reason) => handleStatusChange('rejected', reason)}
      />
    </SupplierLayout>
  );
}

export default SupplierOrderDetailPage;
