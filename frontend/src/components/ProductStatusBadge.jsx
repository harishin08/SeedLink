const STATUS_MAP = {
  approved: {
    classes: 'bg-green-100 text-green-800 border-green-200',
    label: 'Approved',
  },
  pending: {
    classes: 'bg-amber-100 text-amber-800 border-amber-200',
    label: 'Pending',
  },
  rejected: {
    classes: 'bg-red-100 text-red-800 border-red-200',
    label: 'Rejected',
  },
};

/**
 * Reusable verification status pill for supplier and admin product views.
 */
function ProductStatusBadge({ status = 'pending', prefix = '' }) {
  const normalized = String(status || 'pending').toLowerCase();
  const config = STATUS_MAP[normalized] || STATUS_MAP.pending;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${config.classes}`}
    >
      {prefix ? `${prefix}: ` : ''}
      {config.label}
    </span>
  );
}

export default ProductStatusBadge;
