const STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  accepted: 'bg-sky-100 text-sky-800 border-sky-200',
  processing: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  completed: 'bg-green-100 text-green-800 border-green-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  cancelled: 'bg-slate-200 text-slate-700 border-slate-300',
};

const STATUS_LABELS = {
  pending: 'Pending',
  accepted: 'Accepted',
  processing: 'Processing',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
};

/**
 * Reusable status badge for orders across Farmer, Supplier, and Admin views.
 */
function OrderStatusBadge({ status }) {
  const normalized = (status || 'pending').toLowerCase();
  const classes = STATUS_STYLES[normalized] || STATUS_STYLES.pending;
  const label = STATUS_LABELS[normalized] || normalized;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}

export default OrderStatusBadge;
