const DELIVERY_STATUS_STYLES = {
  pending: 'bg-slate-100 text-slate-800 border-slate-300',
  assigned: 'bg-sky-100 text-sky-900 border-sky-300',
  picked_up: 'bg-blue-100 text-blue-900 border-blue-300',
  in_transit: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  out_for_delivery: 'bg-amber-100 text-amber-900 border-amber-300',
  delivered: 'bg-green-100 text-green-900 border-green-300',
  failed: 'bg-red-100 text-red-900 border-red-300',
  returned: 'bg-rose-100 text-rose-900 border-rose-300',
};

const DELIVERY_STATUS_LABELS = {
  pending: { en: 'Waiting for Pickup', te: 'పికప్ కోసం వేచి ఉంది' },
  assigned: { en: 'Partner Assigned', te: 'డెలివరీ వ్యక్తి నియమించబడ్డారు' },
  picked_up: { en: 'Picked Up', te: 'సరుకు తీసుకున్నారు' },
  in_transit: { en: 'On the Way', te: 'దారిలో ఉంది' },
  out_for_delivery: { en: 'Out for Delivery', te: 'ఇంటికి వస్తోంది' },
  delivered: { en: 'Delivered', te: 'డెలివరీ అయింది' },
  failed: { en: 'Delivery Failed', te: 'డెలివరీ విఫలమైంది' },
  returned: { en: 'Returned', te: 'తిరిగి పంపబడింది' },
};

/**
 * Clear status badge for delivery progress with optional Telugu labels.
 */
function DeliveryStatusBadge({ status, bilingual = false }) {
  const key = (status || 'pending').toLowerCase();
  const classes = DELIVERY_STATUS_STYLES[key] || DELIVERY_STATUS_STYLES.pending;
  const entry = DELIVERY_STATUS_LABELS[key] || {
    en: key.replace(/_/g, ' '),
    te: key.replace(/_/g, ' '),
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${classes}`}
    >
      {bilingual ? `${entry.te} • ${entry.en}` : entry.en}
    </span>
  );
}

export default DeliveryStatusBadge;
