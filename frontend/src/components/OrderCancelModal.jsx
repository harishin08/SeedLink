import { useState } from 'react';

/**
 * Confirmation modal allowing a farmer to cancel a pending order with an optional reason.
 */
function OrderCancelModal({ order, loading = false, onClose, onConfirm }) {
  const [reason, setReason] = useState('');

  if (!order) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(reason.trim() || 'Cancelled by farmer');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-cancel-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3
          id="order-cancel-modal-title"
          className="text-lg font-bold text-slate-900"
        >
          Cancel Order {order.orderNumber}
        </h3>
        <p className="mt-1.5 text-xs text-slate-600">
          Only pending orders can be cancelled. Cancelling will release the
          reserved items back to the supplier&apos;s stock.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="order-cancel-reason"
              className="block text-xs font-semibold text-slate-700"
            >
              Cancellation Reason (optional)
            </label>
            <textarea
              id="order-cancel-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Changed planting schedule or ordered wrong quantity."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Keep Order
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Cancelling...' : 'Cancel Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default OrderCancelModal;
