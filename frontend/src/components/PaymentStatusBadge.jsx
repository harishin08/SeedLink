const PAYMENT_STATUS_STYLES = {
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  processing: 'bg-sky-100 text-sky-800 border-sky-200',
  paid: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  refunded: 'bg-purple-100 text-purple-800 border-purple-200',
  partially_refunded: 'bg-indigo-100 text-indigo-800 border-indigo-200',
};

const PAYMENT_STATUS_LABELS = {
  pending: 'Pending',
  processing: 'Processing',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
  partially_refunded: 'Partially Refunded',
};

/**
 * Color-coded badge for payment statuses across Farmer, Supplier, and Admin UIs.
 */
function PaymentStatusBadge({ status }) {
  const key = (status || 'pending').toLowerCase();
  const classes = PAYMENT_STATUS_STYLES[key] || PAYMENT_STATUS_STYLES.pending;
  const label = PAYMENT_STATUS_LABELS[key] || key;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}

export default PaymentStatusBadge;
