/**
 * Reusable Admin modal for approving and publishing a supplier product.
 */
function ProductApprovalModal({
  product,
  certNumber,
  certBody,
  remarks,
  loading = false,
  onCertNumberChange,
  onCertBodyChange,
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
        className="w-full max-w-md space-y-4 rounded-2xl border border-green-100 bg-white p-6 shadow-xl"
      >
        <h3 className="text-lg font-bold text-slate-900">Approve Product</h3>
        <p className="text-xs text-slate-600">
          Approving <strong>{product.name}</strong> publishes it immediately to
          the farmer marketplace.
        </p>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Certification Number (Optional)
          </label>
          <input
            type="text"
            value={certNumber}
            onChange={(e) => onCertNumberChange(e.target.value)}
            placeholder="e.g., SL-CERT-2026-01"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Certification Body (Optional)
          </label>
          <input
            type="text"
            value={certBody}
            onChange={(e) => onCertBodyChange(e.target.value)}
            placeholder="e.g., SeedLink Verification Board"
            className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Approval Remarks (Optional)
          </label>
          <textarea
            rows={2}
            value={remarks}
            onChange={(e) => onRemarksChange(e.target.value)}
            placeholder="Verification notes..."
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
            className="rounded-xl bg-green-700 px-4 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-60 cursor-pointer"
          >
            {loading ? 'Approving...' : 'Approve & Publish'}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ProductApprovalModal;
