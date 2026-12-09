import { useEffect, useState } from 'react';

/**
 * Bilingual confirmation modal allowing a farmer to cancel a pending order.
 */
function OrderCancelModal({ order, loading = false, onClose, onConfirm }) {
  const [reason, setReason] = useState('');

  useEffect(() => {
    setReason('');
  }, [order?._id]);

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
          className="text-lg font-extrabold text-slate-900"
        >
          ఆర్డర్ రద్దు చేయాలా? • Cancel Order {order.orderNumber}
        </h3>
        <p className="mt-1.5 text-xs font-medium text-slate-600">
          వ్యాపారి ఇంకా అంగీకరించని ఆర్డర్లు మాత్రమే రద్దు చేయగలరు. Only pending
          orders can be cancelled.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div>
            <label
              htmlFor="order-cancel-reason"
              className="block text-xs font-bold text-slate-800"
            >
              కారణం (ఐచ్ఛికం) • Reason (Optional)
            </label>
            <textarea
              id="order-cancel-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="ఉదా: పంట ప్రణాళిక మారింది • e.g., Changed planting schedule."
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-green-600 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              ఉంచండి • Keep Order
            </button>
            <button
              type="submit"
              disabled={loading}
              className="min-h-[44px] rounded-xl bg-red-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {loading
                ? 'రద్దు అవుతోంది...'
                : 'అవును, రద్దు చేయండి • Cancel Order'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default OrderCancelModal;
