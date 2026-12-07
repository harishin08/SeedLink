const DELIVERY_STATUS_STYLES = {
  pending: 'bg-slate-100 text-slate-700 border-slate-200',
  assigned: 'bg-sky-100 text-sky-800 border-sky-200',
  picked_up: 'bg-blue-100 text-blue-800 border-blue-200',
  in_transit: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  out_for_delivery: 'bg-amber-100 text-amber-800 border-amber-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  returned: 'bg-rose-100 text-rose-800 border-rose-200',
};

const DELIVERY_STATUS_LABELS = {
  pending: 'Waiting for Pickup',
  assigned: 'Partner Assigned',
  picked_up: 'Picked Up',
  in_transit: 'On the Way',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  failed: 'Delivery Failed',
  returned: 'Returned',
};

/**
 * Clear status badge for delivery progress across Farmer, Supplier, and Admin UIs.
 */
function DeliveryStatusBadge({ status }) {
  const key = (status || 'pending').toLowerCase();
  const classes = DELIVERY_STATUS_STYLES[key] || DELIVERY_STATUS_STYLES.pending;
  const label = DELIVERY_STATUS_LABELS[key] || key.replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${classes}`}
    >
      {label}
    </span>
  );
}

export default DeliveryStatusBadge;
