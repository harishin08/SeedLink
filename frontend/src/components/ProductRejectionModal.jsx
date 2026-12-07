/**
 * Reusable Admin modal for rejecting a supplier product with required remarks.
 */
function ProductRejectionModal({
  product,
  remarks,
  loading = false,
  onRemarksChange,
  onConfirm,
  onCancel,
}) {
  if (!product) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={onConfirm}
        className="w-full max-w-md space-y-4 rounded-2xl border border-red-100 bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-slate-900">Reject Product</h3>
        <p className="text-xs text-slate-600">
          Provide clear remarks explaining why <strong>{product.name}</strong>{' '}
          was rejected.
        </p>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Rejection Remarks <span className="text-red-600">*</span>
          </label>
          <textarea
            rows={3}
            required
            value={remarks}
            onChange={(e) => onRemarksChange(e.target.value)}
            placeholder="Missing batch details, invalid pricing, or unclear label image..."
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Rejecting...' : 'Confirm Rejection'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProductRejectionModal;
