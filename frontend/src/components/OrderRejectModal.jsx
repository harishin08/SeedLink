import { useEffect, useState } from 'react';

/**
 * Modal requiring a supplier rejection reason before rejecting an order.
 */
function OrderRejectModal({ order, loading = false, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setReason('');
    setError('');
  }, [order?._id]);

  if (!order) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setError('Please enter a clear rejection reason (at least 3 characters).');
      return;
    }
    setError('');
    onConfirm(trimmed);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-reject-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <h3
          id="order-reject-modal-title"
          className="text-lg font-bold text-slate-900"
        >
          Reject Order {order.orderNumber}
        </h3>
        <p className="mt-1.5 text-xs text-slate-600">
          Rejecting this order will immediately restore reserved stock back to
          your inventory and notify the farmer with your reason.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="order-reject-reason"
              className="block text-xs font-semibold text-slate-700"
            >
              Rejection Reason <span className="text-red-600">*</span>
            </label>
            <textarea
              id="order-reject-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Unable to dispatch to district due to transport disruption or batch quality hold."
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-red-500 focus:outline-none"
            />
            {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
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
              {loading ? 'Rejecting...' : 'Confirm Reject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default OrderRejectModal;
